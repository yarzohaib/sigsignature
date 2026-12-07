"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { QUICK_ANSWERS } from "@/lib/helpData";

export default function QuickAnswers() {
  const [openId, setOpenId] = useState<string | null>(QUICK_ANSWERS[0]?.id || null);

  const toggleItem = (id: string) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  return (
    <section aria-labelledby="quick-answers-heading" className="flex flex-col">
      <div className="flex items-center justify-between mb-3.5">
        <h2
          id="quick-answers-heading"
          className="text-lg font-bold text-[#1E293B]"
          style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
        >
          Quick answers
        </h2>
      </div>

      <div className="rounded-2xl border border-[#E2E8F0] bg-white divide-y divide-[#F1F5F9] overflow-hidden">
        {QUICK_ANSWERS.map((item) => {
          const isOpen = openId === item.id;
          const buttonId = `faq-btn-${item.id}`;
          const panelId = `faq-panel-${item.id}`;

          return (
            <div key={item.id} className="transition-colors">
              <button
                type="button"
                id={buttonId}
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => toggleItem(item.id)}
                className="group flex w-full items-center justify-between gap-4 cursor-pointer p-4 sm:p-4.5 text-left transition hover:bg-slate-50/60 focus-visible:outline-none focus-visible:bg-slate-50 focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#245FD4]/40"
              >
                <span
                  className={`text-[13px] sm:text-sm font-semibold leading-snug transition-colors ${
                    isOpen ? "text-[#245FD4]" : "text-[#1E293B]"
                  }`}
                  style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                >
                  {item.question}
                </span>

                <span className="shrink-0">
                  <span
                    className={`flex h-6 w-6 sm:h-7 sm:w-7 items-center justify-center rounded-full transition-all duration-300 ease-out ${
                      isOpen
                        ? "bg-[#245FD4] text-white shadow-xs"
                        : "bg-white text-[#94A3B8] border border-[#E2E8F0] shadow-2xs group-hover:bg-[#EFF6FF] group-hover:text-[#245FD4] group-hover:border-[#C8D8FA]"
                    }`}
                  >
                    {isOpen ? (
                      <svg className="h-3 w-3 stroke-[3]" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 12h-15" />
                      </svg>
                    ) : (
                      <svg className="h-3 w-3 stroke-[2.5]" fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                      </svg>
                    )}
                  </span>
                </span>
              </button>

              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    id={panelId}
                    role="region"
                    aria-labelledby={buttonId}
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.25, ease: "easeInOut" }}
                    className="overflow-hidden"
                  >
                    <div
                      className="px-4 pb-4 sm:px-4.5 sm:pb-4.5 text-xs sm:text-[13px] text-[#64748B] leading-relaxed"
                      style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                    >
                      {item.answer}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </section>
  );
}
