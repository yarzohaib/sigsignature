"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import Link from "next/link";
import { motion, useInView } from "motion/react";
import SectionBadge from "./SectionBadge";
import { EASE_OUT_CUBIC, MOTION_VIEWPORT } from "@/components/motion/motionConfig";
import styles from "./SignatureExperienceSection.module.css";

type Feature = {
  title: string;
  description: string;
  icon: ReactNode;
  /** Desktop grid placement around the center card */
  placement: string;
};

const iconProps = {
  className: "h-[18px] w-[18px]",
  fill: "none",
  viewBox: "0 0 24 24",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

const features: Feature[] = [
  {
    title: "Preview Before You Finish",
    description:
      "See your changes in real time and fine-tune every detail before using your new email signature.",
    placement: "lg:col-start-1 lg:row-start-1",
    icon: (
      <svg {...iconProps}>
        <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
        <circle cx="12" cy="12" r="3" fill="currentColor" />
      </svg>
    ),
  },
  {
    title: "Start with a great design",
    description:
      "Explore professionally designed templates and find a style that suits your brand.",
    placement: "lg:col-start-3 lg:row-start-1",
    icon: (
      <svg {...iconProps}>
        <path d="M15 4V2M15 10V8M11 6h2M17 6h2" />
        <path d="M18.5 12.5 9 22l-3-3 9.5-9.5a2.12 2.12 0 0 1 3 3z" />
        <path d="M4 4l1 2 2 1-2 1-1 2-1-2-2-1 2-1z" fill="currentColor" strokeWidth={1} />
      </svg>
    ),
  },
  {
    title: "Create it your way",
    description:
      "Build your signature from scratch and shape every detail to match your vision.",
    placement: "lg:col-start-1 lg:row-start-3",
    icon: (
      <svg {...iconProps}>
        <path d="M11 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5" />
        <path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4z" />
      </svg>
    ),
  },
  {
    title: "Make every detail yours",
    description:
      "Add your information, links and brand elements to create a signature that feels personal.",
    placement: "lg:col-start-3 lg:row-start-3",
    icon: (
      <svg {...iconProps}>
        <rect x="3" y="4" width="6" height="6" rx="1" fill="currentColor" />
        <rect x="3" y="14" width="6" height="6" rx="1" fill="currentColor" />
        <path d="M13 6h8M13 9h5M13 16h8M13 19h5" />
      </svg>
    ),
  },
];

function useMediaQuery(query: string) {
  return useSyncExternalStore(
    (onChange) => {
      const mql = window.matchMedia(query);
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

function FeatureCard({
  feature,
  index,
  revealed,
  isDesktop,
  shouldReduceMotion,
}: {
  feature: Feature;
  index: number;
  revealed: boolean;
  isDesktop: boolean;
  shouldReduceMotion: boolean;
}) {
  // Cards start tucked behind the centre card and drift out to their corner.
  // Desktop: offset diagonally toward the centre. Stacked layouts: a small rise.
  const hidden = isDesktop
    ? { opacity: 0, scale: 0.9, x: index % 2 === 0 ? 140 : -140, y: index < 2 ? 70 : -70 }
    : { opacity: 0, scale: 0.96, x: 0, y: 24 };
  const shown = { opacity: 1, scale: 1, x: 0, y: 0 };

  return (
    <motion.div
      initial={shouldReduceMotion ? false : hidden}
      animate={shouldReduceMotion || revealed ? shown : hidden}
      transition={shouldReduceMotion ? { duration: 0 } : { duration: 0.8, delay: revealed ? 0.08 * index : 0, ease: EASE_OUT_CUBIC }}
      style={{ pointerEvents: shouldReduceMotion || revealed ? "auto" : "none" }}
      aria-hidden={shouldReduceMotion || revealed ? undefined : true}
      className={`${styles.feature} h-full w-full ${feature.placement}`}
      data-revealed={revealed}
    >
      <div
        className={`${styles.card} flex h-full flex-col gap-2.5 rounded-[30px] border border-[#C1C1C1] bg-white px-8 py-6`}
        style={{ "--float-delay": `${-1.5 * index}s` } as CSSProperties}
      >
        <div className="flex items-center gap-4">
          <span
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white"
            style={{ background: "linear-gradient(180deg, #245FD4 0%, #022977 100%)" }}
          >
            {feature.icon}
          </span>
          <h3 className="font-body text-[18px] font-semibold leading-[24px] text-slate-900 lg:whitespace-nowrap">
            {feature.title}
          </h3>
        </div>
        <p className="font-body mt-1 text-[13px] leading-[18px] text-slate-900 lg:max-w-[272px]">
          {feature.description}
        </p>
      </div>
    </motion.div>
  );
}

export default function SignatureExperienceSection() {
  const shouldReduceMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const triggerRef = useRef<HTMLDivElement>(null);
  // Fires only when the middle of the section is within the top 60% of the screen,
  // i.e. the section is mostly in view. `once` latches so it never un-reveals.
  const inView = useInView(triggerRef, { margin: "0px 0px -40% 0px", once: true });
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const noHover = useMediaQuery("(hover: none)");
  const [pointerMoved, setPointerMoved] = useState(false);
  const [timedOut, setTimedOut] = useState(false);

  // Any cursor movement on the screen triggers the reveal.
  useEffect(() => {
    const onMove = () => setPointerMoved(true);
    window.addEventListener("pointermove", onMove, { once: true, passive: true });
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  // Fallback so trackpad users who scroll without moving the pointer aren't stuck.
  useEffect(() => {
    if (!inView) return;
    const t = window.setTimeout(() => setTimedOut(true), 2500);
    return () => window.clearTimeout(t);
  }, [inView]);

  // Touch devices have no cursor, so they reveal as soon as the section is seen.
  const revealed = inView && (pointerMoved || noHover || timedOut);

  return (
    <section className="relative overflow-hidden bg-[#FCFCFC] py-12 sm:py-16 lg:pb-20 lg:pt-28">
      <div ref={triggerRef} aria-hidden="true" className="pointer-events-none absolute left-0 top-1/2 h-px w-full" />
      <div className="relative mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 xl:px-12 2xl:max-w-[1536px] 3xl:max-w-[1720px]">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-[auto_minmax(0,540px)_auto] lg:grid-rows-[auto_auto_auto] lg:justify-center lg:gap-x-6 lg:gap-y-0 xl:gap-x-10">
          <div className="mb-3 flex justify-center sm:col-span-2 sm:mb-4 lg:col-span-1 lg:col-start-2 lg:row-start-1 lg:mb-0 lg:-mt-10 lg:self-start">
            <SectionBadge label="THE SIGNATURE EXPERIENCE" />
          </div>

          {/* Center call-to-action card */}
          <motion.div
            initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.96 }}
            animate={shouldReduceMotion ? { opacity: 1, scale: 1 } : undefined}
            whileInView={shouldReduceMotion ? undefined : { opacity: 1, scale: 1 }}
            viewport={MOTION_VIEWPORT}
            transition={{ duration: shouldReduceMotion ? 0 : 0.6, ease: EASE_OUT_CUBIC }}
            className="sm:col-span-2 lg:col-span-1 lg:col-start-2 lg:row-start-2 lg:my-[-24px] lg:self-center"
          >
            <div
              className="relative overflow-hidden rounded-[20px] px-6 py-6 text-center text-white sm:px-8 sm:py-7"
              style={{
                background: "linear-gradient(110deg, #022977 0%, #133F9E 50%, #245FD4 100%)",
                boxShadow: "inset 0 1px 0 0 rgba(255,255,255,0.15), 0 24px 48px -16px rgba(2,41,119,0.35)",
              }}
            >
              <h2 className="font-heading text-[22px] font-semibold leading-[30px] tracking-[-0.55px] [text-wrap:balance] sm:text-[26px] sm:leading-[34px]">
                Build it yourself, in minutes.
              </h2>
              <p className="font-body mx-auto mt-2 text-[15px] leading-[20px] text-white sm:text-base sm:leading-[22px]">
                Create a professional signature without writing code.
              </p>

              <div className="my-5 h-px w-full bg-white/70" />

              <div className="flex flex-col items-center gap-3 font-body sm:flex-row sm:justify-between">
                <Link
                  href="/templates"
                  className="inline-flex items-center gap-2 rounded-md text-[15px] font-semibold leading-[20px] text-white transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white [@media(hover:hover)]:hover:opacity-80"
                >
                  <span className="text-[13px] font-semibold leading-[18px] tracking-[1.25px] text-white">01</span>
                  Start from a template
                </Link>
                <Link
                  href="/design-studio"
                  className="inline-flex items-center gap-2 rounded-md text-[15px] font-semibold leading-[20px] text-white transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white [@media(hover:hover)]:hover:opacity-80"
                >
                  <span className="text-[13px] font-semibold leading-[18px] tracking-[1.25px] text-white">02</span>
                  Build from scratch
                </Link>
              </div>

              <Link
                href="/templates?template=minimal-clean"
                className="mt-5 inline-flex h-10 items-center justify-center rounded-full px-5 font-body text-[17px] font-semibold text-[#0B2568] shadow-[0_8px_24px_rgba(0,0,0,0.22)] transition-all duration-200 ease-out hover:scale-[1.02] hover:shadow-[0_12px_28px_rgba(0,0,0,0.3)] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-[#133F9E]"
                style={{ background: "linear-gradient(180deg, #FFFFFF 0%, #EFF6FF 100%)" }}
              >
                Try the Editor
              </Link>
            </div>
          </motion.div>

          {features.map((feature, i) => (
            <FeatureCard
              key={feature.title}
              feature={feature}
              index={i}
              revealed={revealed}
              isDesktop={isDesktop}
              shouldReduceMotion={shouldReduceMotion}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
