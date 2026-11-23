"use client";

import Image from "next/image";

export default function RealEstateGeneratorHeroMockup() {
  return (
    <div className="relative w-full max-w-[560px] xl:max-w-[590px] 2xl:max-w-[620px] mx-auto lg:mr-0 lg:ml-auto">
      {/* Floating Badge 1: Top Status Pill */}
      <div className="animate-float-1 absolute top-[10%] -left-3 sm:-left-6 lg:-left-7 xl:-left-8 z-20 flex select-none items-center gap-2 sm:gap-3 2xl:gap-3.5 rounded-xl sm:rounded-2xl border border-slate-100 bg-white/95 px-3 py-2 sm:px-4 sm:py-3 2xl:px-5 2xl:py-3.5 shadow-[0_14px_32px_rgba(0,0,0,0.12)] backdrop-blur-xs">
        <div className="flex h-9 w-9 sm:h-11 sm:w-11 2xl:h-12 2xl:w-12 shrink-0 items-center justify-center rounded-full bg-[#DCEBFF]">
          <svg
            className="h-4 w-4 text-brand sm:h-5 sm:w-5 2xl:h-6 2xl:w-6"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </div>
        <div className="flex flex-col text-left leading-tight">
          <span className="font-heading text-[11px] sm:text-xs 2xl:text-sm font-bold tracking-wider text-slate-900">
            ✓ Real estate email signature verified
          </span>
          <span className="font-body text-[10px] sm:text-[11px] 2xl:text-xs text-slate-500">
            MLS &amp; brokerage ready
          </span>
        </div>
      </div>

      {/* Outer Browser/App Window Container with Dark Blue Gradient Frame */}
      <div
        className="rounded-[36px] sm:rounded-[48px] p-5 sm:p-6 xl:p-7 shadow-2xl"
        style={{
          background:
            "linear-gradient(127.78deg, #022977 0%, #001F5C 49.58%, #022977 95.66%)",
        }}
      >
        {/* Inner White Container */}
        <div className="rounded-[24px] sm:rounded-[34px] bg-white p-4 sm:p-6 xl:p-7 shadow-xs">
          {/* Browser Top URL Pill */}
          <div className="mb-5 sm:mb-7 flex items-center justify-center">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50/80 px-4 py-1 sm:px-5 sm:py-1.5 text-xs sm:text-[13px] font-mono text-slate-500 shadow-2xs">
              <span className="h-1.5 w-1.5 sm:h-2 sm:w-2 rounded-full bg-slate-400" />
              <span>www.sigsignature.com</span>
            </div>
          </div>

          {/* Email Header Subject & Greeting */}
          <div className="px-2 sm:px-4 pt-1 pb-6 sm:pb-8 text-left space-y-4 sm:space-y-5">
            <p className="font-body text-xs sm:text-sm font-semibold text-slate-900">
              Subject: A signature that feels like you.
            </p>
            <div className="space-y-3 text-xs sm:text-[13px] text-slate-600 font-body leading-relaxed">
              <p>Hi Henry,</p>
              <p>Thank you for getting in touch. Look forward to speaking with you.</p>
            </div>
          </div>

          {/* Signature Card Inside Window */}
          <div className="rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 xl:p-6 shadow-xs text-left">
            <div className="flex items-start gap-4 sm:gap-5">
              {/* Avatar / Portrait */}
              <div className="relative h-14 w-14 sm:h-16 sm:w-16 shrink-0 overflow-hidden rounded-full border border-slate-200 shadow-2xs">
                <Image
                  src="/sophia-reynolds.png"
                  alt="Sarah Jenkins - Licensed Real Estate Agent"
                  width={64}
                  height={64}
                  className="h-full w-full object-cover"
                />
              </div>

              {/* Signature Details */}
              <div className="min-w-0 flex-1 space-y-1 sm:space-y-2">
                <h4 className="font-heading text-base sm:text-lg font-bold text-slate-900 leading-tight">
                  Sarah Jenkins
                </h4>
                <p className="font-body text-xs sm:text-sm text-slate-500 font-medium leading-tight">
                  Licensed Real Estate Agent
                </p>
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-[13px] text-[#245FD4] font-medium pt-1">
                  <span className="hover:underline cursor-default">sarah@vanguardrealty.com</span>
                  <span className="text-slate-300">•</span>
                  <span className="text-slate-600">DRE #01948201</span>
                  <span className="text-slate-300">•</span>
                  <span className="text-slate-600">+1 555 382-9104</span>
                </div>

                {/* View active listings CTA Button */}
                <div className="pt-3 sm:pt-4">
                  <div
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#245FD4] px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-2xs cursor-default select-none transition hover:opacity-95"
                    style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                  >
                    <span>View active listings</span>
                    <span>→</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Floating Badge 2: Bottom Floating Pill */}
      <div className="animate-float-2 absolute -right-2 sm:-right-4 lg:-right-6 xl:-right-7 bottom-[4%] z-20 flex select-none items-center gap-2 sm:gap-3 2xl:gap-3.5 rounded-xl sm:rounded-2xl border border-slate-100 bg-white/95 px-3 py-2 sm:px-4 sm:py-3 2xl:px-5 2xl:py-3.5 shadow-[0_14px_32px_rgba(0,0,0,0.12)] backdrop-blur-xs">
        <div className="flex h-9 w-9 sm:h-11 sm:w-11 2xl:h-12 2xl:w-12 shrink-0 items-center justify-center rounded-full bg-slate-950">
          <svg
            className="h-4 w-4 text-white fill-current sm:h-5 sm:w-5 2xl:h-6 2xl:w-6"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path d="M12 2L14.2 9.8L22 12L14.2 14.2L12 22L9.8 14.2L2 12L9.8 9.8L12 2Z" />
            <circle cx="5" cy="5" r="1.5" />
          </svg>
        </div>
        <div className="flex flex-col text-left leading-tight">
          <span className="font-heading text-[11px] sm:text-sm 2xl:text-base font-bold text-slate-900">
            🔒 MLS &amp; brokerage compliance ready
          </span>
          <span className="font-body text-[9px] sm:text-[11px] 2xl:text-xs text-slate-500">
            across email clients
          </span>
        </div>
      </div>
    </div>
  );
}
