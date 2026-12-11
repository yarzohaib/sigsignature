"use client";

import { useEffect, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import useWideSignatureLayout from "./useWideSignatureLayout";

export default function ESignatureFlowSections({ children }: { children: ReactNode }) {
  const animateLayout = useWideSignatureLayout();
  const [flowStarted, setFlowStarted] = useState(false);

  useEffect(() => {
    const startFlow = () => setFlowStarted(true);
    const resetFlow = () => setFlowStarted(false);
    window.addEventListener("esignature-flow-started", startFlow);
    window.addEventListener("reset-esignature-flow", resetFlow);
    return () => {
      window.removeEventListener("esignature-flow-started", startFlow);
      window.removeEventListener("reset-esignature-flow", resetFlow);
    };
  }, []);

  return (
    <AnimatePresence initial={false}>
      {!flowStarted && (
        <motion.div
          key="esignature-page-sections"
          layout={animateLayout}
          initial={{ opacity: 1, height: "auto" }}
          exit={animateLayout
            ? { opacity: 0, height: 0, y: -24, scale: 0.99, filter: "blur(6px)" }
            : undefined}
          transition={{
            layout: { duration: 0.55, ease: [0.22, 1, 0.36, 1] },
            opacity: { duration: 0.35 },
            height: { duration: 0.5, ease: [0.22, 1, 0.36, 1] },
            default: { duration: 0.45, ease: [0.22, 1, 0.36, 1] },
          }}
          className="overflow-hidden"
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
}
