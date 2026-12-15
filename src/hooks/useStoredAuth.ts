"use client";

import { useSyncExternalStore } from "react";
import { getStoredToken } from "@/app/lib/auth";

function subscribe(onChange: () => void) {
  // Session writes notify this tab before finishing their cookie update.
  const onSessionChange = () => queueMicrotask(onChange);
  window.addEventListener("sig_avatar_update", onSessionChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener("sig_avatar_update", onSessionChange);
    window.removeEventListener("storage", onChange);
  };
}

const getServerSnapshot = () => null;

export function useStoredAccessToken() {
  return useSyncExternalStore(subscribe, getStoredToken, getServerSnapshot);
}

export function useStoredAuth() {
  return Boolean(useStoredAccessToken());
}
