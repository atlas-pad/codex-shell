import type { CodexScript, CodexShellChrome } from "../src";

export const DEMO_CHROME: CodexShellChrome = {
  newThread: "New thread",
  automations: "Automations",
  skills: "Skills",
  threads: "Threads",
  now: "now",
  settings: "Settings",
  composerPlaceholder: "Ask for follow-up changes...",
  local: "Local",
  defaultPermissions: "Default permissions",
  updating: "Updating...",
};

export const AGENT_PROMPT = `Build an interactive Codex demo for this product using the open-source \`codex-shell\` package so visitors on our landing page (or a dedicated /demo route) can actually click through how our product works inside Codex.

Steps:
1. Install \`codex-shell\` and its peer dependencies:
   npm install github:kagura-chen/codex-shell react lucide-react
   Import \`"codex-shell/style.css"\` alongside \`CodexShellPlayer\`.
2. Inspect \`node_modules/codex-shell/dist/index.d.ts\` to check the exact \`CodexScript\`, \`CodexAction\`, \`CodexShellChrome\`, and \`CodexShellPlayer\` types.
3. Inspect our product in this repo and pick 1 high-impact user workflow that best demonstrates our product inside Codex.
4. Design a crisp, zero-backend \`CodexScript\` (plain JSON action sequence) with:
   - \`composer.prefill\` + a \`gate\` (\`trigger: "composer.send"\`) so the visitor clicks Send to start
   - \`chat.userMessage\`, \`tool.start\` / \`tool.done\`, \`panel.open\`, and \`tab.open\`
   - At least one real interactive \`gate\` (\`trigger: "stage.action"\` or \`"card.action"\`) where the visitor clicks a button in our product UI (or an inline chat card) and calls \`ctx.triggerGate(gateId, branchKey)\`
   - \`tab.update\` (with \`statePatch\`) to reflect the live result in our UI, followed by a streaming \`chat.assistantMessage\` (\`stream: true\`), \`chat.waitForStream\`, and \`thread.complete\`
5. Mount our real product UI (or a realistic, self-contained interactive preview of it) inside \`renderTab\` (and \`renderCard\` if using inline chat cards).
6. Wire the component into our landing page or a demo route, verify TypeScript/build passes, and test the full clickable flow in a browser.`;

export interface DemoPreset {
  id: "trace" | "audit" | "review";
  label: string;
  tagline: string;
  script: CodexScript;
}

export const DEMO_PRESETS: readonly DemoPreset[] = [
  {
    id: "trace",
    label: "Side Panel + Decision",
    tagline: "Prefill a prompt, run tools, open your app in the side panel, and let the visitor pick a branch.",
    script: {
      id: "trace-demo",
      title: "Profile checkout latency",
      folder: "checkout-api",
      actions: [
        {
          type: "composer.prefill",
          mention: "$trace",
          text: "Profile POST /v1/checkout and open the live trace so I can pick the fix.",
          sendAriaLabel: "Send prompt",
        },
        { type: "gate", id: "send-trace", trigger: "composer.send" },
        { type: "composer.clear" },
        {
          type: "chat.userMessage",
          id: "u1",
          mention: "$trace",
          text: "Profile POST /v1/checkout and open the live trace so I can pick the fix.",
        },
        { type: "tool.start", id: "t1", summary: "Capturing production trace spans..." },
        { type: "wait", ms: 650 },
        { type: "tool.done", id: "t1", summary: "Captured 142 spans (p95: 840ms)" },
        { type: "tool.start", id: "t2", summary: "Opening Trace Inspector in side panel..." },
        { type: "wait", ms: 420 },
        { type: "sidebar.collapse", collapsed: true },
        { type: "panel.open" },
        {
          type: "tab.open",
          id: "trace-tab",
          brand: "Trace",
          title: "POST /v1/checkout · p95 840ms",
          surface: "trace",
          state: {
            mode: "before",
            selectedFix: "batch",
            appliedFix: null,
          },
        },
        { type: "tool.done", id: "t2", summary: "Opened Trace Inspector · 1 bottleneck found" },
        {
          type: "chat.assistantMessage",
          id: "a1",
          stream: true,
          text: "I isolated the bottleneck: inventory.checkStock() runs inside a per-item loop (18 sequential queries, 610ms total). Pick your preferred fix directly in the side panel.",
        },
        { type: "chat.waitForStream", messageId: "a1" },
        {
          type: "gate",
          id: "pick-fix",
          trigger: "stage.action",
          branches: {
            batch: [
              { type: "stage.updating", updating: true },
              { type: "tool.start", id: "t3", summary: "Applying batched WHERE sku IN (...) query..." },
              { type: "wait", ms: 720 },
              {
                type: "tab.update",
                id: "trace-tab",
                title: "POST /v1/checkout · p95 190ms",
                statePatch: { mode: "after", appliedFix: "batch" },
              },
              { type: "stage.updating", updating: false },
              { type: "tool.done", id: "t3", summary: "Re-verified trace: p95 dropped 840ms -> 190ms" },
              {
                type: "chat.assistantMessage",
                id: "a2",
                stream: true,
                sections: [
                  {
                    heading: "Batched inventory lookup applied",
                    bullets: [
                      { lead: "Queries per checkout", text: "18 sequential -> 1 batched query" },
                      { lead: "Checkout p95 latency", text: "840ms -> 190ms (-77%)" },
                    ],
                  },
                ],
              },
              { type: "chat.waitForStream", messageId: "a2" },
              { type: "thread.complete" },
            ],
            cache: [
              { type: "stage.updating", updating: true },
              { type: "tool.start", id: "t3", summary: "Wiring 15s Redis read-through cache..." },
              { type: "wait", ms: 720 },
              {
                type: "tab.update",
                id: "trace-tab",
                title: "POST /v1/checkout · p95 140ms",
                statePatch: { mode: "after", appliedFix: "cache" },
              },
              { type: "stage.updating", updating: false },
              { type: "tool.done", id: "t3", summary: "Re-verified trace: p95 dropped 840ms -> 140ms" },
              {
                type: "chat.assistantMessage",
                id: "a2",
                stream: true,
                sections: [
                  {
                    heading: "Redis read-through cache applied",
                    bullets: [
                      { lead: "Cache hit path", text: "Sub-12ms inventory lookup (15s TTL)" },
                      { lead: "Checkout p95 latency", text: "840ms -> 140ms (-83%)" },
                    ],
                  },
                ],
              },
              { type: "chat.waitForStream", messageId: "a2" },
              { type: "thread.complete" },
            ],
          },
        },
      ],
    },
  },
  {
    id: "audit",
    label: "Inline Card + Multi-Tab",
    tagline: "Render interactive cards right inside the chat stream and open multiple tabs in the side panel.",
    script: {
      id: "audit-demo",
      title: "Audit design tokens",
      folder: "web-app",
      actions: [
        {
          type: "composer.prefill",
          mention: "$design-lint",
          text: "Why do our secondary buttons look washed out compared to our docs?",
          sendAriaLabel: "Send prompt",
        },
        { type: "gate", id: "send-audit", trigger: "composer.send" },
        { type: "composer.clear" },
        {
          type: "chat.userMessage",
          id: "u1",
          mention: "$design-lint",
          text: "Why do our secondary buttons look washed out compared to our docs?",
        },
        { type: "tool.start", id: "t1", summary: "Scanning design-tokens.css..." },
        { type: "wait", ms: 550 },
        { type: "tool.done", id: "t1", summary: "Suggested workflow: Contrast & Token Audit" },
        {
          type: "chat.assistantMessage",
          id: "a1",
          stream: true,
          text: "I can run our 2-tab Contrast & Token Audit across your app and docs to pinpoint every WCAG AA failure. Ready to run it?",
        },
        { type: "chat.waitForStream", messageId: "a1" },
        {
          type: "chat.appendCard",
          id: "audit-card",
          cardType: "workflow-launch",
          props: {
            title: "Contrast & Token Audit",
            badge: "Recommended",
            meta: "2 tabs · WCAG AA Report · Token Diff",
            cta: "Run this audit",
            launched: false,
          },
        },
        {
          type: "gate",
          id: "launch-audit",
          trigger: "card.action",
          targetId: "audit-card",
          branches: {
            run: [
              { type: "chat.updateCard", id: "audit-card", patch: { launched: true } },
              { type: "tool.start", id: "t2", summary: "Comparing app vs. docs contrast ratios..." },
              { type: "wait", ms: 650 },
              { type: "sidebar.collapse", collapsed: true },
              { type: "panel.open" },
              {
                type: "tab.open",
                id: "contrast-tab",
                brand: "Lint",
                title: "Contrast Report",
                surface: "contrast",
                state: { fixed: false },
                activate: true,
              },
              {
                type: "tab.open",
                id: "diff-tab",
                brand: "Lint",
                title: "Token Diff",
                surface: "diff",
                state: { fixed: false },
                activate: false,
              },
              { type: "tool.done", id: "t2", summary: "Opened 2 tabs · 3 contrast failures found" },
              {
                type: "chat.assistantMessage",
                id: "a2",
                stream: true,
                text: "Done — switch between Contrast Report and Token Diff on the right. Your --btn-secondary-fg sits at 2.5:1 on #F8FAFC instead of 4.5:1.",
              },
              { type: "chat.waitForStream", messageId: "a2" },
              { type: "thread.complete" },
            ],
          },
        },
      ],
    },
  },
  {
    id: "review",
    label: "Visual Review + Live Patch",
    tagline: "Start with your UI already open, let the visitor click a region to comment, and patch it live.",
    script: {
      id: "review-demo",
      title: "Polish retention dashboard",
      folder: "pulse-ui",
      initialItems: [
        {
          kind: "user",
          id: "u0",
          mention: "$ui-review",
          text: "Open the retention dashboard prototype so I can mark layout fixes directly.",
        },
        {
          kind: "assistant",
          id: "a0",
          text: "The prototype is open on the right. Click the highlighted filter toolbar to leave a review note — I will patch only that region.",
        },
      ],
      actions: [
        { type: "sidebar.collapse", collapsed: true },
        { type: "panel.open" },
        {
          type: "tab.open",
          id: "proto-tab",
          brand: "Pulse",
          title: "Retention Dashboard · Prototype",
          surface: "prototype",
          state: {
            popoverOpen: false,
            toolbarCompact: false,
          },
        },
        {
          type: "gate",
          id: "send-comment",
          trigger: "stage.action",
          branches: {
            compact: [
              {
                type: "chat.userMessage",
                id: "u1",
                mention: "@Codex",
                text: "These 6 stacked filter pills eat two rows and squish the chart. Collapse them into a single Filters (3) dropdown.",
                contextChip: {
                  title: "Area #1 · Filter Toolbar",
                  subtitle: "Retention Dashboard",
                },
              },
              { type: "stage.updating", updating: true },
              { type: "tool.start", id: "t1", summary: "Patching FilterToolbar.tsx..." },
              { type: "wait", ms: 700 },
              {
                type: "tab.update",
                id: "proto-tab",
                statePatch: { popoverOpen: false, toolbarCompact: true },
              },
              { type: "stage.updating", updating: false },
              { type: "tool.done", id: "t1", summary: "Updated FilterToolbar.tsx (+18 / -31 lines)" },
              {
                type: "chat.assistantMessage",
                id: "a1",
                stream: true,
                text: "Collapsed the secondary pills into a single Filters (3) trigger and gave the retention chart 44px more vertical room. All KPI cards and activity rows stayed untouched.",
              },
              { type: "chat.waitForStream", messageId: "a1" },
              { type: "thread.complete" },
            ],
          },
        },
      ],
    },
  },
];
