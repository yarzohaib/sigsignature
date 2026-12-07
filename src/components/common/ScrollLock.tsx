"use client";

import { useEffect, useRef } from "react";
import { lockScroll } from "@/lib/scrollLock";

/**
 * Drop this inside any overlay (modal backdrop, dropdown menu, mobile drawer).
 * While it is mounted the page behind cannot scroll; scrolling still works
 * inside the element that contains it (its parent element).
 */
export default function ScrollLock() {
  const markerRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = markerRef.current?.parentElement ?? null;
    return lockScroll(root);
  }, []);

  return <span ref={markerRef} hidden aria-hidden="true" />;
}
