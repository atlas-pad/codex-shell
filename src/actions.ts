import type { CodexShellCursorPosition, CodexShellSection } from "./types";

export interface CodexContextChip {
  title: string;
  subtitle?: string;
}

export interface CodexComposerDraft {
  leadText?: string;
  mention?: string;
  text: string;
  sendAriaLabel?: string;
  contextChip?: CodexContextChip;
}

export interface CodexUserMessageItem {
  kind: "user";
  id: string;
  leadText?: string;
  mention?: string;
  text: string;
  contextChip?: CodexContextChip;
}

export interface CodexAssistantMessageItem {
  kind: "assistant";
  id: string;
  text?: string;
  sections?: readonly CodexShellSection[];
  stream?: boolean;
}

export interface CodexToolRowItem {
  id: string;
  summary: string;
  done: boolean;
}

export interface CodexToolGroupItem {
  kind: "tools";
  id: string;
  tools: readonly CodexToolRowItem[];
}

export interface CodexCardItem {
  kind: "card";
  id: string;
  cardType: string;
  props: Record<string, unknown>;
  afterMessageId?: string;
}

export type CodexChatItem =
  | CodexUserMessageItem
  | CodexAssistantMessageItem
  | CodexToolGroupItem
  | CodexCardItem;

export interface CodexTabState {
  id: string;
  title: string;
  brand?: string;
  surface: string;
  state: Record<string, unknown>;
}

export type CodexGateTrigger = "composer.send" | "card.action" | "stage.action";

export interface CodexPendingGate {
  id: string;
  trigger: CodexGateTrigger;
  targetId?: string;
  branches?: Record<string, readonly CodexAction[]>;
}

export type CodexAction =
  | {
      type: "composer.prefill";
      leadText?: string;
      mention?: string;
      text: string;
      sendAriaLabel?: string;
      contextChip?: CodexContextChip;
    }
  | { type: "composer.clear" }
  | {
      type: "chat.userMessage";
      id: string;
      leadText?: string;
      mention?: string;
      text: string;
      contextChip?: CodexContextChip;
    }
  | {
      type: "chat.assistantMessage";
      id: string;
      text?: string;
      sections?: readonly CodexShellSection[];
      stream?: boolean;
    }
  | {
      type: "chat.appendCard";
      id: string;
      cardType: string;
      props: Record<string, unknown>;
      afterMessageId?: string;
    }
  | {
      type: "chat.updateCard";
      id: string;
      patch: Record<string, unknown>;
    }
  | { type: "tool.start"; id: string; summary: string }
  | { type: "tool.update"; id: string; summary: string }
  | { type: "tool.done"; id: string; summary?: string }
  | { type: "sidebar.collapse"; collapsed: boolean }
  | { type: "mobilePane.set"; pane: "chat" | "board" }
  | { type: "panel.open" }
  | { type: "panel.close" }
  | {
      type: "tab.open";
      id: string;
      title: string;
      brand?: string;
      surface: string;
      state?: Record<string, unknown>;
      activate?: boolean;
    }
  | { type: "tab.activate"; id: string }
  | {
      type: "tab.update";
      id: string;
      title?: string;
      statePatch?: Record<string, unknown>;
    }
  | { type: "tab.close"; id: string }
  | { type: "stage.updating"; updating: boolean }
  | { type: "stage.cursorMove"; left: string; top: string }
  | { type: "stage.cursorHide" }
  | { type: "thread.complete"; completed?: boolean }
  | { type: "chat.waitForStream"; messageId: string }
  | { type: "wait"; ms: number }
  | { type: "cue"; id: string; label?: string }
  | {
      type: "gate";
      id: string;
      trigger: CodexGateTrigger;
      targetId?: string;
      branches?: Record<string, readonly CodexAction[]>;
    };

export interface CodexScript {
  id: string;
  title: string;
  folder: string;
  emptyHint?: string;
  initialItems?: readonly CodexChatItem[];
  actions: readonly CodexAction[];
}

export type CodexEngineStatus = "idle" | "running" | "waiting" | "done";

export interface CodexEngineState {
  items: readonly CodexChatItem[];
  composer: CodexComposerDraft | null;
  sidebarCollapsed: boolean;
  mobilePane: "chat" | "board";
  panelOpen: boolean;
  tabs: readonly CodexTabState[];
  activeTabId: string | null;
  stageUpdating: boolean;
  cursor: CodexShellCursorPosition | null;
  completed: boolean;
  currentCueId: string | null;
  pendingGate: CodexPendingGate | null;
  status: CodexEngineStatus;
}

export function createInitialEngineState(script?: CodexScript | null): CodexEngineState {
  return {
    items: script?.initialItems ? [...script.initialItems] : [],
    composer: null,
    sidebarCollapsed: false,
    mobilePane: "chat",
    panelOpen: false,
    tabs: [],
    activeTabId: null,
    stageUpdating: false,
    cursor: null,
    completed: false,
    currentCueId: null,
    pendingGate: null,
    status: "idle",
  };
}

function updateToolInItems(
  items: readonly CodexChatItem[],
  toolId: string,
  updater: (tool: CodexToolRowItem) => CodexToolRowItem,
): readonly CodexChatItem[] {
  let changed = false;
  const next = items.map((item) => {
    if (item.kind !== "tools") return item;
    let groupChanged = false;
    const nextTools = item.tools.map((tool) => {
      if (tool.id !== toolId) return tool;
      groupChanged = true;
      changed = true;
      return updater(tool);
    });
    return groupChanged ? { ...item, tools: nextTools } : item;
  });
  return changed ? next : items;
}

export function applyCodexAction(
  state: CodexEngineState,
  action: CodexAction,
): CodexEngineState {
  switch (action.type) {
    case "composer.prefill":
      return {
        ...state,
        composer: {
          leadText: action.leadText,
          mention: action.mention,
          text: action.text,
          sendAriaLabel: action.sendAriaLabel,
          contextChip: action.contextChip,
        },
      };

    case "composer.clear":
      return { ...state, composer: null };

    case "chat.userMessage":
      return {
        ...state,
        items: [
          ...state.items,
          {
            kind: "user",
            id: action.id,
            leadText: action.leadText,
            mention: action.mention,
            text: action.text,
            contextChip: action.contextChip,
          },
        ],
      };

    case "chat.assistantMessage":
      return {
        ...state,
        items: [
          ...state.items,
          {
            kind: "assistant",
            id: action.id,
            text: action.text,
            sections: action.sections,
            stream: action.stream,
          },
        ],
      };

    case "chat.appendCard":
      return {
        ...state,
        items: [
          ...state.items,
          {
            kind: "card",
            id: action.id,
            cardType: action.cardType,
            props: { ...action.props },
            afterMessageId: action.afterMessageId,
          },
        ],
      };

    case "chat.updateCard":
      return {
        ...state,
        items: state.items.map((item) =>
          item.kind === "card" && item.id === action.id
            ? { ...item, props: { ...item.props, ...action.patch } }
            : item,
        ),
      };

    case "tool.start": {
      const nextTool: CodexToolRowItem = {
        id: action.id,
        summary: action.summary,
        done: false,
      };
      const last = state.items[state.items.length - 1];
      if (last && last.kind === "tools") {
        const exists = last.tools.some((t) => t.id === action.id);
        const tools = exists
          ? last.tools.map((t) => (t.id === action.id ? nextTool : t))
          : [...last.tools, nextTool];
        return {
          ...state,
          items: [...state.items.slice(0, -1), { ...last, tools }],
        };
      }
      return {
        ...state,
        items: [
          ...state.items,
          {
            kind: "tools",
            id: `tools-${action.id}`,
            tools: [nextTool],
          },
        ],
      };
    }

    case "tool.update":
      return {
        ...state,
        items: updateToolInItems(state.items, action.id, (tool) => ({
          ...tool,
          summary: action.summary,
        })),
      };

    case "tool.done":
      return {
        ...state,
        items: updateToolInItems(state.items, action.id, (tool) => ({
          ...tool,
          summary: action.summary ?? tool.summary,
          done: true,
        })),
      };

    case "sidebar.collapse":
      return { ...state, sidebarCollapsed: action.collapsed };

    case "mobilePane.set":
      return { ...state, mobilePane: action.pane };

    case "panel.open":
      return { ...state, panelOpen: true };

    case "panel.close":
      return { ...state, panelOpen: false };

    case "tab.open": {
      const existing = state.tabs.find((t) => t.id === action.id);
      const nextTab: CodexTabState = {
        id: action.id,
        title: action.title,
        brand: action.brand,
        surface: action.surface,
        state: { ...(action.state ?? {}) },
      };
      const tabs = existing
        ? state.tabs.map((t) => (t.id === action.id ? nextTab : t))
        : [...state.tabs, nextTab];
      const shouldActivate =
        action.activate !== undefined ? action.activate : true;
      return {
        ...state,
        tabs,
        activeTabId: shouldActivate ? action.id : state.activeTabId ?? action.id,
      };
    }

    case "tab.activate":
      if (!state.tabs.some((t) => t.id === action.id)) return state;
      return { ...state, activeTabId: action.id };

    case "tab.update":
      return {
        ...state,
        tabs: state.tabs.map((tab) =>
          tab.id === action.id
            ? {
                ...tab,
                title: action.title ?? tab.title,
                state: action.statePatch
                  ? { ...tab.state, ...action.statePatch }
                  : tab.state,
              }
            : tab,
        ),
      };

    case "tab.close": {
      const tabs = state.tabs.filter((t) => t.id !== action.id);
      const activeTabId =
        state.activeTabId === action.id
          ? (tabs[tabs.length - 1]?.id ?? null)
          : state.activeTabId;
      return { ...state, tabs, activeTabId };
    }

    case "stage.updating":
      return { ...state, stageUpdating: action.updating };

    case "stage.cursorMove":
      return {
        ...state,
        cursor: { left: action.left, top: action.top },
      };

    case "stage.cursorHide":
      return { ...state, cursor: null };

    case "thread.complete":
      return { ...state, completed: action.completed ?? true };

    case "cue":
      return { ...state, currentCueId: action.id };

    case "gate":
      return {
        ...state,
        pendingGate: {
          id: action.id,
          trigger: action.trigger,
          targetId: action.targetId,
          branches: action.branches,
        },
        status: "waiting",
      };

    case "chat.waitForStream":
    case "wait":
      return state;
  }
}

export interface StepResult {
  state: CodexEngineState;
  remaining: readonly CodexAction[];
  waitMs: number | null;
  waitForStreamId: string | null;
  reachedCues: readonly string[];
}

export function stepUntilPause(
  initialState: CodexEngineState,
  queue: readonly CodexAction[],
): StepResult {
  let state: CodexEngineState = {
    ...initialState,
    pendingGate: null,
    status: "running",
  };
  const reachedCues: string[] = [];
  let idx = 0;

  while (idx < queue.length) {
    const action = queue[idx];
    idx += 1;

    if (action.type === "wait") {
      return {
        state,
        remaining: queue.slice(idx),
        waitMs: Math.max(0, action.ms),
        waitForStreamId: null,
        reachedCues,
      };
    }

    if (action.type === "chat.waitForStream") {
      return {
        state,
        remaining: queue.slice(idx),
        waitMs: null,
        waitForStreamId: action.messageId,
        reachedCues,
      };
    }

    state = applyCodexAction(state, action);

    if (action.type === "cue") {
      reachedCues.push(action.id);
    }

    if (action.type === "gate") {
      return {
        state,
        remaining: queue.slice(idx),
        waitMs: null,
        waitForStreamId: null,
        reachedCues,
      };
    }
  }

  return {
    state: { ...state, status: "done", pendingGate: null },
    remaining: [],
    waitMs: null,
    waitForStreamId: null,
    reachedCues,
  };
}

export function resolveGateActions(
  gate: CodexPendingGate,
  remaining: readonly CodexAction[],
  branchKey?: string,
): readonly CodexAction[] {
  const branchActions =
    branchKey && gate.branches && gate.branches[branchKey]
      ? gate.branches[branchKey]
      : [];
  return [...branchActions, ...remaining];
}
