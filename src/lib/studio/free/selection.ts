import type { FreeElement } from "@/types/studio";
import { clampToCanvas, rectsOverlap, type CanvasSize, type Rect } from "./geometry";

export function expandSelection(elements: readonly FreeElement[], ids: readonly string[]): string[] {
  const selected = new Set(ids);
  const groups = new Set(elements.flatMap(({ id, groupId }) => selected.has(id) && groupId ? [groupId] : []));
  return elements.filter(({ id, groupId }) => selected.has(id) || (groupId && groups.has(groupId))).map(({ id }) => id);
}

export function selectionBounds(elements: readonly Rect[]): Rect {
  const x = Math.min(...elements.map((element) => element.x));
  const y = Math.min(...elements.map((element) => element.y));
  return {
    x,
    y,
    w: Math.max(...elements.map((element) => element.x + element.w)) - x,
    h: Math.max(...elements.map((element) => element.y + element.h)) - y,
  };
}

export function canPlaceSelection(
  selection: readonly Rect[],
  others: readonly Rect[],
  canvas: CanvasSize,
  shape: string,
  dx: number,
  dy: number,
): boolean {
  return selection.every((element) => {
    const moved = { ...element, x: element.x + dx, y: element.y + dy };
    const clamped = clampToCanvas(moved, canvas, shape);
    return (
      moved.x === clamped.x && moved.y === clamped.y &&
      moved.w === clamped.w && moved.h === clamped.h &&
      !others.some((other) => rectsOverlap(moved, other))
    );
  });
}
