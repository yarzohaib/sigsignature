"use client";

import { useState } from "react";

export default function OutlookInstallationSteps() {
  const [activeTab, setActiveTab] = useState<"desktop" | "web">("desktop");

  const desktopSteps = [
    {
      num: "01",
      title: "Open Outlook Settings",
      desc: 'In the Outlook desktop app, click "File" in the top menu, select "Options", and navigate to "Mail". Click the "Signatures..." button on the right.',
    },
    {
      num: "02",
      title: "Go to the Signature Section",
      desc: 'Under the "Email Signature" tab, click "New", enter a descriptive name for your signature (e.g., "Work Signature"), and click OK.',
    },
    {
      num: "03",
      title: "Paste Your HTML Signature",
      desc: 'In Sig Signature, click "Copy Signature". Then return to Outlook, click inside the signature composition box, and press Ctrl+V (Cmd+V on Mac) to paste.',
    },
    {
      num: "04",
      title: "Set Defaults and Save",
      desc: 'Under "Choose default signature", select your email account and assign your new signature for new emails and replies. Click OK to save.',
    },
  ];

  const webSteps = [
    {
      num: "01",
      title: "Open Outlook Web Settings",
      desc: 'Sign in to Outlook on the web (outlook.office.com or Microsoft 365). Click the gear icon (⚙) in the top-right toolbar and select "View all Outlook settings".',
    },
    {
      num: "02",
      title: "Go to Compose and Reply",
      desc: 'Navigate to "Mail" in the left column, then select "Compose and reply". Click "+ New signature" and give it a name.',
    },
    {
      num: "03",
      title: "Paste Your HTML Signature",
      desc: 'In Sig Signature, click "Copy Signature". Return to Outlook Web, click inside the signature text area, and press Ctrl+V (Cmd+V on Mac) to paste.',
    },
    {
      num: "04",
      title: "Set Defaults and Save",
      desc: 'Under "Select default signatures", choose your new signature for new messages and for replies/forwards. Click "Save" at the bottom.',
    },
  ];

  const currentSteps = activeTab === "desktop" ? desktopSteps : webSteps;

  return (
    <div className="w-full">
      {/* Platform Toggle Pills */}
      <div className="flex justify-center mb-6 sm:mb-10">
        <div role="tablist" className="grid w-full max-w-[340px] grid-cols-2 rounded-full border border-slate-200/90 bg-white p-1 shadow-xs gap-1 sm:inline-flex sm:w-auto sm:max-w-none sm:p-1.5">
          <button
            type="button"
            onClick={() => setActiveTab("desktop")}
            role="tab"
            aria-selected={activeTab === "desktop"}
            className={`rounded-full px-3 py-2 text-xs leading-tight whitespace-nowrap sm:px-6 sm:py-2.5 sm:text-sm font-semibold transition cursor-pointer ${
              activeTab === "desktop"
                ? "bg-[#245FD4] text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
            }`}
            style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
          >
            <span className="sm:hidden">Desktop (Win &amp; Mac)</span>
            <span className="hidden sm:inline">Outlook Desktop (Windows &amp; Mac)</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("web")}
            role="tab"
            aria-selected={activeTab === "web"}
            className={`rounded-full px-3 py-2 text-xs leading-tight whitespace-nowrap sm:px-6 sm:py-2.5 sm:text-sm font-semibold transition cursor-pointer ${
              activeTab === "web"
                ? "bg-[#245FD4] text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
            }`}
            style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
          >
            <span className="sm:hidden">Web (Microsoft 365)</span>
            <span className="hidden sm:inline">Outlook Web (Microsoft 365)</span>
          </button>
        </div>
      </div>

      {/* 4 Stacked Step Cards matching Gmail Installation Steps */}
      <div className="space-y-4 max-w-4xl mx-auto">
        {currentSteps.map((step) => (
          <div
            key={step.num}
            className="flex items-start gap-5 sm:gap-6 rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-8 sm:px-9 shadow-2xs transition-all hover:border-slate-300 text-left"
          >
            {/* Number Pill */}
            <div className="flex h-10 w-10 sm:h-11 sm:w-11 shrink-0 items-center justify-center rounded-full border border-[#245FD4]/30 bg-[#EFF6FF] text-[#245FD4] font-heading font-bold text-sm sm:text-base">
              {step.num}
            </div>

            {/* Content */}
            <div className="min-w-0 flex-1 pt-0.5">
              <h3
                className="font-heading text-base sm:text-lg font-bold text-slate-900"
                style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
              >
                {step.title}
              </h3>
              <p
                className="mt-1.5 font-body text-xs sm:text-sm text-slate-600 leading-relaxed max-w-[660px]"
                style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
              >
                {step.desc}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
