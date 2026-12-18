import assert from "node:assert/strict";
import { test } from "node:test";
import type { FreeElement } from "../src/types/studio";
import { studioHistoryReducer } from "../src/lib/studio/free/history";
import { expandSelection } from "../src/lib/studio/free/selection";
import { INITIAL_STUDIO_DATA, studioReducer } from "../src/lib/studio/types";

function text(id: string, x: number, y: number): FreeElement {
  return { id, x, y, w: 50, h: 24, type: "text", text: id, size: "sm", align: "left", bold: false };
}

function makeCanvas() {
  return {
    ...INITIAL_STUDIO_DATA,
    elements: [text("a", 24, 24), text("b", 96, 48), text("other", 240, 48)],
  };
}

test("a group moves together, rejects a colliding move, and can be undone in one step", () => {
  const initial = { present: makeCanvas(), past: [], future: [] };
  const grouped = studioHistoryReducer(initial, {
    type: "GROUP_ELEMENTS", payload: { ids: ["a", "b"], groupId: "group" },
  });
  assert.deepEqual(expandSelection(grouped.present.elements || [], ["b"]), ["a", "b"]);

  const moved = studioHistoryReducer(grouped, {
    type: "MOVE_ELEMENTS", payload: { ids: ["a"], dx: 12, dy: 8 },
  });
  assert.deepEqual(moved.present.elements?.map(({ x, y }) => [x, y]), [[36, 32], [108, 56], [240, 48]]);
  const blocked = studioHistoryReducer(moved, {
    type: "MOVE_ELEMENTS", payload: { ids: ["b"], dx: 132, dy: -8 },
  });
  assert.equal(blocked, moved);
  assert.equal(studioHistoryReducer(moved, { type: "UNDO" }).present, grouped.present);
});

test("duplicating a group creates independent membership and ungrouping restores individual editing", () => {
  const grouped = studioReducer(makeCanvas(), {
    type: "GROUP_ELEMENTS", payload: { ids: ["a", "b"], groupId: "group" },
  });
  const duplicated = studioReducer(grouped, {
    type: "DUPLICATE_ELEMENTS", payload: { ids: ["a"], copyId: "copy" },
  });
  const elements = duplicated.elements || [];
  assert.deepEqual(expandSelection(elements, ["copy-0"]), ["copy-0", "copy-1"]);
  assert.deepEqual([elements[4].x - elements[3].x, elements[4].y - elements[3].y], [72, 24]);

  const deleted = studioReducer(duplicated, { type: "REMOVE_ELEMENTS", payload: { ids: ["copy-1"] } });
  assert.deepEqual(deleted.elements?.map(({ id }) => id), ["a", "b", "other"]);
  const ungrouped = studioReducer(deleted, { type: "UNGROUP_ELEMENTS", payload: { ids: ["a"] } });
  assert.deepEqual(expandSelection(ungrouped.elements || [], ["a"]), ["a"]);
});
