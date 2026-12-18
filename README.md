# codex-shell

[![npm version](https://img.shields.io/npm/v/@atlas-pad/codex-shell?color=1f4d3a)](https://www.npmjs.com/package/@atlas-pad/codex-shell) [![License: MIT](https://img.shields.io/badge/License-MIT-ffdc4a.svg)](./LICENSE) [![Live Demo](https://img.shields.io/badge/Live_Demo-atlaspad.ai-1f4d3a)](https://atlas-pad.github.io/codex-shell/) [![Discord](https://img.shields.io/badge/Discord-Join-5865F2)](https://discord.gg/yRRkJKAUc)

**English** | [简体中文](./README.zh-CN.md)

**Show off your product running inside Codex — interactive, playable, right on your landing page or docs.**

Drop in your real React UI, script the agent conversation and tool calls in plain JSON, and let visitors actually click through your Codex workflow with zero backend and zero live LLM calls.

<p align="center">
  <a href="https://atlas-pad.github.io/codex-shell/"><strong>&#9654; Try the Live Interactive Demo (clickable) &rarr;</strong></a>
</p>

<p align="center">
  <a href="https://atlas-pad.github.io/codex-shell/">
    <img src="./assets/demo-hero.gif" alt="Interactive codex-shell demo — click to open the live playable player" width="100%" />
  </a>
</p>

<sub>GitHub READMEs strip JavaScript, so click the preview above to play with all 3 interactive demos live on GitHub Pages.</sub>

> **Live in production on [AtlasPad](https://atlaspad.ai)**: `codex-shell` was built to power the interactive Codex walkthroughs on the **[AtlasPad homepage](https://atlaspad.ai)** — *the live scratchpad for working with agents*. Try it live there to see how a real product embeds interactive side-panel workflows.

---

## Examples

All three demos below run on the exact same `<CodexShellPlayer />` component and atomic JSON script engine — only the right-hand `renderTab` (and optional `renderCard`) UI changes.

### 1. Side-Panel App & Interactive Decision Gates
Prefill a prompt, animate tool calls, slide open your app in the Codex side panel, and pause at a real interactive `gate` until the visitor clicks an option in your UI.

<img src="./assets/example-side-panel.png" alt="Interactive side-panel decision workflow inside Codex" width="100%" />

### 2. Inline Action Cards in Chat + Multi-Tab Workspace
Render custom interactive cards right inside the Codex chat stream (`renderCard`) and open or switch between multiple side-panel tabs (`tab.open`, `tab.activate`).

<img src="./assets/example-inline-cards.png" alt="Inline interactive card inside Codex chat stream" width="100%" />

### 3. Multi-Round Visual Feedback & Live UI Patching
Let visitors annotate, click, or trigger multi-round edits on your real product interface and watch Codex patch the stage state and stream a summary back.

<img src="./assets/example-visual-review.png" alt="Multi-round visual prototype review inside Codex side panel" width="100%" />

---

## Turn Your Product Into a Demo Like This

Want to showcase your own app, MCP server, or developer tool running inside Codex? **Copy and paste this prompt into your coding agent (Codex, Claude Code, or Cursor) inside your repo:**

```text
Build an interactive Codex demo for this product using the open-source `codex-shell` package so visitors on our landing page (or a dedicated /demo route) can actually click through how our product works inside Codex.

Steps:
1. Install `codex-shell` and its peer dependencies:
   npm install @atlas-pad/codex-shell react lucide-react
   Import `"@atlas-pad/codex-shell/style.css"` alongside `CodexShellPlayer`.
2. Inspect `node_modules/codex-shell/dist/index.d.ts` to check the exact `CodexScript`, `CodexAction`, `CodexShellChrome`, and `CodexShellPlayer` types.
3. Inspect our product in this repo and pick 1 high-impact user workflow that best demonstrates our product inside Codex.
4. Design a crisp, zero-backend `CodexScript` (plain JSON action sequence) with:
   - `composer.prefill` + a `gate` (`trigger: "composer.send"`) so the visitor clicks Send to start
   - `chat.userMessage`, `tool.start` / `tool.done`, `panel.open`, and `tab.open`
   - At least one real interactive `gate` (`trigger: "stage.action"` or `"card.action"`) where the visitor clicks a button in our product UI (or an inline chat card) and calls `ctx.triggerGate(gateId, branchKey)`
   - `tab.update` (with `statePatch`) to reflect the live result in our UI, followed by a streaming `chat.assistantMessage` (`stream: true`), `chat.waitForStream`, and `thread.complete` (keep `stampTiming="afterStream"` so the completion stamp lands cleanly after streaming finishes)
5. Mount our real product UI (or a realistic, self-contained interactive preview of it) inside `renderTab` (and `renderCard` if using inline chat cards).
6. Wire the component into our landing page or a demo route, verify TypeScript/build passes, and test the full clickable flow in a browser.
```

---

## Quick Start

```bash
npm install @atlas-pad/codex-shell react lucide-react
```

```tsx
import {
  CodexShellPlayer,
  type CodexScript,
  type CodexShellChrome,
} from "@atlas-pad/codex-shell";
import "@atlas-pad/codex-shell/style.css";

const script: CodexScript = {
  id: "product-demo",
  title: "Audit checkout latency",
  folder: "checkout-api",
  actions: [
    {
      type: "composer.prefill",
      mention: "$my-tool",
      text: "Profile the checkout API and open the trace view.",
    },
    { type: "gate", id: "send", trigger: "composer.send" },
    { type: "composer.clear" },
    {
      type: "chat.userMessage",
      id: "u1",
      mention: "$my-tool",
      text: "Profile the checkout API and open the trace view.",
    },
    { type: "tool.start", id: "t1", summary: "Running checkout trace..." },
    { type: "wait", ms: 700 },
    { type: "tool.done", id: "t1", summary: "Captured 142 spans (p95: 840ms)" },
    { type: "panel.open" },
    {
      type: "tab.open",
      id: "trace",
      title: "Checkout Trace",
      brand: "MyApp",
      surface: "trace",
      state: { optimized: false },
    },
    {
      type: "gate",
      id: "apply-fix",
      trigger: "stage.action",
      branches: {
        accept: [
          { type: "tab.update", id: "trace", statePatch: { optimized: true } },
          {
            type: "chat.assistantMessage",
            id: "a1",
            stream: true,
            text: "Batched the N+1 inventory query. Checkout p95 dropped from 840ms to 190ms.",
          },
          { type: "chat.waitForStream", messageId: "a1" },
          { type: "thread.complete" },
        ],
      },
    },
  ],
};

export function ProductDemo({ chrome }: { chrome: CodexShellChrome }) {
  return (
    <CodexShellPlayer
      scripts={[script]}
      chrome={chrome}
      renderTab={(tab, ctx) => (
        <YourProductStage
          state={tab.state}
          onApplyFix={() => ctx.triggerGate("apply-fix", "accept")}
        />
      )}
    />
  );
}
```

---

## Atomic `CodexAction` Primitives

<details>
<summary>View all supported script actions and exports</summary>

A `CodexScript` is a plain JSON array of atomic actions:

- **Composer**: `composer.prefill`, `composer.clear`
- **Chat**: `chat.userMessage`, `chat.assistantMessage`, `chat.waitForStream`, `chat.appendCard`, `chat.updateCard`
- **Tool rows**: `tool.start`, `tool.update`, `tool.done`
- **Layout**: `panel.open`, `panel.close`, `sidebar.collapse`, `mobilePane.set`
- **Side-panel tabs**: `tab.open`, `tab.activate`, `tab.update`, `tab.close`
- **Stage overlays**: `stage.updating`, `stage.cursorMove`, `stage.cursorHide`
- **Control flow**: `wait`, `cue`, `gate` (with optional branching), `thread.complete`

**Exports**
- Components: `CodexShellPlayer`, `CodexShell`, `CodexToolRow`, `CodexDecisionComment`, `CodexInlineDecisionCard`, `CompletionStamp`, `StreamingText`, `StreamingMessageSections`
- Pure engine functions: `createInitialEngineState`, `applyCodexAction`, `stepUntilPause`, `resolveGateActions`
- Stylesheet: `codex-shell/style.css`

**AtlasPad Storyboard Boards**
If you design your walkthrough on an AtlasPad storyboard board, your agent can also read `data.script` and `data.chrome` directly from the board's `02 Codex Shell` component via `component_read` and pass them straight into `<CodexShellPlayer />`.

</details>

## License

MIT
