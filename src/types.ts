import type { CodexEngineStatus } from "./actions";

export interface CodexShellSection {
  heading?: string;
  paragraphs?: readonly string[];
  bullets?: readonly { lead?: string; text: string }[];
}

export interface CodexShellDecisionOption {
  id: string;
  label: string;
  description: string;
  recommended?: boolean;
  followUpUserMessage: string;
  followUpToolSummary: string;
  followUpBoardToolSummary: string;
  followUpAssistantMessage: string;
  followUpBullets: readonly { lead?: string; text: string }[];
}

export interface CodexShellDecisionComment<
  TOption extends CodexShellDecisionOption = CodexShellDecisionOption,
> {
  author: string;
  proposal: string;
  targetWidgetId: string;
  options: readonly TOption[];
}

export interface CodexShellDecisionCopy {
  oneDecision: string;
  resolve: string;
  approved: string;
  waitingForYou: string;
  recommended: string;
  accept: string;
  dismiss: string;
  discussInChat: string;
}

export interface CodexShellCursorPosition {
  left: string;
  top: string;
}

export interface CodexShellPlaybackState {
  status: CodexEngineStatus;
  paused: boolean;
  isRunningTimeline: boolean;
  currentCueId: string | null;
  pendingGateId: string | null;
}

export type CodexShellPlayerEvent =
  | { type: "switch_thread"; scriptId: string }
  | { type: "gate_resolved"; scriptId: string; gateId: string; branchKey?: string }
  | { type: "cue_reached"; scriptId: string; cueId: string }
  | { type: "tab_switch"; scriptId: string; tabId: string }
  | { type: "mobile_pane_switch"; scriptId: string; pane: "chat" | "board" }
  | { type: "replay"; scriptId: string };

export interface CodexShellPlayerHandle {
  play: () => void;
  pause: () => void;
  resume: () => void;
  restart: () => void;
  triggerGate: (gateId: string, branchKey?: string) => void;
}
