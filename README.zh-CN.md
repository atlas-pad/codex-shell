# codex-shell

[![npm version](https://img.shields.io/npm/v/@atlas-pad/codex-shell?color=1f4d3a)](https://www.npmjs.com/package/@atlas-pad/codex-shell) [![License: MIT](https://img.shields.io/badge/License-MIT-ffdc4a.svg)](./LICENSE) [![Live Demo](https://img.shields.io/badge/Live_Demo-atlaspad.ai-1f4d3a)](https://atlas-pad.github.io/codex-shell/) [![Discord](https://img.shields.io/badge/Discord-Join-5865F2)](https://discord.gg/yRRkJKAUc)

[English](./README.md) | **简体中文**

**把你的产品在 Codex 里的真实运行效果，做成可交互、可点击的演示直接放进官网首页或文档。**

直接接入你现有的 React UI，用纯 JSON 编排 Agent 对话与工具调用，让访客无需后端、无需真实 LLM 调用，就能在页面上亲手点完整个 Codex 协作流程。

<p align="center">
  <a href="https://atlas-pad.github.io/codex-shell/"><strong>&#9654; 体验在线交互演示（可点击） &rarr;</strong></a>
</p>

<p align="center">
  <a href="https://atlas-pad.github.io/codex-shell/">
    <img src="./assets/demo-hero.gif" alt="codex-shell 交互演示预览 — 点击打开在线可玩播放器" width="100%" />
  </a>
</p>

<sub>GitHub README 会移除 JavaScript，点击上方预览图即可在 GitHub Pages 上体验全部 3 套完整交互演示。</sub>

> **真实线上案例 — [AtlasPad 官网首页](https://atlaspad.ai)**：`codex-shell` 最初正是为了驱动 **[AtlasPad（与 Agent 协作的 Live 草稿纸）](https://atlaspad.ai)** 首页的交互式 Codex 演练而抽离出来的开源库。可以直接打开 [atlaspad.ai](https://atlaspad.ai) 体验它在真实产品首页中的完整运行效果。

---

## 示例场景

以下 3 套演示全部跑在同一个 `<CodexShellPlayer />` 组件与原子 JSON 动作引擎上，唯一变化的只有右侧 `renderTab`（以及可选的 `renderCard`）业务界面：

### 1. 侧边栏应用与交互式决策门（Decision Gates）
预填提示词、播放工具调用动画、在 Codex 侧边栏滑出你的产品界面，并停在真实的 `gate` 节点上，等待访客在你的 UI 里点选方案后继续推进。

<img src="./assets/example-side-panel.png" alt="Codex 侧边栏交互式决策工作流" width="100%" />

### 2. 对话流内嵌交互卡片 + 多标签工作区
直接在 Codex 对话流里渲染自定义交互卡片（`renderCard`），并打开或切换多个侧边栏标签页（`tab.open`、`tab.activate`）。

<img src="./assets/example-inline-cards.png" alt="Codex 对话流内嵌交互卡片" width="100%" />

### 3. 多轮视觉反馈与实时界面更新
允许访客在你的真实产品界面上多轮点击、批注或触发修改，并实时看到 Codex 回写舞台状态、流式输出总结。

<img src="./assets/example-visual-review.png" alt="Codex 侧边栏多轮视觉原型评审" width="100%" />

---

## 一键给你的产品做出同款演示

想展示你的应用、MCP Server 或开发者工具在 Codex 里的使用体验？**直接把下面这段提示词复制给仓库里的 Coding Agent（Codex、Claude Code 或 Cursor）：**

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

## 快速开始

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

## 原子 `CodexAction` 原语

<details>
<summary>查看全部支持的动作与导出 API</summary>

`CodexScript` 是一组纯 JSON 原子动作数组：

- **输入框**：`composer.prefill`、`composer.clear`
- **对话流**：`chat.userMessage`、`chat.assistantMessage`、`chat.waitForStream`、`chat.appendCard`、`chat.updateCard`
- **工具调用行**：`tool.start`、`tool.update`、`tool.done`
- **布局控制**：`panel.open`、`panel.close`、`sidebar.collapse`、`mobilePane.set`
- **侧边栏标签页**：`tab.open`、`tab.activate`、`tab.update`、`tab.close`
- **舞台叠层**：`stage.updating`、`stage.cursorMove`、`stage.cursorHide`
- **流程控制**：`wait`、`cue`、`gate`（支持分支）、`thread.complete`

**主要导出**
- 组件：`CodexShellPlayer`、`CodexShell`、`CodexToolRow`、`CodexDecisionComment`、`CodexInlineDecisionCard`、`CompletionStamp`、`StreamingText`、`StreamingMessageSections`
- 纯函数引擎：`createInitialEngineState`、`applyCodexAction`、`stepUntilPause`、`resolveGateActions`
- 样式表：`codex-shell/style.css`

**搭配 AtlasPad 故事板使用**
如果你在 [AtlasPad](https://atlaspad.ai) 的故事板白板上设计产品演练，Agent 可以直接通过 `component_read` 读取 `02 Codex Shell` 组件里的 `data.script` 和 `data.chrome`，直接喂给 `<CodexShellPlayer />`。

</details>

## 开源协议

MIT
