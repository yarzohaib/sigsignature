import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { studioHistoryReducer, type StudioHistoryState } from "../src/lib/studio/free/history";
import { INITIAL_STUDIO_DATA } from "../src/lib/studio/types";

const fresh = (): StudioHistoryState => ({ past: [], present: INITIAL_STUDIO_DATA, future: [] });

describe("Design Studio undo history", () => {
  test("re-applying the current shape does not create an undo step", () => {
    const shape = INITIAL_STUDIO_DATA.design?.shape || "rounded";
    const next = studioHistoryReducer(fresh(), { type: "SET_SHAPE", payload: shape });
    assert.equal(next.past.length, 0);
    assert.equal(next.future.length, 0);
  });

  test("a real change is still undoable and redoable", () => {
    const current = INITIAL_STUDIO_DATA.design?.shape || "rounded";
    const other = current === "square" ? "rounded" : "square";
    const changed = studioHistoryReducer(fresh(), { type: "SET_SHAPE", payload: other });
    assert.equal(changed.past.length, 1);
    const undone = studioHistoryReducer(changed, { type: "UNDO" });
    assert.equal(undone.past.length, 0);
    assert.equal(undone.future.length, 1);
    assert.equal(undone.present.design?.shape, current);
    const redone = studioHistoryReducer(undone, { type: "REDO" });
    assert.equal(redone.present.design?.shape, other);
  });
});
