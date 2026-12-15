# `codex-shell`

A declarative, interactive Codex-style demo shell and atomic action playback engine for React.

Design an interactive product walkthrough on an Atlas storyboard board, tune its timing and branching in the live `02 Codex Shell` player, and drop the compiled `CodexScript` JSON directly into your own product page.

## Install

```bash
npm install github:kagura-chen/codex-shell react lucide-react
```

## Quick Start

```tsx
import {
  CodexShellPlayer,
  type CodexScript,
  type CodexShellChrome,
} from "codex-shell";
import "codex-shell/style.css";

export function ProductWalkthrough({
  script,
  chrome,
}: {
  script: CodexScript;
  chrome: CodexShellChrome;
}) {
  return (
    <CodexShellPlayer
      scripts={[script]}
      chrome={chrome}
      renderTab={(tab, ctx) => (
        <YourProductStage
          tabId={tab.id}
          state={tab.state}
          onTriggerGate={(gateId, branchKey) => ctx.triggerGate(gateId, branchKey)}
        />
      )}
    />
  );
}
```

## From an Atlas Board Link to Runnable Code

When a user shares an Atlas storyboard board link with an external Agent:

1. Read the board's `02 Codex Shell` component via `component_read(board_id, widget_id)`.
2. Read `data.script` (a standard `CodexScript` object) and `data.chrome` (`CodexShellChrome` labels).
3. Pass `scripts={[data.script]}` and `chrome={data.chrome}` to `<CodexShellPlayer />`, and supply `renderTab` (and optionally `renderCard`) to render your real product UI driven by `tab.state` and `ctx.triggerGate(gateId, branchKey)`.

No manual export step or scenario-specific script builder is required.

## Atomic `CodexAction` Primitives

A `CodexScript` is a plain JSON sequence of atomic actions that mirror real Codex interactions:

- `composer.prefill` / `composer.clear`: Prefill or clear the composer draft with optional lead text, `@`/`$` mention, and context chip.
- `chat.userMessage` / `chat.assistantMessage` / `chat.waitForStream`: Append user messages (with optional `contextChip`) or streaming assistant messages.
- `chat.appendCard` / `chat.updateCard`: Insert or patch custom inline cards in the chat stream (rendered via `renderCard`).
- `tool.start` / `tool.update` / `tool.done`: Display live tool execution rows with spinner and summary updates.
- `panel.open` / `panel.close` / `sidebar.collapse` / `mobilePane.set`: Control the Codex desktop layout transitions.
- `tab.open` / `tab.focus` / `tab.update` / `tab.close`: Open, switch, patch state on, or close right-hand side-panel tabs.
- `stage.updating` / `stage.cursorMove` / `stage.cursorHide`: Control the updating indicator and guided pointer overlay.
- `wait` / `cue` / `gate` / `thread.complete`: Control timing, director cue events, interactive branching gates, and completion stamp state.

## Exports

- Components: `CodexShellPlayer`, `CodexShell`, `CodexToolRow`, `CodexDecisionComment`, `CodexInlineDecisionCard`, `CompletionStamp`, `StreamingText`, `StreamingMessageSections`
- Pure engine functions: `createInitialEngineState`, `applyCodexAction`, `stepUntilPause`, `resolveGateActions`
- Stylesheet: `codex-shell/style.css`

## License

MIT
