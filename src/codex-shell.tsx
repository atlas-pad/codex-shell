import type { ReactNode, RefObject } from "react";
import {
  ArrowUp,
  Blocks,
  Check,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Folder,
  Home,
  Loader2,
  Monitor,
  MoreHorizontal,
  PanelLeft,
  PanelRight,
  Plus,
  Settings,
  SquarePen,
  Terminal,
  X,
} from "lucide-react";
import { CompletionStamp } from "./completion-stamp";
import "./codex-shell.css";

export interface CodexShellChrome {
  newThread: string;
  automations: string;
  skills: string;
  threads: string;
  now: string;
  settings: string;
  composerPlaceholder: string;
  local: string;
  defaultPermissions: string;
  updating: string;
}

export interface CodexShellThread {
  id: string;
  title: string;
  active: boolean;
  onSelect?: () => void;
}

export interface CodexShellTab {
  id: string;
  brand?: string;
  title: string;
  active: boolean;
  onSelect?: () => void;
}

export function CodexToolRow({
  summary,
  done,
}: {
  summary: string;
  done: boolean;
}) {
  return (
    <div className={`codex-demo-tool-row${done ? " done" : " running"}`}>
      {done ? (
        <Check
          size={13}
          className="codex-demo-tool-icon done"
          aria-hidden="true"
        />
      ) : (
        <Loader2
          size={13}
          className="codex-demo-tool-icon spin"
          aria-hidden="true"
        />
      )}
      <span className="codex-demo-tool-summary">{summary}</span>
      <ChevronRight
        size={12}
        className="codex-demo-tool-chevron"
        aria-hidden="true"
      />
    </div>
  );
}

export function CodexShell({
  sectionId,
  headingId,
  sectionClassName = "codex-demo-section",
  windowClassName = "",
  eyebrow,
  title,
  introAction,
  chrome,
  threads,
  chatTitle,
  folderName,
  panelOpen,
  sidebarCollapsed,
  onSidebarCollapsedChange,
  mobilePane,
  onMobilePaneChange,
  extraChatActions,
  messagesRef,
  messages,
  composerState,
  composerContent,
  sendAriaLabel = "Send message",
  onSend,
  atlasTabs,
  atlasTabsAriaLabel = "Atlas boards",
  atlasUpdating = false,
  canvasStageRef,
  atlasStageContent,
  cursor,
  completed = false,
  windowDataAttrs,
}: {
  sectionId: string;
  headingId: string;
  sectionClassName?: string;
  windowClassName?: string;
  eyebrow?: string;
  title?: string;
  introAction?: ReactNode;
  chrome: CodexShellChrome;
  threads: readonly CodexShellThread[];
  chatTitle: string;
  folderName: string;
  panelOpen: boolean;
  sidebarCollapsed: boolean;
  onSidebarCollapsedChange: (collapsed: boolean) => void;
  mobilePane: "chat" | "board";
  onMobilePaneChange: (pane: "chat" | "board") => void;
  extraChatActions?: ReactNode;
  messagesRef: RefObject<HTMLDivElement | null>;
  messages: ReactNode;
  composerState: "ready" | "working" | "idle";
  composerContent?: ReactNode;
  sendAriaLabel?: string;
  onSend?: () => void;
  atlasTabs: readonly CodexShellTab[];
  atlasTabsAriaLabel?: string;
  atlasUpdating?: boolean;
  canvasStageRef?: RefObject<HTMLDivElement | null>;
  atlasStageContent: ReactNode;
  cursor?: { left: string; top: string } | null;
  completed?: boolean;
  windowDataAttrs?: Record<string, string | number | undefined>;
}) {
  return (
    <section
      id={sectionId}
      className={sectionClassName}
      aria-labelledby={headingId}
    >
      {(eyebrow || title) && (
        <div className="codex-demo-intro">
          <div>
            {eyebrow && <p className="welcome-eyebrow">{eyebrow}</p>}
            {title && <h2 id={headingId}>{title}</h2>}
          </div>
          {introAction}
        </div>
      )}

      <div className="codex-demo-window-wrap">
        <div
          className={`codex-demo-window${windowClassName ? ` ${windowClassName}` : ""}${panelOpen ? " panel-open" : ""}${sidebarCollapsed ? " sidebar-collapsed" : ""}`}
          data-mobile-pane={mobilePane}
          {...windowDataAttrs}
        >
          <div className="codex-demo-body">
            <aside
              className={`codex-demo-sidebar${sidebarCollapsed ? " collapsed" : ""}`}
              aria-label="Codex sidebar"
            >
              {sidebarCollapsed ? (
                <>
                  <div className="codex-demo-rail-top">
                    <button
                      type="button"
                      className="codex-demo-rail-toggle"
                      onClick={() => onSidebarCollapsedChange(false)}
                      aria-label="Expand sidebar"
                      title="Expand sidebar"
                    >
                      <PanelLeft size={14} aria-hidden="true" />
                    </button>
                  </div>

                  <nav className="codex-demo-rail-nav" aria-label="Workspace">
                    <span
                      className="codex-demo-rail-item active"
                      aria-hidden="true"
                    >
                      <Home size={16} />
                    </span>
                    <span className="codex-demo-rail-item" aria-hidden="true">
                      <ClipboardCheck size={16} />
                    </span>
                    <span className="codex-demo-rail-item" aria-hidden="true">
                      <Clock size={16} />
                    </span>
                    <span className="codex-demo-rail-item" aria-hidden="true">
                      <MoreHorizontal size={16} />
                    </span>
                  </nav>

                  <div className="codex-demo-rail-bottom">
                    <span className="codex-demo-rail-item" aria-hidden="true">
                      <Settings size={16} />
                    </span>
                  </div>
                </>
              ) : (
                <>
                  <div className="codex-mac-sidebar-top">
                    <div className="codex-mac-lights" aria-hidden="true">
                      <span className="light-red" />
                      <span className="light-yellow" />
                      <span className="light-green" />
                    </div>
                    <span className="codex-mac-brand-pill" aria-hidden="true">
                      <span>Codex</span>
                      <ChevronDown size={12} />
                    </span>
                    <div className="codex-mac-sidebar-tools">
                      <button
                        type="button"
                        className="codex-mac-icon-btn codex-demo-sidebar-toggle"
                        onClick={() => onSidebarCollapsedChange(true)}
                        aria-label="Collapse sidebar"
                        title="Collapse sidebar"
                      >
                        <PanelLeft size={15} aria-hidden="true" />
                      </button>
                      <span className="codex-mac-icon-btn" aria-hidden="true">
                        <SquarePen size={14} />
                      </span>
                    </div>
                  </div>

                  <nav className="codex-mac-nav" aria-label="Workspace">
                    <div className="codex-mac-nav-item">
                      <SquarePen size={14} aria-hidden="true" />
                      <span>{chrome.newThread}</span>
                    </div>
                    <div className="codex-mac-nav-item">
                      <Clock size={14} aria-hidden="true" />
                      <span>{chrome.automations}</span>
                    </div>
                    <div className="codex-mac-nav-item">
                      <Blocks size={14} aria-hidden="true" />
                      <span>{chrome.skills}</span>
                    </div>
                  </nav>

                  <div className="codex-demo-sidebar-label">
                    {chrome.threads}
                  </div>
                  <ul className="codex-demo-session-list">
                    {threads.map((item) => (
                      <li key={item.id}>
                        {item.onSelect ? (
                          <button
                            type="button"
                            className={`codex-demo-session-item${item.active ? " active" : ""}`}
                            aria-current={item.active ? "true" : undefined}
                            onClick={item.onSelect}
                          >
                            <span className="codex-demo-session-title">
                              {item.title}
                            </span>
                            <span className="codex-demo-session-time">
                              {chrome.now}
                            </span>
                          </button>
                        ) : (
                          <div
                            className={`codex-demo-session-item${item.active ? " active" : ""}`}
                          >
                            <span className="codex-demo-session-title">
                              {item.title}
                            </span>
                            <span className="codex-demo-session-time">
                              {chrome.now}
                            </span>
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>

                  <div className="codex-mac-sidebar-bottom">
                    <div className="codex-mac-nav-item">
                      <Settings size={14} aria-hidden="true" />
                      <span>{chrome.settings}</span>
                    </div>
                  </div>
                </>
              )}
            </aside>

            <div className="codex-demo-chat" aria-label="Codex conversation">
              <header className="codex-demo-chat-header">
                <div className="codex-demo-chat-heading">
                  {sidebarCollapsed && (
                    <span
                      className="codex-demo-collapsed-actions"
                      aria-hidden="true"
                    >
                      <SquarePen size={14} />
                      <Folder size={14} />
                    </span>
                  )}
                  <span className="codex-demo-chat-title">{chatTitle}</span>
                  {!sidebarCollapsed && (
                    <span className="codex-mac-folder-pill">
                      <Folder size={12} aria-hidden="true" />
                      <span>{folderName}</span>
                    </span>
                  )}
                </div>
                <div className="codex-demo-chat-actions">
                  {panelOpen && (
                    <div
                      className="codex-demo-mobile-switch"
                      role="tablist"
                      aria-label="View pane"
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={mobilePane === "chat"}
                        className={mobilePane === "chat" ? "active" : ""}
                        onClick={() => onMobilePaneChange("chat")}
                      >
                        Chat
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={mobilePane === "board"}
                        className={mobilePane === "board" ? "active" : ""}
                        onClick={() => onMobilePaneChange("board")}
                      >
                        Atlas
                      </button>
                    </div>
                  )}
                  {extraChatActions}
                  <span className="codex-mac-icon-btn" aria-hidden="true">
                    <Terminal size={14} />
                  </span>
                  <span
                    className={`codex-mac-icon-btn${panelOpen ? " active" : ""}`}
                    aria-hidden="true"
                  >
                    <PanelRight size={14} />
                  </span>
                </div>
              </header>

              <div
                ref={messagesRef}
                className="codex-demo-messages"
                tabIndex={0}
                aria-label="Conversation transcript"
              >
                <div className="codex-demo-messages-inner">{messages}</div>
              </div>

              <div className="codex-demo-composer-wrap">
                <div className="codex-demo-composer-shell">
                  <div
                    className={`codex-demo-composer${composerState === "ready" ? " ready" : ""}`}
                  >
                    {composerState === "ready" && composerContent ? (
                      <div className="codex-demo-composer-text">
                        {composerContent}
                      </div>
                    ) : (
                      <div className="codex-demo-composer-placeholder">
                        {chrome.composerPlaceholder}
                      </div>
                    )}

                    <div className="codex-demo-composer-bar">
                      <div className="codex-mac-composer-left">
                        <span
                          className="codex-mac-plus-btn"
                          aria-hidden="true"
                        >
                          <Plus size={14} />
                        </span>
                        <span
                          className="codex-mac-selector"
                          aria-hidden="true"
                        >
                          <span>GPT-5.4</span>
                          <ChevronDown size={12} />
                        </span>
                        <span
                          className="codex-mac-selector"
                          aria-hidden="true"
                        >
                          <span>High</span>
                          <ChevronDown size={12} />
                        </span>
                      </div>

                      {composerState === "ready" && onSend ? (
                        <button
                          type="button"
                          className="codex-demo-send-btn codex-demo-target-ring"
                          aria-label={sendAriaLabel}
                          onClick={onSend}
                        >
                          <ArrowUp size={15} aria-hidden="true" />
                        </button>
                      ) : composerState === "working" ? (
                        <button
                          type="button"
                          className="codex-demo-send-btn working"
                          disabled
                          aria-label="Working"
                        >
                          <span className="codex-mac-stop-square" />
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="codex-demo-send-btn muted"
                          disabled
                          aria-label="Send message"
                        >
                          <ArrowUp size={15} aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="codex-mac-composer-footer" aria-hidden="true">
                    <span className="codex-mac-footer-item">
                      <Monitor size={12} />
                      <span>{chrome.local}</span>
                      <ChevronDown size={11} />
                    </span>
                    <span className="codex-mac-footer-item">
                      <span>{chrome.defaultPermissions}</span>
                      <ChevronDown size={11} />
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <section
              className={`codex-demo-atlas${panelOpen ? " open" : ""}`}
              aria-label="Atlas side panel"
              aria-hidden={!panelOpen}
            >
              <header className="codex-demo-atlas-header">
                <div
                  className="codex-demo-panel-tabs"
                  role="tablist"
                  aria-label={atlasTabsAriaLabel}
                >
                  {atlasTabs.map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={tab.active}
                      className={`codex-demo-panel-tab${tab.active ? " active" : ""}`}
                      onClick={tab.onSelect}
                    >
                      <span className="codex-demo-panel-tab-brand">
                        {tab.brand ?? "Atlas"}
                      </span>
                      <span className="codex-demo-panel-tab-title">
                        {tab.title}
                      </span>
                      <span
                        className="codex-demo-panel-tab-close"
                        aria-hidden="true"
                      >
                        <X size={11} />
                      </span>
                    </button>
                  ))}
                </div>
                {atlasUpdating && (
                  <span className="codex-demo-atlas-status">
                    {chrome.updating}
                  </span>
                )}
                <span
                  className="codex-mac-icon-btn codex-mac-panel-close"
                  aria-hidden="true"
                >
                  <X size={14} />
                </span>
              </header>

              <div ref={canvasStageRef} className="codex-demo-canvas-stage">
                {atlasStageContent}

                {cursor && (
                  <div
                    className="codex-demo-cursor"
                    style={{ left: cursor.left, top: cursor.top }}
                    aria-hidden="true"
                  >
                    <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                      <path
                        d="M2.5 1.5L13.5 7.2L8.1 8.8L6.2 14L2.5 1.5Z"
                        fill="#18181B"
                        stroke="#FFFFFF"
                        strokeWidth="1.2"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <span className="codex-demo-cursor-tag">
                      <img src="/mcp-clients/openai-icon.svg" alt="" />
                      <span>Codex</span>
                    </span>
                  </div>
                )}
              </div>
            </section>
          </div>
        </div>
        {completed && <CompletionStamp />}
      </div>
    </section>
  );
}
