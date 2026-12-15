import {
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
  type MutableRefObject,
  type ReactNode,
  type RefObject,
} from "react";
import { MessageSquare, RotateCcw } from "lucide-react";
import {
  applyCodexAction,
  createInitialEngineState,
  resolveGateActions,
  stepUntilPause,
  type CodexAction,
  type CodexCardItem,
  type CodexEngineState,
  type CodexScript,
  type CodexTabState,
} from "./actions";
import { CodexShell, CodexToolRow, type CodexShellChrome } from "./codex-shell";
import { StreamingMessageSections, StreamingText } from "./streaming-text";
import type {
  CodexShellPlaybackState,
  CodexShellPlayerEvent,
  CodexShellPlayerHandle,
  CodexShellSection,
} from "./types";

interface ScheduledJob {
  id: number | null;
  remainingMs: number;
  startedAt: number;
  fn: () => void;
}

export interface CodexCardRenderContext {
  script: CodexScript;
  state: CodexEngineState;
  isGateActive: (gateId?: string) => boolean;
  triggerGate: (gateId: string, branchKey?: string) => void;
  updateTabState: (tabId: string, patch: Record<string, unknown>) => void;
}

export interface CodexTabRenderContext {
  script: CodexScript;
  state: CodexEngineState;
  canvasStageRef: RefObject<HTMLDivElement | null>;
  isGateActive: (gateId?: string) => boolean;
  triggerGate: (gateId: string, branchKey?: string) => void;
  updateTabState: (tabId: string, patch: Record<string, unknown>) => void;
}

function MessageSections({
  sections,
}: {
  sections: readonly CodexShellSection[];
}) {
  return (
    <div className="codex-demo-sections">
      {sections.map((section, idx) => (
        <div key={idx} className="codex-demo-section-block">
          {section.heading && (
            <div className="codex-demo-section-heading">{section.heading}</div>
          )}
          {section.paragraphs?.map((paragraph, pIdx) => (
            <p key={pIdx}>{paragraph}</p>
          ))}
          {section.bullets && section.bullets.length > 0 && (
            <ul>
              {section.bullets.map((bullet, bIdx) => (
                <li key={bIdx}>
                  {bullet.lead && <strong>{bullet.lead}: </strong>}
                  {bullet.text}
                </li>
              ))}
            </ul>
          )}
        </div>
      ))}
    </div>
  );
}

export function CodexShellPlayer({
  scripts,
  sectionId = "codex-shell-player",
  headingId = "codex-shell-player-heading",
  sectionClassName = "codex-demo-section",
  windowClassName = "",
  eyebrow,
  title,
  introAction,
  chrome,
  atlasTabsAriaLabel = "Atlas boards",
  showReplayButton = false,
  replayLabel = "Replay",
  extraChatActions,
  resetKey,
  playerRef,
  onPlaybackStateChange,
  onEvent,
  renderEmpty,
  renderCard,
  renderTab,
}: {
  scripts: readonly CodexScript[];
  sectionId?: string;
  headingId?: string;
  sectionClassName?: string;
  windowClassName?: string;
  eyebrow?: string;
  title?: string;
  introAction?: ReactNode;
  chrome: CodexShellChrome;
  atlasTabsAriaLabel?: string;
  showReplayButton?: boolean;
  replayLabel?: string;
  extraChatActions?: ReactNode;
  resetKey?: string | number;
  playerRef?: MutableRefObject<CodexShellPlayerHandle | null>;
  onPlaybackStateChange?: (state: CodexShellPlaybackState) => void;
  onEvent?: (event: CodexShellPlayerEvent) => void;
  renderEmpty?: (script: CodexScript) => ReactNode;
  renderCard?: (card: CodexCardItem, ctx: CodexCardRenderContext) => ReactNode;
  renderTab: (tab: CodexTabState, ctx: CodexTabRenderContext) => ReactNode;
}) {
  const [activeScriptId, setActiveScriptId] = useState(scripts[0]?.id ?? "");
  const script =
    scripts.find((s) => s.id === activeScriptId) ?? scripts[0] ?? null;

  const [engineState, setEngineState] = useState<CodexEngineState>(() =>
    createInitialEngineState(script),
  );
  const [hasStarted, setHasStarted] = useState(false);
  const [paused, setPaused] = useState(false);
  const [isWaitingTimer, setIsWaitingTimer] = useState(false);
  const [streamedIds, setStreamedIds] = useState<Record<string, true>>({});

  const stateRef = useRef<CodexEngineState>(engineState);
  const remainingRef = useRef<readonly CodexAction[]>([]);
  const jobsRef = useRef<ScheduledJob[]>([]);
  const waitingStreamIdRef = useRef<string | null>(null);
  const pausedRef = useRef(false);
  const hasStartedRef = useRef(false);
  const messagesRef = useRef<HTMLDivElement>(null);
  const canvasStageRef = useRef<HTMLDivElement>(null);
  const onEventRef = useRef(onEvent);
  onEventRef.current = onEvent;
  const scriptRef = useRef(script);
  scriptRef.current = script;

  const clearJobs = useCallback(() => {
    for (const job of jobsRef.current) {
      if (job.id !== null) window.clearTimeout(job.id);
    }
    jobsRef.current = [];
    waitingStreamIdRef.current = null;
    setIsWaitingTimer(false);
  }, []);

  const scheduleJob = useCallback((delayMs: number, fn: () => void) => {
    const job: ScheduledJob = {
      id: null,
      remainingMs: Math.max(0, delayMs),
      startedAt: Date.now(),
      fn,
    };
    setIsWaitingTimer(true);
    if (!pausedRef.current) {
      job.id = window.setTimeout(() => {
        jobsRef.current = jobsRef.current.filter((item) => item !== job);
        if (jobsRef.current.length === 0) setIsWaitingTimer(false);
        job.fn();
      }, job.remainingMs);
    }
    jobsRef.current.push(job);
  }, []);

  const driveQueue = useCallback(
    (startState: CodexEngineState, queue: readonly CodexAction[]) => {
      const res = stepUntilPause(startState, queue);
      stateRef.current = res.state;
      remainingRef.current = res.remaining;
      setEngineState(res.state);

      const currentScript = scriptRef.current;
      if (currentScript) {
        for (const cueId of res.reachedCues) {
          onEventRef.current?.({
            type: "cue_reached",
            scriptId: currentScript.id,
            cueId,
          });
        }
      }

      if (res.waitMs !== null) {
        scheduleJob(res.waitMs, () => {
          driveQueue(stateRef.current, remainingRef.current);
        });
      } else if (res.waitForStreamId !== null) {
        waitingStreamIdRef.current = res.waitForStreamId;
      }
    },
    [scheduleJob],
  );

  const bootScript = useCallback(
    (target: CodexScript | null) => {
      clearJobs();
      pausedRef.current = false;
      setPaused(false);
      hasStartedRef.current = false;
      setHasStarted(false);
      setStreamedIds({});
      if (!target) {
        const empty = createInitialEngineState(null);
        stateRef.current = empty;
        remainingRef.current = [];
        setEngineState(empty);
        return;
      }
      const initial = createInitialEngineState(target);
      driveQueue(initial, target.actions);
    },
    [clearJobs, driveQueue],
  );

  const activeScriptKey = script?.id ?? null;

  useEffect(() => {
    bootScript(scriptRef.current);
    return () => clearJobs();
  }, [activeScriptKey, resetKey, bootScript, clearJobs]);

  useEffect(() => {
    const el = messagesRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [engineState.items, streamedIds]);

  useEffect(() => {
    const targetId = waitingStreamIdRef.current;
    if (!targetId) return;
    const item = stateRef.current.items.find(
      (entry) => entry.kind === "assistant" && entry.id === targetId,
    );
    const finished =
      !item ||
      item.kind !== "assistant" ||
      !item.stream ||
      ((!item.text || Boolean(streamedIds[`${item.id}:text`])) &&
        (!item.sections ||
          item.sections.length === 0 ||
          Boolean(streamedIds[`${item.id}:sections`])));
    if (!finished) return;
    waitingStreamIdRef.current = null;
    scheduleJob(0, () => {
      driveQueue(stateRef.current, remainingRef.current);
    });
  }, [engineState.items, streamedIds, scheduleJob, driveQueue]);

  const scrollMessagesToBottom = useCallback(() => {
    const el = messagesRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, []);

  const triggerGate = useCallback(
    (gateId: string, branchKey?: string) => {
      const gate = stateRef.current.pendingGate;
      if (!gate) return;
      if (gateId !== "*" && gate.id !== gateId) return;
      clearJobs();
      pausedRef.current = false;
      setPaused(false);
      const wasIdle = !hasStartedRef.current;
      hasStartedRef.current = true;
      setHasStarted(true);
      const currentScript = scriptRef.current;
      let activeGate = gate;
      let activeRemaining = remainingRef.current;
      if (wasIdle && currentScript) {
        const fresh = stepUntilPause(
          createInitialEngineState(currentScript),
          currentScript.actions,
        );
        if (fresh.state.pendingGate?.id === gate.id) {
          activeGate = fresh.state.pendingGate;
          activeRemaining = fresh.remaining;
        }
      }
      if (currentScript) {
        onEventRef.current?.({
          type: "gate_resolved",
          scriptId: currentScript.id,
          gateId: activeGate.id,
          branchKey,
        });
      }
      const nextQueue = resolveGateActions(activeGate, activeRemaining, branchKey);
      driveQueue(stateRef.current, nextQueue);
    },
    [clearJobs, driveQueue],
  );

  const handlePause = useCallback(() => {
    if (pausedRef.current || jobsRef.current.length === 0) return;
    const now = Date.now();
    for (const job of jobsRef.current) {
      if (job.id !== null) {
        window.clearTimeout(job.id);
        job.id = null;
        job.remainingMs = Math.max(0, job.remainingMs - (now - job.startedAt));
      }
    }
    pausedRef.current = true;
    setPaused(true);
  }, []);

  const handleResume = useCallback(() => {
    if (!pausedRef.current) return;
    pausedRef.current = false;
    setPaused(false);
    const pending = [...jobsRef.current];
    for (const job of pending) {
      job.startedAt = Date.now();
      job.id = window.setTimeout(() => {
        jobsRef.current = jobsRef.current.filter((item) => item !== job);
        if (jobsRef.current.length === 0) setIsWaitingTimer(false);
        job.fn();
      }, job.remainingMs);
    }
  }, []);

  const handleRestart = useCallback(() => {
    if (scriptRef.current) {
      onEventRef.current?.({
        type: "replay",
        scriptId: scriptRef.current.id,
      });
    }
    bootScript(scriptRef.current);
  }, [bootScript]);

  const handlePlay = useCallback(() => {
    if (pausedRef.current) {
      handleResume();
      return;
    }
    const gate = stateRef.current.pendingGate;
    if (gate && gate.trigger === "composer.send") {
      triggerGate(gate.id);
    }
  }, [handleResume, triggerGate]);

  const updateTabState = useCallback(
    (tabId: string, patch: Record<string, unknown>) => {
      const next = applyCodexAction(stateRef.current, {
        type: "tab.update",
        id: tabId,
        statePatch: patch,
      });
      stateRef.current = next;
      setEngineState(next);
    },
    [],
  );

  const effectiveStatus =
    !hasStarted && engineState.status === "waiting"
      ? "idle"
      : engineState.status;

  useEffect(() => {
    onPlaybackStateChange?.({
      status: effectiveStatus,
      paused,
      isRunningTimeline: isWaitingTimer,
      currentCueId: engineState.currentCueId,
      pendingGateId: engineState.pendingGate?.id ?? null,
    });
  }, [
    effectiveStatus,
    paused,
    isWaitingTimer,
    engineState.currentCueId,
    engineState.pendingGate,
    onPlaybackStateChange,
  ]);

  useImperativeHandle(
    playerRef,
    () => ({
      play: handlePlay,
      pause: handlePause,
      resume: handleResume,
      restart: handleRestart,
      triggerGate,
    }),
    [handlePlay, handlePause, handleResume, handleRestart, triggerGate],
  );

  if (!script) return null;

  const allStreamsFinished = engineState.items.every((item) => {
    if (item.kind !== "assistant" || !item.stream) return true;
    const textDone = !item.text || Boolean(streamedIds[`${item.id}:text`]);
    const sectionsDone =
      !item.sections ||
      item.sections.length === 0 ||
      Boolean(streamedIds[`${item.id}:sections`]);
    return textDone && sectionsDone;
  });

  const canSendComposer =
    Boolean(engineState.composer) &&
    engineState.pendingGate?.trigger === "composer.send";
  const composerState: "ready" | "working" | "idle" = canSendComposer
    ? "ready"
    : isWaitingTimer || engineState.status === "running" || !allStreamsFinished
      ? "working"
      : "idle";

  const activeTab =
    engineState.tabs.find((t) => t.id === engineState.activeTabId) ??
    engineState.tabs[0] ??
    null;

  const isGateActive = (gateId?: string) => {
    const gate = engineState.pendingGate;
    if (!gate) return false;
    return gateId ? gate.id === gateId : true;
  };

  const cardCtx: CodexCardRenderContext = {
    script,
    state: engineState,
    isGateActive,
    triggerGate,
    updateTabState,
  };

  const tabCtx: CodexTabRenderContext = {
    script,
    state: engineState,
    canvasStageRef,
    isGateActive,
    triggerGate,
    updateTabState,
  };

  // Group cards attached to the immediately preceding assistant message so they
  // render inside the same assistant bubble once streaming completes.
  const attachedCardsByMsgId = new Map<string, CodexCardItem[]>();
  const standaloneItems: typeof engineState.items[number][] = [];
  for (let i = 0; i < engineState.items.length; i++) {
    const item = engineState.items[i];
    if (item.kind === "card" && item.afterMessageId) {
      const list = attachedCardsByMsgId.get(item.afterMessageId) ?? [];
      list.push(item);
      attachedCardsByMsgId.set(item.afterMessageId, list);
    } else {
      standaloneItems.push(item);
    }
  }

  const replayBtn =
    showReplayButton && hasStarted ? (
      <button
        type="button"
        className="template-codex-replay-btn"
        onClick={handleRestart}
        title={replayLabel}
        aria-label={replayLabel}
      >
        <RotateCcw size={13} aria-hidden="true" />
      </button>
    ) : null;

  const combinedExtraActions =
    replayBtn || extraChatActions ? (
      <>
        {replayBtn}
        {extraChatActions}
      </>
    ) : undefined;

  return (
    <CodexShell
      sectionId={sectionId}
      headingId={headingId}
      sectionClassName={sectionClassName}
      windowClassName={windowClassName}
      eyebrow={eyebrow}
      title={title}
      introAction={introAction}
      chrome={chrome}
      threads={scripts.map((s) => ({
        id: s.id,
        title: s.title,
        active: s.id === script.id,
        onSelect: () => {
          if (s.id === script.id) return;
          setActiveScriptId(s.id);
          onEventRef.current?.({ type: "switch_thread", scriptId: s.id });
        },
      }))}
      chatTitle={script.title}
      folderName={script.folder}
      panelOpen={engineState.panelOpen}
      sidebarCollapsed={engineState.sidebarCollapsed}
      onSidebarCollapsedChange={(collapsed) => {
        const next = applyCodexAction(stateRef.current, {
          type: "sidebar.collapse",
          collapsed,
        });
        stateRef.current = next;
        setEngineState(next);
      }}
      mobilePane={engineState.mobilePane}
      onMobilePaneChange={(pane) => {
        const next = applyCodexAction(stateRef.current, {
          type: "mobilePane.set",
          pane,
        });
        stateRef.current = next;
        setEngineState(next);
        onEventRef.current?.({
          type: "mobile_pane_switch",
          scriptId: script.id,
          pane,
        });
      }}
      extraChatActions={combinedExtraActions}
      messagesRef={messagesRef}
      messages={
        <>
          {standaloneItems.length === 0 &&
            (renderEmpty ? (
              renderEmpty(script)
            ) : script.emptyHint ? (
              <div className="template-codex-empty">
                <p>{script.emptyHint}</p>
              </div>
            ) : null)}

          {standaloneItems.map((item) => {
            if (item.kind === "user") {
              return (
                <div
                  key={item.id}
                  className="codex-demo-msg codex-demo-msg-user codex-demo-enter"
                >
                  <div className="codex-demo-msg-bubble">
                    {item.contextChip && (
                      <div className="codex-context-chip">
                        <MessageSquare size={12} aria-hidden="true" />
                        <span className="codex-context-chip-title">{item.contextChip.title}</span>
                        {item.contextChip.subtitle && (
                          <span className="codex-context-chip-sub">{item.contextChip.subtitle}</span>
                        )}
                      </div>
                    )}
                    <p>
                      {item.leadText && <>{item.leadText} </>}
                      {item.mention && (
                        <>
                          <span className="codex-demo-mention">
                            {item.mention}
                          </span>{" "}
                        </>
                      )}
                      {item.text}
                    </p>
                  </div>
                </div>
              );
            }

            if (item.kind === "tools") {
              return (
                <div
                  key={item.id}
                  className="codex-demo-tools codex-demo-enter"
                >
                  {item.tools.map((tool) => (
                    <CodexToolRow
                      key={tool.id}
                      summary={tool.summary}
                      done={tool.done}
                    />
                  ))}
                </div>
              );
            }

            if (item.kind === "assistant") {
              const attachedCards = attachedCardsByMsgId.get(item.id) ?? [];
              const textKey = `${item.id}:text`;
              const sectionsKey = `${item.id}:sections`;
              const streamFinished =
                !item.stream ||
                ((!item.text || Boolean(streamedIds[textKey])) &&
                  (!item.sections ||
                    item.sections.length === 0 ||
                    Boolean(streamedIds[sectionsKey])));
              return (
                <div
                  key={item.id}
                  className="codex-demo-msg codex-demo-msg-assistant codex-demo-enter"
                >
                  <div className="codex-demo-msg-bubble">
                    {item.text && (
                      <p>
                        {item.stream ? (
                          <StreamingText
                            text={item.text}
                            onProgress={scrollMessagesToBottom}
                            onDone={() =>
                              setStreamedIds((prev) =>
                                prev[textKey] ? prev : { ...prev, [textKey]: true },
                              )
                            }
                          />
                        ) : (
                          item.text
                        )}
                      </p>
                    )}
                    {item.sections &&
                      item.sections.length > 0 &&
                      (item.stream ? (
                        <StreamingMessageSections
                          sections={item.sections}
                          onProgress={scrollMessagesToBottom}
                          onDone={() =>
                            setStreamedIds((prev) =>
                              prev[sectionsKey]
                                ? prev
                                : { ...prev, [sectionsKey]: true },
                            )
                          }
                        />
                      ) : (
                        <MessageSections sections={item.sections} />
                      ))}
                    {attachedCards.length > 0 &&
                      renderCard &&
                      streamFinished &&
                      attachedCards.map((card) => (
                        <div key={card.id}>{renderCard(card, cardCtx)}</div>
                      ))}
                  </div>
                </div>
              );
            }

            if (item.kind === "card" && renderCard) {
              return (
                <div
                  key={item.id}
                  className="codex-demo-msg codex-demo-msg-assistant codex-demo-enter"
                >
                  <div className="codex-demo-msg-bubble">
                    {renderCard(item, cardCtx)}
                  </div>
                </div>
              );
            }

            return null;
          })}
        </>
      }
      composerState={composerState}
      composerContent={
        engineState.composer ? (
          <>
            {engineState.composer.contextChip && (
              <div className="codex-context-chip codex-context-chip-composer">
                <MessageSquare size={12} aria-hidden="true" />
                <span className="codex-context-chip-title">{engineState.composer.contextChip.title}</span>
                {engineState.composer.contextChip.subtitle && (
                  <span className="codex-context-chip-sub">{engineState.composer.contextChip.subtitle}</span>
                )}
              </div>
            )}
            {engineState.composer.leadText && (
              <span>{engineState.composer.leadText} </span>
            )}
            {engineState.composer.mention && (
              <>
                <span className="codex-demo-mention">
                  {engineState.composer.mention}
                </span>{" "}
              </>
            )}
            <span>{engineState.composer.text}</span>
          </>
        ) : undefined
      }
      sendAriaLabel={engineState.composer?.sendAriaLabel ?? "Send message"}
      onSend={
        canSendComposer && engineState.pendingGate
          ? () => triggerGate(engineState.pendingGate!.id)
          : undefined
      }
      atlasTabsAriaLabel={atlasTabsAriaLabel}
      atlasTabs={engineState.tabs.map((tab) => ({
        id: tab.id,
        brand: tab.brand,
        title: tab.title,
        active: tab.id === activeTab?.id,
        onSelect: () => {
          const next = applyCodexAction(stateRef.current, {
            type: "tab.activate",
            id: tab.id,
          });
          stateRef.current = next;
          setEngineState(next);
          onEventRef.current?.({
            type: "tab_switch",
            scriptId: script.id,
            tabId: tab.id,
          });
        },
      }))}
      atlasUpdating={engineState.stageUpdating}
      canvasStageRef={canvasStageRef}
      atlasStageContent={
        engineState.panelOpen && activeTab ? renderTab(activeTab, tabCtx) : null
      }
      cursor={engineState.cursor}
      completed={engineState.completed && allStreamsFinished}
      windowDataAttrs={{
        "data-status": effectiveStatus,
        "data-cue": engineState.currentCueId ?? undefined,
        "data-gate": engineState.pendingGate?.id ?? undefined,
      }}
    />
  );
}
