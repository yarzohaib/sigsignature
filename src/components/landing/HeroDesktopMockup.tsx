"use client";

import { useSyncExternalStore } from "react";
import dynamic from "next/dynamic";

// Same outer box as HeroLiveMockup, so swapping it in causes no layout shift.
function MockupPlaceholder() {
  return (
    <div
      aria-hidden="true"
      className="relative w-full min-w-0 max-w-full overflow-hidden rounded-[2.2rem] bg-white drop-shadow-md"
      style={{ aspectRatio: "895 / 683" }}
    />
  );
}

// The animated builder mockup (and its animation code) is only downloaded on
// screens where it is actually shown. Mobile never loads it.
const HeroLiveMockup = dynamic(() => import("./HeroLiveMockup"), {
  ssr: false,
  loading: MockupPlaceholder,
});

const DESKTOP_QUERY = "(min-width: 768px)";

const subscribe = (onChange: () => void) => {
  const mql = window.matchMedia(DESKTOP_QUERY);
  mql.addEventListener("change", onChange);
  return () => mql.removeEventListener("change", onChange);
};
const getSnapshot = () => window.matchMedia(DESKTOP_QUERY).matches;
const getServerSnapshot = () => false;

export default function HeroDesktopMockup() {
  const isDesktop = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return isDesktop ? <HeroLiveMockup /> : <MockupPlaceholder />;
}
