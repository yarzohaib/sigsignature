"use client";

import React from "react";
import type { ESignatureMode } from "./ESignatureClientInteractive";

interface ESignatureNavButtonProps {
  mode: ESignatureMode;
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

export default function ESignatureNavButton({
  mode,
  children,
  className,
  style,
}: ESignatureNavButtonProps) {
  const href = `/e-signature#${mode}`;

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", href);
      // The workspace handles the scroll itself (it knows when its sections finish
      // collapsing). A second smooth scroll from here fought that animation and the
      // page jumped at the end of the transition.
      window.dispatchEvent(
        new CustomEvent("set-esignature-mode", { detail: { mode } })
      );
    }
  };

  return (
    <a
      href={href}
      onClick={handleClick}
      className={className}
      style={style}
    >
      {children}
    </a>
  );
}
