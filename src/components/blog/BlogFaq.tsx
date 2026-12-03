"use client";

import { useState } from "react";
import InlineMarkdown from "@/components/blog/InlineMarkdown";
import type { BlogFaqItem } from "@/lib/blogUtils";

/**
 * Same accordion look as the homepage FAQ (components/landing/FaqSection.tsx),
 * fed by the questions found inside a blog post. Renders nothing when empty.
 */
export default function BlogFaq({ faqs }: { faqs: BlogFaqItem[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  if (faqs.length === 0) return null;

  return (
    <section id="frequently-asked-questions" aria-label="Frequently Asked Questions" className="mt-14 scroll-mt-28">
      <div className="flex flex-col items-start">
        <h2 className="font-heading text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
          Frequently Asked <span className="text-[#245FD4]">Questions</span>
        </h2>
      </div>

      <div className="mt-8 space-y-4">
        {faqs.map((faq, index) => {
          const isOpen = openIndex === index;
          return (
            <div
              key={faq.question}
              className="rounded-2xl border border-slate-200/80 bg-white shadow-2xs transition-all duration-200 hover:border-slate-300"
            >
              <button
                type="button"
                onClick={() => setOpenIndex(isOpen ? null : index)}
                aria-expanded={isOpen}
                className="flex w-full cursor-pointer select-none items-center justify-between p-5 text-left sm:p-6"
              >
                <span className="font-heading pr-4 text-base font-semibold text-slate-900 sm:text-lg">
                  <InlineMarkdown text={faq.question} />
                </span>
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition-all duration-300 ${
                    isOpen ? "rotate-180 text-[#245FD4]" : "rotate-0 text-slate-500"
                  }`}
                >
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth="2.5" stroke="currentColor" aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                  </svg>
                </span>
              </button>
              <div
                className={`grid transition-[grid-template-rows,opacity] duration-300 ease-in-out ${
                  isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                }`}
              >
                <div className="overflow-hidden">
                  <div className="font-body border-t border-slate-100 px-5 pb-5 pt-3.5 text-sm leading-relaxed text-slate-600 sm:px-6 sm:pb-6 sm:pt-4 sm:text-base">
                    <InlineMarkdown text={faq.answer} />
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
