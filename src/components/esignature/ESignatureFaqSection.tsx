"use client";

import { useState } from "react";
import { FaqJsonLd } from "@/components/seo/StructuredData";

export interface ESignatureFaqItem {
  number: string;
  question: string;
  answer: string;
}

export const ESIGNATURE_FAQS: ESignatureFaqItem[] = [
  {
    number: "01",
    question: "Can I draw my signature online for free?",
    answer:
      "Yes! Sig Signature lets you draw my signature online completely free using the Draw tab. Use your mouse or touchpad — no account or sign-up needed.",
  },
  {
    number: "02",
    question: "Can I draw my signature in Google Docs?",
    answer:
      "Google Docs has a basic drawing tool but it doesn't give you a clean, professional signature. Use Sig Signature to draw signature online free, then copy-paste the transparent PNG into your Google Doc easily.",
  },
  {
    number: "03",
    question: "Can I draw my signature in Word?",
    answer:
      "Yes — draw your signature on Sig Signature, download the transparent PNG, and insert it into Microsoft Word as an image. It looks clean and professional with no background.",
  },
  {
    number: "04",
    question: "Can my signature be a drawing?",
    answer:
      "Absolutely! A hand-drawn signature is 100% valid and widely accepted. Use our canvas to draw your natural handwriting and save it as a transparent PNG for use anywhere.",
  },
  {
    number: "05",
    question: "Is Sig Signature free to use?",
    answer:
      "Yes — drawing, typing, and PDF signing are all free on Sig Signature. No watermark, no credit card, no sign-up required.",
  },
];

export default function ESignatureFaqSection() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  const toggle = (index: number) => {
    setOpenIndex(openIndex === index ? null : index);
  };

  const schemaFaqs = ESIGNATURE_FAQS.map((faq) => ({
    question: faq.question,
    answer: faq.answer,
  }));

  return (
    <section
      id="faq"
      aria-label="Frequently Asked Questions"
      className="relative z-10 w-full bg-surface py-12 sm:py-16 lg:py-20"
    >
      <FaqJsonLd faqs={schemaFaqs} />

      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="flex flex-col items-center text-center">
          <h2 className="font-heading mt-4 text-[clamp(1.8rem,1.125rem+2.25vw,2.7rem)] font-semibold tracking-tight text-slate-900 lg:text-[43px] xl:text-[49px] 2xl:text-[56px] 3xl:text-[61px]">
            Frequently Asked{" "}
            <span className="text-cta-gradient bg-gradient-to-r from-[#245FD4] to-[#022977] bg-clip-text text-transparent">
              Questions
            </span>
          </h2>
          <p className="font-body mt-4 max-w-2xl text-base text-slate-600 sm:text-lg">
            Everything You Need to Know About Sig Signature.
          </p>
        </div>

        {/* Accordion List with Landing Page UI & numbering */}
        <div className="mx-auto mt-12 max-w-4xl space-y-4">
          {ESIGNATURE_FAQS.map((faq, index) => {
            const isOpen = openIndex === index;
            return (
              <div
                key={faq.number}
                className="rounded-2xl border border-slate-200/80 bg-white transition-all duration-200 hover:border-slate-300 shadow-2xs"
              >
                <button
                  type="button"
                  onClick={() => toggle(index)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between p-5 sm:p-6 text-left cursor-pointer select-none"
                >
                  <div className="flex items-center gap-3 sm:gap-4 pr-4 min-w-0">
                    <span className="font-heading text-xs sm:text-sm font-bold text-slate-400 shrink-0">
                      {faq.number}
                    </span>
                    <span className="font-heading text-base sm:text-lg font-semibold text-slate-900">
                      {faq.question}
                    </span>
                  </div>
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-transparent transition-all duration-300 ${
                      isOpen ? "text-[#245FD4] rotate-180" : "text-slate-500 rotate-0"
                    }`}
                  >
                    <svg
                      className="h-4 w-4"
                      fill="none"
                      viewBox="0 0 24 24"
                      strokeWidth="2.5"
                      stroke="currentColor"
                      aria-hidden="true"
                    >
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
                    <div className="border-t border-slate-100 px-5 pt-3.5 pb-5 sm:px-6 sm:pt-4 sm:pb-6 text-sm sm:text-base text-slate-600 leading-relaxed font-body pl-10 sm:pl-12">
                      {faq.answer}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
