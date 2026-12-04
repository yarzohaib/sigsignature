"use client";

import { createContext, useContext } from "react";
import type { AdminMe, AdminPermission, AdminPreferences } from "@/lib/admin/types";

export interface AdminContextValue {
  me: AdminMe;
  can: (permission: AdminPermission) => boolean;
  setPreferences: (prefs: AdminPreferences) => void;
  updateMe: (patch: Partial<Pick<AdminMe, "firstName" | "lastName" | "avatarUrl">>) => void;
  unreadCount: number;
  refreshNotifications: () => void;
  inboxCount: number;
}

export const AdminContext = createContext<AdminContextValue | null>(null);

export function useAdmin(): AdminContextValue {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error("useAdmin must be used inside the Admin Panel shell");
  return ctx;
}

export const ROLE_LABELS: Record<AdminMe["role"], string> = {
  superadmin: "Super admin",
  admin: "Admin",
  editor: "Editor",
};
