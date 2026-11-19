"use client";

import { useState } from "react";
import SectionBadge from "@/components/landing/SectionBadge";
import { FaqJsonLd } from "@/components/seo/StructuredData";

export interface ESignatureFaqItem {
  number: string;
  question: string;
  answer: string;
}

export const ESIGNATURE_FAQS: ESignatureFaqItem[] = [
  {
    number: "01",
    question: "Is it legal to use a typed or drawn electronic signature?",
    answer:
      "Yes. Electronic signatures are legally recognized in many countries, including the United States under the ESIGN Act and the European Union under eIDAS. However, legal enforceability depends on the document type, applicable regulations, and local requirements.",
  },
  {
    number: "02",
    question: "Can I use my signature for official documents or legal contracts?",
    answer:
      "Electronic signatures are accepted for many everyday business documents, agreements, and contracts. However, certain documents, such as wills, property deeds, or specific court documents, may require handwritten signatures, notarization, or additional legal formalities. Always check the requirements in your jurisdiction.",
  },
  {
    number: "03",
    question: "Can I download my signature with a transparent background?",
    answer:
      "Absolutely! SigSignature lets you download your signature as a transparent PNG, making it easy to place your handwritten design over PDFs, documents, images, and different backgrounds without an unwanted white box.",
  },
  {
    number: "04",
    question: "What is the best way to create a professional signature?",
    answer:
      "It depends on your personal preference. You can type your name and explore elegant cursive styles for a polished appearance, or draw your signature by hand for a more natural and personal look.",
  },
  {
    number: "05",
    question: "Is SigSignature free to use?",
    answer:
      "SigSignature is designed to make signature creation accessible and convenient. You can create, customize, and download your signature for personal and professional use without a complicated registration process.",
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
          <SectionBadge label="FAQS" />
          <h2 className="font-heading mt-4 text-[clamp(1.8rem,1.125rem+2.25vw,2.7rem)] font-semibold tracking-tight text-slate-900 lg:text-[43px] xl:text-[49px] 2xl:text-[56px] 3xl:text-[61px]">
            Frequently Asked{" "}
            <span className="text-cta-gradient bg-gradient-to-r from-[#245FD4] to-[#022977] bg-clip-text text-transparent">
              Questions
            </span>
          </h2>
          <p className="font-body mt-4 max-w-2xl text-base text-slate-600 sm:text-lg">
            Everything You Need to Know About SigSignature.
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
