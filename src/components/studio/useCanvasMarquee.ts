"use client";

import { useEffect, useRef, useState, type PointerEvent, type RefObject } from "react";
import type { FreeElement } from "@/types/studio";
import { rectsOverlap, type Rect } from "@/lib/studio/free/geometry";

type Point = { x: number; y: number };

export function useCanvasMarquee(
  canvasRef: RefObject<HTMLDivElement | null>,
  elements: readonly FreeElement[],
  selectedIds: string[],
  onSelect: (ids: string[]) => void,
) {
  const [rect, setRect] = useState<Rect | null>(null);
  const gesture = useRef<{
    id: number;
    start: Point;
    viewportStart: Point;
    pointer: Point;
    base: string[];
    started: boolean;
  } | null>(null);
  const frame = useRef(0);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  function canvasPoint(canvas: HTMLDivElement, pointer: Point): Point {
    const bounds = canvas.getBoundingClientRect();
    return {
      x: (pointer.x - bounds.left) * canvas.offsetWidth / bounds.width - canvas.clientLeft,
      y: (pointer.y - bounds.top) * canvas.offsetHeight / bounds.height - canvas.clientTop,
    };
  }

  function getRect(canvas: HTMLDivElement, start: Point, pointer: Point): Rect {
    const end = canvasPoint(canvas, pointer);
    return {
      x: Math.min(start.x, end.x),
      y: Math.min(start.y, end.y),
      w: Math.abs(end.x - start.x),
      h: Math.abs(end.y - start.y),
    };
  }

  function start(event: PointerEvent<HTMLDivElement>) {
    const canvas = canvasRef.current;
    const target = event.target;
    if (!canvas || !event.isPrimary || event.button !== 0 || !(target instanceof Element) ||
      target.closest("button, [data-element-id], [data-floating-toolbar]") ||
      (event.pointerType === "touch" && !canvas.contains(target))) return;

    const pointer = { x: event.clientX, y: event.clientY };
    gesture.current = {
      id: event.pointerId,
      start: canvasPoint(canvas, pointer),
      viewportStart: pointer,
      pointer,
      base: event.shiftKey || event.metaKey || event.ctrlKey ? selectedIds : [],
      started: false,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
    canvas.focus({ preventScroll: true });
    event.preventDefault();

    const scroller = canvas.closest<HTMLElement>("[data-studio-scroll-area]");
    function update() {
      const active = gesture.current;
      if (!active || !canvas) return;
      if (active.started) {
        if (scroller) {
          const bounds = scroller.getBoundingClientRect();
          const edge = 40;
          const speed = (position: number, start: number, end: number) =>
            Math.max(-18, Math.min(18, (Math.max(0, position - end + edge) - Math.max(0, start + edge - position)) / 2));
          scroller.scrollBy({
            left: speed(active.pointer.x, bounds.left, bounds.right),
            top: speed(active.pointer.y, bounds.top, bounds.bottom),
            behavior: "instant",
          });
        }
        const next = getRect(canvas, active.start, active.pointer);
        setRect((previous) => previous && previous.x === next.x && previous.y === next.y &&
          previous.w === next.w && previous.h === next.h ? previous : next);
      }
      frame.current = requestAnimationFrame(update);
    }
    frame.current = requestAnimationFrame(update);
  }

  function move(event: PointerEvent<HTMLDivElement>) {
    const active = gesture.current;
    if (!active || active.id !== event.pointerId) return;
    active.pointer = { x: event.clientX, y: event.clientY };
    active.started ||= Math.hypot(event.clientX - active.viewportStart.x, event.clientY - active.viewportStart.y) >= 4;
  }

  function finish(event: PointerEvent<HTMLDivElement>) {
    const active = gesture.current;
    if (!active || active.id !== event.pointerId) return;
    gesture.current = null;
    cancelAnimationFrame(frame.current);
    setRect(null);
    if (event.type !== "pointerup" || !canvasRef.current) return;

    const bounds = getRect(canvasRef.current, active.start, { x: event.clientX, y: event.clientY });
    const hits = active.started && bounds.w > 0 && bounds.h > 0
      ? elements.filter((element) => rectsOverlap(bounds, element)).map((element) => element.id)
      : [];
    onSelect([...new Set([...active.base, ...hits])]);
  }

  return { rect, start, move, finish };
}
