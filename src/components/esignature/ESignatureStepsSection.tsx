"use client";

import { useRef } from "react";
import { motion, useScroll, useTransform, useSpring, useReducedMotion } from "motion/react";
import Reveal from "@/components/motion/Reveal";

export default function ESignatureStepsSection() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const shouldReduceMotion = useReducedMotion();

  // Track scroll progression specifically while this section traverses the viewport
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "end start"],
  });

  // Responsive spring with smooth, jitter-free damping
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 120,
    damping: 24,
    mass: 0.2,
  });

  // Map scroll progress to the dashed stroke offset (moves smoothly on scroll only, never constant loop)
  const strokeOffset = useTransform(smoothProgress, [0, 1], [160, -160]);

  // Map progress to light up halo auras and circle scales as you scroll past each step
  const halo1Opacity = useTransform(smoothProgress, [0.15, 0.35, 0.55], [0.15, 0.7, 0.25]);
  const halo2Opacity = useTransform(smoothProgress, [0.35, 0.55, 0.75], [0.15, 0.7, 0.25]);
  const halo3Opacity = useTransform(smoothProgress, [0.55, 0.75, 0.95], [0.15, 0.7, 0.25]);

  const halo1Scale = useTransform(smoothProgress, [0.15, 0.35, 0.55], [1, 1.14, 1]);
  const halo2Scale = useTransform(smoothProgress, [0.35, 0.55, 0.75], [1, 1.14, 1]);
  const halo3Scale = useTransform(smoothProgress, [0.55, 0.75, 0.95], [1, 1.14, 1]);

  const haloOpacities = [halo1Opacity, halo2Opacity, halo3Opacity];
  const haloScales = [halo1Scale, halo2Scale, halo3Scale];

  const steps = [
    {
      number: "01",
      title: "Choose Your Method",
      description: "Select Type, Draw, or Upload PDF — whichever works best for you.",
      icon: (
        <svg
          className="h-7 w-7 sm:h-8 sm:w-8 text-[#245FD4]"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth="1.8"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10"
          />
        </svg>
      ),
    },
    {
      number: "02",
      title: "Create Your Signature",
      description: "Type your name in a handwritten font, draw on the canvas, or sign your uploaded PDF directly.",
      icon: (
        <svg
          className="h-7 w-7 sm:h-8 sm:w-8 text-[#245FD4]"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth="1.8"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M10.5 6h9.75M10.5 6a1.5 1.5 0 11-3 0m3 0a1.5 1.5 0 10-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m-9.75 0h9.75"
          />
        </svg>
      ),
    },
    {
      number: "03",
      title: "Download for Free",
      description: "Download your signature as a transparent PNG or signed PDF — no watermark, no sign-up needed.",
      icon: (
        <svg
          className="h-7 w-7 sm:h-8 sm:w-8 text-[#245FD4]"
          fill="none"
          viewBox="0 0 24 24"
          strokeWidth="1.8"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M9 12.75L11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 01-1.043 3.296 3.745 3.745 0 01-3.296 1.043A3.745 3.745 0 0112 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 01-3.296-1.043 3.745 3.745 0 01-1.043-3.296A3.745 3.745 0 013 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 011.043-3.296 3.746 3.746 0 013.296-1.043A3.746 3.746 0 0112 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 013.296 1.043 3.746 3.746 0 011.043 3.296A3.745 3.745 0 0121 12z"
          />
        </svg>
      ),
    },
  ];

  return (
    <section ref={containerRef} className="py-12 sm:py-16 lg:py-20 overflow-hidden">
      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8 xl:px-12 2xl:max-w-[1536px] 3xl:max-w-[1720px] text-center">
        <Reveal y={20} blur={6}>
          <h2
            className="font-heading text-3xl sm:text-4xl lg:text-[44px] font-semibold tracking-tight text-slate-900 leading-[1.16]"
            style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
          >
            How to Draw Signature Online{" "}
            <span className="text-cta-gradient bg-gradient-to-r from-[#245FD4] to-[#022977] bg-clip-text text-transparent">
              in 3 Steps
            </span>
          </h2>
        </Reveal>

        {/* 3 Steps Timeline with Scroll-Driven S-Curve & Halo Flow */}
        <div className="relative mt-14 sm:mt-20 w-full mx-auto">
          {/* Desktop Curvy connecting line (moves on scroll only) */}
          <div
            aria-hidden="true"
            className="hidden md:block absolute -top-5 inset-x-0 h-32 -z-0 pointer-events-none"
          >
            <svg
              viewBox="0 0 1000 120"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="w-full h-full"
              preserveAspectRatio="none"
            >
              {/* Single clean dashed wave (moves strictly with scroll, zero background overlap) */}
              <motion.path
                d="M 167 60 C 265 10, 400 110, 500 60 C 600 10, 735 110, 833 60"
                stroke="#245FD4"
                strokeWidth="2.4"
                strokeDasharray="8 8"
                strokeLinecap="round"
                style={{
                  strokeDashoffset: shouldReduceMotion ? 0 : strokeOffset,
                }}
              />
            </svg>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-8 relative z-10">
            {steps.map((step, idx) => (
              <div key={step.number} className="flex flex-col items-center text-center group">
                {/* Step Circle with scroll-driven halo glow */}
                <div className="relative">
                  {/* Halo aura reacting to scroll progress */}
                  <motion.div
                    aria-hidden="true"
                    className="absolute -inset-2.5 rounded-full bg-[#245FD4]/15 blur-sm pointer-events-none"
                    style={{
                      opacity: shouldReduceMotion ? 0.3 : haloOpacities[idx],
                      scale: shouldReduceMotion ? 1 : haloScales[idx],
                    }}
                  />

                  {/* Main circular badge */}
                  <div className="relative flex h-20 w-20 sm:h-22 sm:w-22 items-center justify-center rounded-full border-[2.5px] border-dashed border-[#245FD4] bg-surface text-slate-800 transition-transform duration-300 group-hover:scale-105">
                    {step.icon}
                  </div>
                </div>

                <h3
                  className="font-heading text-base sm:text-lg font-bold text-slate-900 mt-5"
                  style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
                >
                  {step.title}
                </h3>
                <p
                  className="mt-2 text-xs sm:text-sm text-slate-500 leading-relaxed max-w-[240px]"
                  style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
                >
                  {step.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
