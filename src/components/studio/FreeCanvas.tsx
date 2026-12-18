"use client";

import React, { useState, useRef, useEffect, useCallback, useMemo } from "react";
import {
  StudioSignatureData,
  FreeElement,
} from "@/types/studio";
import { StudioAction } from "@/lib/studio/types";
import { THEME_PRESETS, getShapeBorderRadius, getSocialElementHeight } from "@/lib/studio/shared";
import {
  rectsOverlap,
  clampToCanvas,
  snap,
  resolveOverlap,
  Rect,
} from "@/lib/studio/free/geometry";
import FreeElementView, { ResizeHandle } from "./FreeElementView";
import { canPlaceSelection, expandSelection, selectionBounds } from "@/lib/studio/free/selection";
import { useCanvasMarquee } from "./useCanvasMarquee";

interface FreeCanvasProps {
  data: StudioSignatureData;
  selectedIds: string[];
  onSelect: (ids: string[]) => void;
  dispatch: (action: StudioAction) => void;
  zoom: number;
  onToast: (msg: string, isError?: boolean) => void;
  isEditingSavedSignature?: boolean;
  hideLabels?: boolean;
}

interface DragState {
  elementId: string;
  groupIds?: string[];
  pointerId: number;
  startX: number;
  startY: number;
  origX: number;
  origY: number;
  currentX: number;
  currentY: number;
  w: number;
  h: number;
}

interface ResizeState {
  elementId: string;
  handle: ResizeHandle;
  pointerId: number;
  startX: number;
  startY: number;
  origX: number;
  origY: number;
  origW: number;
  origH: number;
  aspectRatio: number;
  currentRect: Rect;
}

interface BottomDragState {
  pointerId: number;
  startY: number;
  startH: number;
}

interface GuideLine {
  type: "vertical" | "horizontal";
  position: number;
}

export default function FreeCanvas({
  data,
  selectedIds,
  onSelect,
  dispatch,
  zoom,
  onToast,
  isEditingSavedSignature = false,
  hideLabels = false,
}: FreeCanvasProps) {
  const canvasWidth = data.canvas?.width || 600;
  const canvasHeight = data.canvas?.height || 200;
  const elements = useMemo(() => data.elements || [], [data.elements]);
  const selection = useMemo(() => elements.filter((element) => selectedIds.includes(element.id)), [elements, selectedIds]);
  const isMultiSelected = selection.length > 1;
  const hasGroup = selection.some((element) => element.groupId);
  const isOneGroup = hasGroup && selection.every((element) => element.groupId === selection[0].groupId);

  const [dragState, setDragState] = useState<DragState | null>(null);
  const [resizeState, setResizeState] = useState<ResizeState | null>(null);
  const [bottomDragState, setBottomDragState] = useState<BottomDragState | null>(null);
  const [guides, setGuides] = useState<GuideLine[]>([]);
  const [isColliding, setIsColliding] = useState(false);

  const canvasRef = useRef<HTMLDivElement>(null);
  const marquee = useCanvasMarquee(canvasRef, elements, selectedIds, onSelect);
  const scale = zoom / 100;

  const themeKey = data.design?.theme || "corporate";
  const theme = THEME_PRESETS[themeKey] || THEME_PRESETS.corporate;
  const shape = data.design?.shape || "rounded";
  const cardRadius = getShapeBorderRadius(shape, "card", canvasHeight);

  const deleteSelection = useCallback(() => {
    if (selectedIds.length === 1) {
      dispatch({ type: "REMOVE_ELEMENT", payload: { id: selectedIds[0] } });
    } else {
      dispatch({ type: "REMOVE_ELEMENTS", payload: { ids: selectedIds } });
    }
    onSelect([]);
  }, [dispatch, onSelect, selectedIds]);

  const duplicateSelection = useCallback(() => {
    if (selectedIds.length === 1) {
      dispatch({ type: "DUPLICATE_ELEMENT", payload: { id: selectedIds[0] } });
    } else {
      dispatch({ type: "DUPLICATE_ELEMENTS", payload: { ids: selectedIds, copyId: crypto.randomUUID() } });
    }
  }, [dispatch, selectedIds]);

  const groupSelection = useCallback(() => {
    dispatch({ type: "GROUP_ELEMENTS", payload: { ids: selectedIds, groupId: crypto.randomUUID() } });
  }, [dispatch, selectedIds]);

  const ungroupSelection = useCallback(() => {
    dispatch({ type: "UNGROUP_ELEMENTS", payload: { ids: selectedIds } });
    onSelect(selectedIds);
  }, [dispatch, onSelect, selectedIds]);

  // Auto-grow canvas height if elements exceed canvas height (e.g. from text edit or adding elements)
  useEffect(() => {
    if (elements.length === 0) return;
    const lowestBottom = elements.reduce((max, el) => Math.max(max, el.y + el.h), 0);
    const requiredMin = Math.max(120, Math.min(480, lowestBottom));
    if (canvasHeight < requiredMin) {
      dispatch({ type: "SET_CANVAS_HEIGHT", payload: { height: requiredMin } });
    }
  }, [elements, canvasHeight, dispatch]);

  // Keyboard navigation & shortcuts
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable ||
          target.closest("[aria-modal=true], [role=listbox], [role=combobox]"))
      ) {
        return;
      }

      const command = e.metaKey || e.ctrlKey;
      const key = e.key.toLowerCase();
      const onCanvas = target?.closest("[data-studio-canvas-workspace]");
      if (command && key === "a" && onCanvas) {
        e.preventDefault();
        onSelect(elements.map(({ id }) => id));
        return;
      }
      if (command && key === "g" && onCanvas) {
        if (e.shiftKey ? hasGroup : isMultiSelected && !isOneGroup) {
          e.preventDefault();
          if (e.shiftKey) ungroupSelection();
          else groupSelection();
        }
        return;
      }

      const selectedEl = selection[0];
      if (!selectedEl) return;

      if (e.key === "Escape") {
        onSelect([]);
        return;
      }

      if (e.key === "Backspace" || e.key === "Delete") {
        e.preventDefault();
        deleteSelection();
        return;
      }

      if (command && key === "d") {
        e.preventDefault();
        duplicateSelection();
        return;
      }

      // Arrow keys nudge
      if (
        e.key === "ArrowLeft" ||
        e.key === "ArrowRight" ||
        e.key === "ArrowUp" ||
        e.key === "ArrowDown"
      ) {
        e.preventDefault();
        if (selectedEl.locked) return;
        const step = e.shiftKey ? 10 : 1;
        let dx = 0;
        let dy = 0;
        if (e.key === "ArrowLeft") dx = -step;
        if (e.key === "ArrowRight") dx = step;
        if (e.key === "ArrowUp") dy = -step;
        if (e.key === "ArrowDown") dy = step;
        if (isMultiSelected) {
          dispatch({ type: "MOVE_ELEMENTS", payload: { ids: selectedIds, dx, dy } });
          return;
        }

        const newX = selectedEl.x + dx;
        const newY = selectedEl.y + dy;
        const candidate: Rect = {
          x: newX,
          y: newY,
          w: selectedEl.w,
          h: selectedEl.h,
        };
        const clampedCand = clampToCanvas(candidate, { width: canvasWidth, height: canvasHeight }, shape);
        if (clampedCand.x !== candidate.x || clampedCand.y !== candidate.y) {
          return;
        }

        const others = elements.filter((el) => el.id !== selectedEl.id);
        const hasOverlap = others.some((other) => rectsOverlap(candidate, other));
        if (!hasOverlap) {
          dispatch({
            type: "MOVE_ELEMENT",
            payload: { id: selectedEl.id, x: newX, y: newY },
          });
        }
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedIds, selection, elements, canvasWidth, canvasHeight, shape, dispatch, onSelect, hasGroup, isMultiSelected, isOneGroup, groupSelection, ungroupSelection, deleteSelection, duplicateSelection]);

  // Handle Drag Start
  const handleStartDrag = useCallback(
    (id: string, e: React.PointerEvent) => {
      const el = elements.find((item) => item.id === id);
      if (!el || el.locked) return;
      const ids = selectedIds.includes(id) ? selectedIds : expandSelection(elements, [id]);
      const group = ids.length > 1 ? elements.filter((item) => ids.includes(item.id)) : null;
      if (group?.some((item) => item.locked)) return;
      const bounds = group ? selectionBounds(group) : el;

      e.stopPropagation();
      try {
        (e.target as HTMLElement).setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }

      setDragState({
        elementId: id,
        groupIds: group ? ids : undefined,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        origX: bounds.x,
        origY: bounds.y,
        currentX: bounds.x,
        currentY: bounds.y,
        w: bounds.w,
        h: bounds.h,
      });
      setIsColliding(false);
      setGuides([]);
    },
    [elements, selectedIds]
  );

  // Handle Resize Start
  const handleStartResize = useCallback(
    (id: string, handle: ResizeHandle, e: React.PointerEvent) => {
      const el = elements.find((item) => item.id === id);
      if (!el || el.locked) return;

      e.stopPropagation();
      try {
        (e.target as HTMLElement).setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }

      setResizeState({
        elementId: id,
        handle,
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        origX: el.x,
        origY: el.y,
        origW: el.w,
        origH: el.h,
        aspectRatio: el.w / Math.max(1, el.h),
        currentRect: { x: el.x, y: el.y, w: el.w, h: el.h },
      });
      setIsColliding(false);
    },
    [elements]
  );

  // Pointer Move (Drag or Resize)
  const handlePointerMove = useCallback(
    (e: React.PointerEvent) => {
      // 1. Dragging
      if (dragState && dragState.pointerId === e.pointerId) {
        const deltaX = (e.clientX - dragState.startX) / scale;
        const deltaY = (e.clientY - dragState.startY) / scale;

        let candX = dragState.origX + deltaX;
        let candY = dragState.origY + deltaY;

        if (!e.altKey) {
          candX = snap(candX, 4);
          candY = snap(candY, 4);
        }

        if (dragState.groupIds) {
          const canvas = { width: canvasWidth, height: canvasHeight };
          const clamped = clampToCanvas({ x: candX, y: candY, w: dragState.w, h: dragState.h }, canvas);
          const ids = new Set(dragState.groupIds);
          const group = elements.filter((element) => ids.has(element.id));
          const others = elements.filter((element) => !ids.has(element.id));
          setDragState({ ...dragState, currentX: clamped.x, currentY: clamped.y });
          setIsColliding(!canPlaceSelection(group, others, canvas, shape, clamped.x - dragState.origX, clamped.y - dragState.origY));
          return;
        }

        // Clamp to canvas boundaries and current card shape (pill curve insets)
        const clampedDrag = clampToCanvas(
          { x: candX, y: candY, w: dragState.w, h: dragState.h },
          { width: canvasWidth, height: canvasHeight },
          shape
        );
        candX = clampedDrag.x;
        candY = clampedDrag.y;

        // Alignment guides calculation
        const newGuides: GuideLine[] = [];
        const others = elements.filter((el) => el.id !== dragState.elementId);
        const candCenter = candX + dragState.w / 2;
        const candMiddle = candY + dragState.h / 2;
        const candRight = candX + dragState.w;
        const candBottom = candY + dragState.h;

        // Snap to canvas center
        const canvasCenterX = canvasWidth / 2;
        if (Math.abs(candCenter - canvasCenterX) <= 4 && !e.altKey) {
          candX = canvasCenterX - dragState.w / 2;
          newGuides.push({ type: "vertical", position: canvasCenterX });
        }

        // Check neighbor alignment lines
        for (const o of others) {
          const oCenter = o.x + o.w / 2;
          const oMiddle = o.y + o.h / 2;
          const oRight = o.x + o.w;
          const oBottom = o.y + o.h;

          // X alignments
          if (Math.abs(candX - o.x) <= 3) {
            newGuides.push({ type: "vertical", position: o.x });
          } else if (Math.abs(candRight - oRight) <= 3) {
            newGuides.push({ type: "vertical", position: oRight });
          } else if (Math.abs(candCenter - oCenter) <= 3) {
            newGuides.push({ type: "vertical", position: oCenter });
          }

          // Y alignments
          if (Math.abs(candY - o.y) <= 3) {
            newGuides.push({ type: "horizontal", position: o.y });
          } else if (Math.abs(candBottom - oBottom) <= 3) {
            newGuides.push({ type: "horizontal", position: oBottom });
          } else if (Math.abs(candMiddle - oMiddle) <= 3) {
            newGuides.push({ type: "horizontal", position: oMiddle });
          }
        }

        // Collision check
        const candidateRect: Rect = {
          x: candX,
          y: candY,
          w: dragState.w,
          h: dragState.h,
        };
        const colliding = others.some((other) => rectsOverlap(candidateRect, other));

        setDragState((prev) => (prev ? { ...prev, currentX: candX, currentY: candY } : null));
        setIsColliding(colliding);
        setGuides(newGuides);
        return;
      }

      // 2. Resizing
      if (resizeState && resizeState.pointerId === e.pointerId) {
        const deltaX = (e.clientX - resizeState.startX) / scale;
        const deltaY = (e.clientY - resizeState.startY) / scale;
        const el = elements.find((item) => item.id === resizeState.elementId);
        if (!el) return;

        let nextX = resizeState.origX;
        let nextY = resizeState.origY;
        let nextW = resizeState.origW;
        let nextH = resizeState.origH;

        const isMedia = el.type === "image" || el.type === "logo" || el.type === "banner";
        const h = resizeState.handle;

        if (h.includes("e")) {
          nextW = Math.max(8, resizeState.origW + deltaX);
        }
        if (h.includes("s")) {
          nextH = Math.max(8, resizeState.origH + deltaY);
        }
        if (h.includes("w")) {
          const wCandidate = Math.max(8, resizeState.origW - deltaX);
          nextX = resizeState.origX + (resizeState.origW - wCandidate);
          nextW = wCandidate;
        }
        if (h.includes("n")) {
          const hCandidate = Math.max(8, resizeState.origH - deltaY);
          nextY = resizeState.origY + (resizeState.origH - hCandidate);
          nextH = hCandidate;
        }

        // Maintain aspect ratio for media and social elements on all resize handles
        if (isMedia || el.type === "social") {
          if (h === "nw" || h === "ne" || h === "se" || h === "sw") {
            nextH = Math.max(8, Math.round(nextW / resizeState.aspectRatio));
            if (h === "nw" || h === "ne") {
              nextY = resizeState.origY + (resizeState.origH - nextH);
            }
          } else if (h === "e" || h === "w") {
            nextH = Math.max(8, Math.round(nextW / resizeState.aspectRatio));
            nextY = resizeState.origY + (resizeState.origH - nextH) / 2;
          } else if (h === "n" || h === "s") {
            nextW = Math.max(8, Math.round(nextH * resizeState.aspectRatio));
            nextX = resizeState.origX + (resizeState.origW - nextW) / 2;
          }
        }

        if (!e.altKey) {
          nextW = snap(nextW, 4);
          nextH = snap(nextH, 4);
          nextX = snap(nextX, 4);
          nextY = snap(nextY, 4);
        }

        // Clamp to canvas bounds
        const clamped = clampToCanvas(
          { x: nextX, y: nextY, w: nextW, h: nextH },
          { width: canvasWidth, height: canvasHeight },
          shape
        );

        const others = elements.filter((item) => item.id !== resizeState.elementId);
        const colliding = others.some((other) => rectsOverlap(clamped, other));

        setResizeState((prev) => (prev ? { ...prev, currentRect: clamped } : null));
        setIsColliding(colliding);
        return;
      }

      // 3. Bottom canvas height drag
      if (bottomDragState && bottomDragState.pointerId === e.pointerId) {
        const deltaY = (e.clientY - bottomDragState.startY) / scale;
        const lowestBottom = elements.reduce((max, item) => Math.max(max, item.y + item.h), 0);
        const minH = Math.max(120, lowestBottom + 24);
        const newH = Math.max(minH, Math.min(480, Math.round(bottomDragState.startH + deltaY)));
        dispatch({ type: "SET_CANVAS_HEIGHT", payload: { height: newH } });
      }
    },
    [
      dragState,
      resizeState,
      bottomDragState,
      scale,
      canvasWidth,
      canvasHeight,
      elements,
      dispatch,
      shape,
    ]
  );

  // Pointer Up (Release Drag or Resize)
  const handlePointerUp = useCallback(
    (e: React.PointerEvent) => {
      // 1. Release Drag
      if (dragState && dragState.pointerId === e.pointerId) {
        try {
          (e.target as HTMLElement).releasePointerCapture(e.pointerId);
        } catch {
          // ignore
        }

        if (dragState.groupIds) {
          if (e.type === "pointerup") {
            if (isColliding) {
              onToast("The selection must fit on the canvas without overlapping other elements.", true);
            } else {
              dispatch({
                type: "MOVE_ELEMENTS",
                payload: {
                  ids: dragState.groupIds,
                  dx: dragState.currentX - dragState.origX,
                  dy: dragState.currentY - dragState.origY,
                },
              });
            }
          }
          setDragState(null);
          setIsColliding(false);
          setGuides([]);
          return;
        }

        const movedEl = elements.find((item) => item.id === dragState.elementId);
        const hasActuallyMoved =
          Math.abs(dragState.currentX - dragState.origX) > 2 ||
          Math.abs(dragState.currentY - dragState.origY) > 2;

        if (movedEl && hasActuallyMoved) {
          const others = elements.filter((item) => item.id !== dragState.elementId);
          const candidate: FreeElement = {
            ...movedEl,
            x: dragState.currentX,
            y: dragState.currentY,
          };

          const hasOverlap = others.some((other) => rectsOverlap(candidate, other));

          if (hasOverlap) {
            // Attempt resolveOverlap
            const resolved = resolveOverlap(
              candidate,
              others,
              { width: canvasWidth, height: canvasHeight },
              { x: dragState.origX, y: dragState.origY },
              shape
            );

            if (resolved.x === dragState.origX && resolved.y === dragState.origY) {
              onToast("Elements cannot overlap in email signatures", true);
            } else {
              dispatch({
                type: "MOVE_ELEMENT",
                payload: { id: movedEl.id, x: resolved.x, y: resolved.y },
              });
            }
          } else {
            dispatch({
              type: "MOVE_ELEMENT",
              payload: { id: movedEl.id, x: candidate.x, y: candidate.y },
            });
          }
        }

        setDragState(null);
        setIsColliding(false);
        setGuides([]);
        return;
      }

      // 2. Release Resize
      if (resizeState && resizeState.pointerId === e.pointerId) {
        try {
          (e.target as HTMLElement).releasePointerCapture(e.pointerId);
        } catch {
          // ignore
        }
        const resizedEl = elements.find((item) => item.id === resizeState.elementId);
        if (resizedEl) {
          const others = elements.filter((item) => item.id !== resizeState.elementId);
          const candidate: FreeElement = {
            ...resizedEl,
            ...resizeState.currentRect,
          };

          const hasOverlap = others.some((other) => rectsOverlap(candidate, other));

          if (hasOverlap) {
            onToast("Elements cannot overlap in email signatures", true);
          } else {
            dispatch({
              type: "RESIZE_ELEMENT",
              payload: {
                id: resizedEl.id,
                x: candidate.x,
                y: candidate.y,
                w: candidate.w,
                h: candidate.h,
              },
            });
          }
        }

        setResizeState(null);
        setIsColliding(false);
        return;
      }

      // 3. Release Bottom Height Drag
      if (bottomDragState && bottomDragState.pointerId === e.pointerId) {
        setBottomDragState(null);
      }
    },
    [
      dragState,
      resizeState,
      bottomDragState,
      elements,
      canvasWidth,
      canvasHeight,
      dispatch,
      onToast,
      shape,
      isColliding,
    ]
  );

  // Start Bottom Drag
  function handleBottomDragStart(e: React.PointerEvent) {
    e.stopPropagation();
    try {
      (e.target as HTMLElement).setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    setBottomDragState({
      pointerId: e.pointerId,
      startY: e.clientY,
      startH: canvasHeight,
    });
  }

  // Handle Text Growth (push down intersecting elements below)
  function handleTextGrowth(textId: string, deltaH: number) {
    if (deltaH <= 0) return;
    const textEl = elements.find((el) => el.id === textId);
    if (!textEl || textEl.type !== "text") return;

    // Elements horizontally intersecting and below the text box
    const elementsToPush = elements.filter(
      (other) =>
        other.id !== textId &&
        other.x < textEl.x + textEl.w &&
        other.x + other.w > textEl.x &&
        other.y >= textEl.y + textEl.h
    );

    // Update text element height
    dispatch({
      type: "RESIZE_ELEMENT",
      payload: {
        id: textId,
        x: textEl.x,
        y: textEl.y,
        w: textEl.w,
        h: textEl.h + deltaH,
      },
    });

    // Push each intersecting element down
    for (const pushEl of elementsToPush) {
      dispatch({
        type: "MOVE_ELEMENT",
        payload: {
          id: pushEl.id,
          x: pushEl.x,
          y: Math.min(480 - pushEl.h, pushEl.y + deltaH),
        },
      });
    }
  }

  const isInteracting = Boolean(dragState || resizeState);
  const groupBounds = isMultiSelected ? selectionBounds(selection) : null;
  const groupButton = "rounded-md px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-[#245FD4] disabled:opacity-40";

  return (
    <div
      data-studio-canvas-workspace
      className="relative my-auto flex w-full flex-col items-center justify-center p-6 sm:p-12"
      onPointerDown={marquee.start}
      onPointerMove={(event) => {
        marquee.move(event);
        handlePointerMove(event);
      }}
      onPointerUp={(event) => {
        marquee.finish(event);
        handlePointerUp(event);
      }}
      onPointerCancel={(event) => {
        marquee.finish(event);
        handlePointerUp(event);
      }}
      onLostPointerCapture={marquee.finish}
    >
      {isMultiSelected && (
        <div
          data-floating-toolbar
          role="toolbar"
          aria-label="Selection actions"
          className="absolute inset-x-0 -top-2 z-50 mx-auto flex w-max max-w-full flex-wrap items-center justify-center gap-1 rounded-lg border border-slate-200 bg-white p-1 shadow-sm sm:top-1"
        >
          <span className="px-1.5 text-xs font-medium text-slate-600" aria-live="polite">
            {isOneGroup ? `${selection.length} grouped` : `${selection.length} selected`}
          </span>
          {!isOneGroup && <button type="button" className={groupButton} onClick={groupSelection}>Group</button>}
          {hasGroup && <button type="button" className={groupButton} onClick={ungroupSelection}>Ungroup</button>}
          <button type="button" className={groupButton} onClick={duplicateSelection} disabled={elements.length + selection.length > 40}>
            Duplicate
          </button>
          <button type="button" className={groupButton} onClick={deleteSelection} disabled={selection.every((element) => element.locked)}>
            Delete
          </button>
        </div>
      )}

      {/* Zoomed Container */}
      <div
        style={{
          transform: `scale(${scale})`,
          transformOrigin: "center center",
          transition: "transform 150ms ease",
        }}
        className="relative"
      >
        {/* Canvas Card */}
        <div
          ref={canvasRef}
          data-signature-canvas
          role="region"
          aria-label="Email signature canvas"
          tabIndex={0}
          className="touch-none focus:outline-none"
          style={{
            width: `${canvasWidth}px`,
            height: `${canvasHeight}px`,
            backgroundColor: theme.bg,
            border: `1px solid ${theme.border}`,
            borderRadius: cardRadius,
            position: "relative",
            overflow: "visible",
            boxShadow: "0 20px 25px -5px rgb(0 0 0 / 0.1), 0 8px 10px -6px rgb(0 0 0 / 0.1)",
            backgroundImage: isInteracting
              ? "radial-gradient(#CBD5E1 1.5px, transparent 1.5px)"
              : undefined,
            backgroundSize: isInteracting ? "8px 8px" : undefined,
          }}
        >
          {/* Alignment Guide Lines */}
          {guides.map((g, idx) =>
            g.type === "vertical" ? (
              <div
                key={`v-${idx}`}
                style={{
                  position: "absolute",
                  left: `${g.position}px`,
                  top: 0,
                  bottom: 0,
                  width: "1px",
                  backgroundColor: "#38BDF8",
                  zIndex: 25,
                  pointerEvents: "none",
                }}
              />
            ) : (
              <div
                key={`h-${idx}`}
                style={{
                  position: "absolute",
                  top: `${g.position}px`,
                  left: 0,
                  right: 0,
                  height: "1px",
                  backgroundColor: "#38BDF8",
                  zIndex: 25,
                  pointerEvents: "none",
                }}
              />
            )
          )}

          {/* Empty State */}
          {elements.length === 0 && (
            <div className={`absolute inset-0 flex flex-col items-center justify-center select-none p-6 text-center pointer-events-none ${themeKey === "dark" ? "text-slate-200" : "text-slate-400"}`}>
              <svg className="mb-2 h-8 w-8 text-slate-300" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                <rect x="3" y="3" width="18" height="18" rx="2" />
                <path d="M12 8v8" />
                <path d="M8 12h8" />
              </svg>
              <p className={`text-sm font-medium ${themeKey === "dark" ? "text-white" : "text-slate-500"}`}>
                Add elements from the left panel to start designing
              </p>
              <p className={`mt-1 text-xs ${themeKey === "dark" ? "text-slate-200" : "text-slate-400"}`}>
                Everything can be freely positioned and resized without overlapping
              </p>
            </div>
          )}

          {/* Keep every element inside the canvas while leaving the canvas resize handle accessible. */}
          <div
            className="absolute inset-0 overflow-hidden"
            style={{ borderRadius: cardRadius }}
          >
            {elements.map((el) => {
              const isTarget = selectedIds.includes(el.id);
              const isDraggingThis = dragState ? (dragState.groupIds?.includes(el.id) ?? dragState.elementId === el.id) : false;
              const isResizingThis = resizeState?.elementId === el.id;

              // Compute display rect (live during drag or resize)
              const displayEl: FreeElement = isDraggingThis && dragState
                ? { ...el, x: el.x + dragState.currentX - dragState.origX, y: el.y + dragState.currentY - dragState.origY }
                : isResizingThis && resizeState
                ? { ...el, ...resizeState.currentRect }
                : el;

              return (
                <FreeElementView
                  key={el.id}
                  element={displayEl}
                  data={data}
                  isSelected={isTarget}
                  isMultiSelected={isMultiSelected || Boolean(el.groupId && expandSelection(elements, [el.id]).length > 1)}
                  isColliding={isTarget && isColliding}
                  isDragging={isDraggingThis}
                  isResizing={isResizingThis}
                  showEditorOverlays={!hideLabels}
                  hideLabels={hideLabels}
                  onSelect={(id, e) => {
                    e.stopPropagation();
                    canvasRef.current?.focus({ preventScroll: true });
                    if (e.shiftKey || e.metaKey || e.ctrlKey) {
                      const groupIds = expandSelection(elements, [id]);
                      onSelect(selectedIds.includes(id)
                        ? selectedIds.filter((selected) => !groupIds.includes(selected))
                        : [...selectedIds, ...groupIds]);
                    } else if (!selectedIds.includes(id)) {
                      onSelect([id]);
                    }
                  }}
                  onStartDrag={handleStartDrag}
                  onStartResize={handleStartResize}
                  onTextChange={(id, text, height) => {
                    if (height !== undefined) {
                      dispatch({
                        type: "COMMIT_TEXT_EDIT",
                        payload: { id, text, height },
                      });
                    } else {
                      dispatch({
                        type: "UPDATE_ELEMENT",
                        payload: { id, updates: { text } },
                      });
                    }
                  }}
                  onTextGrowth={handleTextGrowth}
                  onSplitLines={(id, text) => {
                    dispatch({ type: "SPLIT_TEXT_ELEMENT", payload: { id, text } });
                  }}
                  isEditingSavedSignature={isEditingSavedSignature}
                  canvasHeight={canvasHeight}
                  onToast={onToast}
                />
              );
            })}
          </div>

          {groupBounds && (
            <div
              aria-hidden="true"
              className={`pointer-events-none absolute z-25 border border-dashed ${dragState?.groupIds && isColliding ? "border-red-600" : "border-[#245FD4]"}`}
              style={{
                left: groupBounds.x + (dragState?.groupIds ? dragState.currentX - dragState.origX : 0),
                top: groupBounds.y + (dragState?.groupIds ? dragState.currentY - dragState.origY : 0),
                width: groupBounds.w,
                height: groupBounds.h,
              }}
            />
          )}
          {marquee.rect && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute z-30 border border-[#245FD4] bg-[#245FD4]/10"
              style={{ left: marquee.rect.x, top: marquee.rect.y, width: marquee.rect.w, height: marquee.rect.h }}
            />
          )}

          {/* Canvas Height Drag Handle on Bottom Edge */}
          <div
            onPointerDown={handleBottomDragStart}
            role="slider"
            aria-label="Canvas height"
            aria-valuemin={120}
            aria-valuemax={480}
            aria-valuenow={canvasHeight}
            className="absolute -bottom-3 left-1/2 -translate-x-1/2 flex items-center justify-center cursor-row-resize z-40 group py-1 px-4"
            style={{ touchAction: "none" }}
            title="Drag to adjust canvas height"
          >
            <div className="w-12 h-2 rounded-full bg-slate-300 group-hover:bg-[#245FD4] transition-colors shadow-xs flex items-center justify-center">
              <div className="w-4 h-0.5 bg-white rounded-full opacity-70" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
