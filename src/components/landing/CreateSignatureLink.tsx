"use client";

import type { ComponentProps } from "react";
import Link from "next/link";
import { useStoredAuth } from "@/hooks/useStoredAuth";

export const FREE_SIGNATURE_EDITOR_HREF = "/templates?template=minimal-clean";

export default function CreateSignatureLink(props: Omit<ComponentProps<typeof Link>, "href">) {
  const isAuthenticated = useStoredAuth();

  return <Link {...props} href={isAuthenticated ? "/dashboard" : FREE_SIGNATURE_EDITOR_HREF} />;
}
