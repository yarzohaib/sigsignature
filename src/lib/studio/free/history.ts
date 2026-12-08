import { StudioSignatureData } from "@/types/studio";
import { StudioAction, studioReducer } from "../types";

export interface StudioHistoryState {
  past: StudioSignatureData[];
  present: StudioSignatureData;
  future: StudioSignatureData[];
}

export type StudioHistoryAction =
  | StudioAction
  | { type: "UNDO" }
  | { type: "REDO" };

const MAX_HISTORY_STEPS = 50;

/** Structural equality for plain JSON-like studio data (no functions, dates or cycles). */
function isSameData(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    for (let i = 0; i < a.length; i++) if (!isSameData(a[i], b[i])) return false;
    return true;
  }
  const ao = a as Record<string, unknown>;
  const bo = b as Record<string, unknown>;
  const aKeys = Object.keys(ao).filter((k) => ao[k] !== undefined);
  const bKeys = Object.keys(bo).filter((k) => bo[k] !== undefined);
  if (aKeys.length !== bKeys.length) return false;
  for (const k of aKeys) if (!isSameData(ao[k], bo[k])) return false;
  return true;
}

export function studioHistoryReducer(
  state: StudioHistoryState,
  action: StudioHistoryAction
): StudioHistoryState {
  if (action.type === "UNDO") {
    if (state.past.length === 0) return state;
    const previous = state.past[state.past.length - 1];
    const newPast = state.past.slice(0, state.past.length - 1);
    return {
      past: newPast,
      present: previous,
      future: [state.present, ...state.future],
    };
  }

  if (action.type === "REDO") {
    if (state.future.length === 0) return state;
    const next = state.future[0];
    const newFuture = state.future.slice(1);
    return {
      past: [...state.past, state.present],
      present: next,
      future: newFuture,
    };
  }

  if (action.type === "SET_FULL_STATE") {
    return {
      past: [],
      present: action.payload,
      future: [],
    };
  }

  const nextPresent = studioReducer(state.present, action);
  // Actions that change nothing (e.g. re-selecting the current shape) must not
  // create an undo step, otherwise Undo looks enabled but does nothing.
  if (nextPresent === state.present || isSameData(nextPresent, state.present)) {
    return state;
  }

  const newPast = [
    ...state.past.slice(Math.max(0, state.past.length - (MAX_HISTORY_STEPS - 1))),
    state.present,
  ];

  return {
    past: newPast,
    present: nextPresent,
    future: [],
  };
}
