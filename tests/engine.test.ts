import assert from "node:assert/strict";
import test from "node:test";
import {
  applyCodexAction,
  createInitialEngineState,
  resolveGateActions,
  stepUntilPause,
  type CodexAction,
  type CodexScript,
} from "../src/actions.ts";

function runScript(
  script: CodexScript,
  choices: Record<string, string | undefined> = {},
) {
  let state = createInitialEngineState(script);
  let queue: readonly CodexAction[] = script.actions;
  const cues: string[] = [];

  for (let guard = 0; guard < 200; guard++) {
    const stepped = stepUntilPause(state, queue);
    state = stepped.state;
    queue = stepped.remaining;
    cues.push(...stepped.reachedCues);

    if (stepped.waitMs !== null) continue;
    if (stepped.waitForStreamId) continue;
    if (state.pendingGate) {
      const choice = choices[state.pendingGate.id];
      queue = resolveGateActions(state.pendingGate, queue, choice);
      state = { ...state, pendingGate: null };
      continue;
    }
    break;
  }

  return { state, cues };
}

test("applyCodexAction handles chat, context chips, tool grouping, cards, tabs, and cursor", () => {
  const script: CodexScript = {
    id: "unit-primitives",
    title: "Primitives",
    folder: "demo",
    actions: [],
  };
  let state = createInitialEngineState(script);

  state = applyCodexAction(state, {
    type: "composer.prefill",
    mention: "$atlas",
    text: "Inspect layout",
  });
  assert.equal(state.composer?.mention, "$atlas");

  state = applyCodexAction(state, {
    type: "chat.userMessage",
    id: "u1",
    contextChip: { title: "Review Comment", subtitle: "area 640x92" },
    mention: "@Codex",
    text: "Tighten the filter toolbar",
  });
  assert.equal(state.items.length, 1);
  assert.equal(state.items[0].kind, "user");
  if (state.items[0].kind === "user") {
    assert.equal(state.items[0].contextChip?.title, "Review Comment");
  }

  state = applyCodexAction(state, { type: "tool.start", id: "t1", summary: "Reading" });
  state = applyCodexAction(state, { type: "tool.done", id: "t1", summary: "Read complete" });
  state = applyCodexAction(state, {
    type: "tab.open",
    id: "board",
    title: "Prototype v1",
    surface: "prototype",
    state: { fixed: false },
    activate: true,
  });
  state = applyCodexAction(state, {
    type: "tab.update",
    id: "board",
    statePatch: { fixed: true },
  });
  state = applyCodexAction(state, { type: "stage.cursorMove", left: "40%", top: "20%" });

  assert.equal(state.tabs.length, 1);
  assert.equal(state.tabs[0].state.fixed, true);
  assert.deepEqual(state.cursor, { left: "40%", top: "20%" });
});

test("stepUntilPause and resolveGateActions execute branching gates to completion", () => {
  const script: CodexScript = {
    id: "branch-demo",
    title: "Branching Demo",
    folder: "app",
    actions: [
      { type: "panel.open" },
      {
        type: "tab.open",
        id: "main",
        title: "Board",
        surface: "board",
        state: { choice: null },
        activate: true,
      },
      { type: "cue", id: "ready", label: "Ready" },
      {
        type: "gate",
        id: "pick-option",
        trigger: "stage.action",
        targetId: "main",
        branches: {
          a: [
            { type: "tab.update", id: "main", statePatch: { choice: "a" } },
            { type: "chat.assistantMessage", id: "m-a", text: "Applied A", stream: true },
            { type: "chat.waitForStream", messageId: "m-a" },
          ],
          b: [
            { type: "tab.update", id: "main", statePatch: { choice: "b" } },
            { type: "chat.assistantMessage", id: "m-b", text: "Applied B", stream: true },
            { type: "chat.waitForStream", messageId: "m-b" },
          ],
        },
      },
      { type: "thread.complete", completed: true },
    ],
  };

  const result = runScript(script, { "pick-option": "b" });
  assert.equal(result.state.status, "done");
  assert.equal(result.state.completed, true);
  assert.equal(result.state.tabs[0].state.choice, "b");
  assert.deepEqual(result.cues, ["ready"]);
});
