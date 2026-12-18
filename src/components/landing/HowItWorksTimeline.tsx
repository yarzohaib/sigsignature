// "use client";

// import React, { useRef, useEffect } from "react";
// import { gsap } from "gsap";
// import { ScrollTrigger } from "gsap/ScrollTrigger";

// gsap.registerPlugin(ScrollTrigger);

// export interface StepItem {
//   step: string;
//   title: string;
//   description: string;
// }

// export interface HowItWorksTimelineProps {
//   steps: StepItem[];
//   children?: React.ReactNode;
// }

// /**
//  * HowItWorksTimeline (GSAP ScrollTrigger version)
//  * - Section is pinned while scroll progress is scrubbed.
//  * - Desktop: horizontal line fills (scaleX); the active step lifts and scales.
//  * - Mobile: steps activate as the user scrolls through the unpinned timeline.
//  * - Active step = round(progress * (steps - 1)).
//  * - Reduced motion: no pin, all steps active.
//  */
// export default function HowItWorksTimeline({ steps, children }: HowItWorksTimelineProps) {
//   const sectionRef = useRef<HTMLElement>(null);
//   const viewportRef = useRef<HTMLDivElement>(null);
//   const trackRef = useRef<HTMLDivElement>(null);
//   const hLineRef = useRef<HTMLDivElement>(null);
//   const circleRefs = useRef<(HTMLDivElement | null)[]>([]);
//   const stepRefs = useRef<(HTMLDivElement | null)[]>([]);

//   useEffect(() => {
//     const section = sectionRef.current;
//     const viewport = viewportRef.current;
//     const track = trackRef.current;
//     if (!section || !viewport || !track) return;

//     const setActive = (active: number) => {
//       circleRefs.current.forEach((el, i) => {
//         if (el) el.dataset.active = i === active ? "true" : "false";
//       });
//       stepRefs.current.forEach((el, i) => {
//         if (el) el.dataset.active = i <= active ? "true" : "false";
//       });
//     };

//     const ctx = gsap.context(() => {
//       const mm = gsap.matchMedia();

//       mm.add(
//         {
//           desktop: "(min-width: 1024px) and (prefers-reduced-motion: no-preference)",
//           mobile: "(max-width: 1023px) and (prefers-reduced-motion: no-preference)",
//           reduce: "(prefers-reduced-motion: reduce)",
//         },
//         (context) => {
//           const { desktop, mobile, reduce } = context.conditions as {
//             desktop: boolean;
//             mobile: boolean;
//             reduce: boolean;
//           };

//           if (reduce) {
//             gsap.set(hLineRef.current, { scale: 1 });
//             circleRefs.current.forEach((el) => {
//               if (el) el.dataset.active = "true";
//             });
//             stepRefs.current.forEach((el) => {
//               if (el) el.dataset.active = "true";
//             });
//             return;
//           }

//           const isDesktop = desktop && !mobile;

//           // initial state
//           gsap.set(hLineRef.current, { scaleX: 0 });
//           gsap.set(track, { x: 0 });
//           setActive(0);

//           let lastActive = 0;

//           const getDistance = () => {
//             const lastStep = stepRefs.current[steps.length - 1];
//             if (!lastStep) {
//               return Math.max(track.scrollWidth - viewport.clientWidth, 0);
//             }
//             const rightPadding = Math.max(32, Math.round(viewport.clientWidth * 0.08));
//             const stepContentWidth = Math.min(lastStep.offsetWidth, 420);
//             const targetX = lastStep.offsetLeft + stepContentWidth - (viewport.clientWidth - rightPadding);
//             return Math.max(targetX, track.scrollWidth - viewport.clientWidth, 0);
//           };

//           gsap
//             .timeline({
//               scrollTrigger: {
//                 trigger: section,
//                 start: isDesktop ? "top top" : "top 70%",
//                 end: () => {
//                   if (!isDesktop) return "bottom 65%";
//                   const distance = getDistance();
//                   return `+=${Math.max(Math.round(distance * 1.3), Math.round(window.innerHeight * 1.1))}`;
//                 },
//                 scrub: 1.2,
//                 pin: isDesktop,
//                 anticipatePin: isDesktop ? 1 : 0,
//                 invalidateOnRefresh: true,
//                 onUpdate: (self) => {
//                   const active = isDesktop
//                     ? Math.min(steps.length - 1, Math.round(self.progress * (steps.length - 1)))
//                     : stepRefs.current.reduce((current, element, index) => {
//                         if (element && element.getBoundingClientRect().top < window.innerHeight * 0.6) {
//                           return index;
//                         }
//                         return current;
//                       }, 0);
//                   if (active !== lastActive) {
//                     lastActive = active;
//                     setActive(active);
//                   }
//                 },
//               },
//             })
//             .to(isDesktop ? track : {}, isDesktop ? {
//               x: () => -getDistance(),
//               ease: "none",
//             } : { duration: 1 })
//             .to(
//               isDesktop ? hLineRef.current : {},
//               isDesktop ? { scaleX: 1, ease: "none" } : { duration: 1 },
//               0
//             );

//           return () => {
//             const stepElements = stepRefs.current.filter(
//               (element): element is HTMLDivElement => element !== null
//             );
//             if (stepElements.length > 0) {
//               gsap.set(stepElements, { clearProps: "all" });
//             }
//           };
//         }
//       );
//     }, section);

//     return () => ctx.revert();
//   }, [steps.length]);

//   return (
//     <section
//       id="how-it-works"
//       ref={sectionRef}
//       className="relative flex scroll-mt-24 flex-col overflow-x-clip bg-[#FCFCFC] py-12 sm:py-16 lg:py-20"
//     >
//       <div className="w-full px-4 sm:px-6 lg:px-8 xl:px-12">
//         {/* Section Header */}
//         {children}

//         {/* Steps */}
//         <div ref={viewportRef} className="relative mt-6 w-full overflow-x-clip overflow-y-visible sm:mt-10 md:mt-16 lg:overflow-hidden">
//           {/* Desktop horizontal line */}
//           <div
//             aria-hidden="true"
//             className="pointer-events-none absolute left-1/2 top-[44px] hidden h-[2px] w-screen -translate-x-1/2 bg-[#C1C1C1] lg:block"
//           >
//             <div
//               ref={hLineRef}
//               className="absolute inset-0 origin-left bg-[#245FD4]"
//               style={{ transform: "scaleX(0)" }}
//             />
//           </div>

//           <div
//             ref={trackRef}
//             className="grid grid-cols-1 gap-9 sm:grid-cols-2 sm:gap-8 lg:flex lg:w-max lg:flex-nowrap lg:gap-[clamp(120px,9vw,176px)] lg:py-4 lg:pl-[9vw] lg:pr-[9vw]"
//           >
//             {steps.map((item, index) => (
//               <div
//                 key={item.step}
//                 ref={(el) => {
//                   stepRefs.current[index] = el;
//                 }}
//                 data-active="false"
//                 className="relative flex w-full flex-col items-start gap-3 opacity-100 transition-[opacity,transform] duration-500 ease-out data-[active=true]:translate-x-0 data-[active=false]:translate-x-1 lg:w-[min(480px,38vw)] lg:shrink-0 lg:gap-0 lg:transition-none lg:transform-none"
//               >
//                 <div className="relative z-10 flex h-[48px] w-[48px] shrink-0 items-center justify-center lg:h-[56px] lg:w-[56px]">
//                   <div
//                     ref={(el) => {
//                       circleRefs.current[index] = el;
//                     }}
//                     data-active="false"
//                     className="flex h-[40px] w-[40px] items-center justify-center rounded-full border border-[#C1C1C1] bg-gradient-to-b from-[#245FD4] to-[#022977] text-white shadow-xs transition-[background,color,box-shadow,transform] duration-300 ease-out data-[active=true]:scale-105 data-[active=true]:border-transparent data-[active=true]:shadow-[0_0_0_5px_rgba(36,95,212,0.16),0_0_14px_rgba(36,95,212,0.22)] lg:h-[56px] lg:w-[56px] lg:data-[active=true]:scale-110 lg:data-[active=true]:shadow-[0_0_0_6px_rgba(36,95,212,0.2),0_0_18px_rgba(36,95,212,0.28)]"
//                   >
//                     <span className="font-heading text-[13px] font-bold text-white lg:text-[21px]">
//                       {item.step}
//                     </span>
//                   </div>
//                 </div>

//                 <div className="flex-1 pr-12 lg:pr-0 lg:flex-none lg:text-left">
//                   <h3 className="font-heading mt-0 text-base font-semibold text-slate-900 sm:text-lg lg:mt-8 lg:text-base xl:text-lg 2xl:text-lg 3xl:text-xl leading-snug">
//                     {item.title}
//                   </h3>
//                   <p className="font-body mt-2 max-w-[480px] text-[13px] leading-relaxed text-[#6B6B6B] sm:mt-2.5 sm:text-sm lg:text-sm xl:text-[15px]">
//                     {item.description}
//                   </p>
//                 </div>
//               </div>
//             ))}
//           </div>
//         </div>
//       </div>
//     </section>
//   );
// }




"use client";

import React, { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";

export interface StepItem {
  step: string;
  title: string;
  description: string;
}

export interface HowItWorksTimelineProps {
  steps: StepItem[];
  children?: React.ReactNode;
  /** Shown along the bottom of the pinned screen on desktop. */
  footer?: React.ReactNode;
}

const DESKTOP_QUERY = "(min-width: 1024px)";

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

/**
 * HowItWorksTimeline
 *
 * Desktop (1024px and up):
 * - Sticky pinned section while scrolling.
 * - The blue fill follows the numbered steps and reaches the edge before the panel releases.
 *
 * Mobile and tablet:
 * - Clean vertical timeline with connector lines between steps.
 */
export default function HowItWorksTimeline({
  steps,
  children,
  footer,
}: HowItWorksTimelineProps) {
  const outerRef = useRef<HTMLElement>(null);
  const pinnedRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const lineRef = useRef<HTMLDivElement>(null);
  const footerRef = useRef<HTMLDivElement>(null);
  const stepRefs = useRef<Array<HTMLLIElement | null>>([]);
  const circleRefs = useRef<Array<HTMLDivElement | null>>([]);

  const shouldReduceMotion = useReducedMotion();
  const [isDesktop, setIsDesktop] = useState(false);
  const [active, setActive] = useState(-1);
  const count = steps.length;

  // Responsive desktop detection
  useEffect(() => {
    const media = window.matchMedia(DESKTOP_QUERY);
    const update = () => setIsDesktop(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  // Cache desktop layout measurements so scroll frames only update transforms and step indicators.
  useEffect(() => {
    const outer = outerRef.current;
    const pinned = pinnedRef.current;
    const heading = headingRef.current;
    const viewport = viewportRef.current;
    const track = trackRef.current;
    const line = lineRef.current;
    const rail = line?.parentElement;
    const band = footerRef.current;
    if (!isDesktop || shouldReduceMotion || !outer || !pinned || !heading || !viewport || !track || !line || !rail) return;

    let metrics = {
      pinStart: 0,
      scrollRange: 1,
      fillEndDistance: 1,
      viewportWidth: 1,
      overflow: 0,
      circleOffsets: [] as number[],
    };
    let desktopActive: number | undefined;
    let extraScroll = 0;

    const measure = () => {
      const stickyTop = parseFloat(window.getComputedStyle(pinned).top);
      const pinStart = outer.getBoundingClientRect().top + window.scrollY - stickyTop;
      // Measure the scroll distance to the last step without the space for the rest of the rail.
      const scrollRange = Math.max(1, outer.offsetHeight - pinned.offsetHeight - extraScroll);
      const viewportWidth = Math.max(1, viewport.clientWidth);
      const overflow = Math.max(0, track.scrollWidth - viewportWidth);
      const circleOffsets = stepRefs.current.map((step, index) => {
        const circleWidth = circleRefs.current[index]?.offsetWidth ?? 0;
        return (step?.offsetLeft ?? 0) + circleWidth / 2;
      });
      const lastCircleOffset = circleOffsets[count - 1] ?? viewportWidth + overflow;
      const lastCircleX = Math.max(1, Math.min(viewportWidth, lastCircleOffset - overflow));
      const fillEndDistance = (scrollRange * viewportWidth) / lastCircleX;
      const nextExtraScroll = Math.ceil(fillEndDistance - scrollRange);
      if (nextExtraScroll !== extraScroll) {
        extraScroll = nextExtraScroll;
        outer.style.setProperty("--timeline-extra-scroll", `${extraScroll}px`);
      }

      metrics = { pinStart, scrollRange, fillEndDistance, viewportWidth, overflow, circleOffsets };

      // Layout offsets ignore the visual shift so repeated measurements stay stable.
      const bandStart = band ? band.offsetTop + parseFloat(getComputedStyle(band).paddingTop) : pinned.clientHeight;
      const railCenter = viewport.offsetTop + rail.offsetTop + rail.offsetHeight / 2;
      const shiftUp = Math.max(0, Math.min(railCenter - bandStart / 2, heading.offsetTop));
      pinned.style.setProperty("--timeline-rail-lift", `${-shiftUp}px`);
    };

    const applyFrame = () => {
      const { pinStart, scrollRange, fillEndDistance, viewportWidth, overflow, circleOffsets } = metrics;
      const distance = window.scrollY - pinStart;
      const pinnedToViewport = distance >= 0 && distance < fillEndDistance;
      if (pinned.hasAttribute("data-pinned") !== pinnedToViewport) {
        pinned.toggleAttribute("data-pinned", pinnedToViewport);
      }
      const scrollProgress = distance / scrollRange;
      const p = clamp01(scrollProgress);
      const trackOffset = p * overflow;
      // Keep the fill moving at the same rate after the track stops at the last step.
      const lineProgress = clamp01(distance / fillEndDistance);
      const lineTipX = lineProgress * viewportWidth;

      track.style.transform = `translate3d(${-trackOffset}px, 0, 0)`;
      line.style.transform = `scaleX(${lineProgress})`;

      let nextActive = -1;
      for (let i = 0; i < count; i++) {
        // Highlight the last circle at the crossing, while the fill continues to the edge.
        if (i === count - 1 && p < 1) break;
        const circleCenterX = (circleOffsets[i] ?? 0) - trackOffset;
        if (lineTipX >= circleCenterX - 2) {
          nextActive = i;
        }
      }

      if (nextActive !== desktopActive) {
        desktopActive = nextActive;
        for (let i = 0; i < count; i++) {
          const isAct = i <= nextActive;
          const isCur = i === nextActive;
          const circleEl = circleRefs.current[i];
          if (circleEl) {
            circleEl.dataset.active = isAct ? "true" : "false";
            circleEl.dataset.current = isCur ? "true" : "false";
          }
        }
      }
    };

    const onScroll = () => {
      applyFrame();
    };

    measure();
    applyFrame();

    const onResize = () => {
      measure();
      onScroll();
    };

    const observer = new ResizeObserver(onResize);
    observer.observe(outer);
    observer.observe(pinned);
    observer.observe(heading);
    observer.observe(viewport);
    observer.observe(track);
    if (band) observer.observe(band);

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      pinned.removeAttribute("data-pinned");
      pinned.style.removeProperty("--timeline-rail-lift");
      outer.style.removeProperty("--timeline-extra-scroll");
      track.style.removeProperty("transform");
      line.style.removeProperty("transform");
    };
  }, [isDesktop, shouldReduceMotion, count]);

  useEffect(() => {
    if (isDesktop || shouldReduceMotion) return;

    let rafId = 0;
    const updateActiveStep = () => {
      rafId = 0;
      const activationLine = window.innerHeight * 0.62;
      let nextActive = 0;

      stepRefs.current.forEach((element, index) => {
        if (element && element.getBoundingClientRect().top <= activationLine) {
          nextActive = index;
        }
      });

      setActive(nextActive);
    };

    const onScroll = () => {
      if (!rafId) rafId = requestAnimationFrame(updateActiveStep);
    };

    updateActiveStep();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [isDesktop, shouldReduceMotion, count]);

  const animateDesktop = isDesktop && !shouldReduceMotion;
  const activeStep = shouldReduceMotion ? count - 1 : active;
  const trackVars = { "--n": count } as React.CSSProperties;

  return (
    <section
      id="how-it-works"
      ref={outerRef}
      className={`scroll-mt-24 bg-[#FCFCFC] ${
        shouldReduceMotion
          ? "py-10 sm:py-12 lg:py-12"
          : "relative pt-10 sm:pt-12 lg:h-[calc(205dvh+var(--timeline-extra-scroll,0px))] lg:scroll-mt-[var(--timeline-top)] lg:pt-0 lg:[--timeline-top:calc(4.5rem_+_1px)] motion-reduce:lg:h-auto"
      }`}
    >
      <div
        ref={pinnedRef}
        className={
          shouldReduceMotion
            ? ""
            : "lg:sticky lg:data-[pinned]:fixed lg:data-[pinned]:inset-x-0 lg:top-[var(--timeline-top)] lg:flex lg:min-h-[calc(100dvh-var(--timeline-top))] lg:flex-col motion-reduce:lg:static motion-reduce:lg:min-h-0"
        }
      >
        <div ref={headingRef} className="mx-auto w-full max-w-[1280px] px-4 sm:px-6 lg:px-8 lg:pt-[clamp(1rem,3dvh,2rem)] xl:px-12 motion-safe:lg:mt-auto motion-safe:lg:translate-y-[var(--timeline-rail-lift,0px)]">
          {/* Section Header */}
          {children}
        </div>

        {/* Steps */}
        <div
          ref={viewportRef}
          className="relative mx-auto mt-10 w-full max-w-[1280px] px-4 sm:px-6 lg:mt-12 lg:max-w-none lg:overflow-hidden lg:px-0 lg:[--timeline-dot:32px] xl:mt-14 lg:[@media(max-height:650px)]:mt-6 motion-safe:lg:mb-auto motion-safe:lg:translate-y-[var(--timeline-rail-lift,0px)]"
        >
          {/* Desktop full-width rail fixed across the viewport: spans end-to-end of the screen centered through circles */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-0 right-0 top-[calc(1rem_+_var(--timeline-dot)/2_-_1px)] hidden h-[2px] w-full bg-[#D5DAE3]/70 lg:block"
          >
            <div
              ref={lineRef}
              data-timeline-line
              className="relative h-full w-full origin-left bg-[#245FD4]"
              style={{
                willChange: animateDesktop ? "transform" : undefined,
                transform: shouldReduceMotion ? "scaleX(1)" : "scaleX(0)",
              }}
            />
          </div>

          <div
            ref={trackRef}
            style={{
              ...trackVars,
              willChange: animateDesktop ? "transform" : undefined,
            }}
            className="relative lg:flex lg:w-max lg:[--gap:62px] lg:[--pad:max(24px,calc((100vw-1200px)/2))] lg:[--step-w:296px] lg:pt-4 lg:pl-[var(--pad)] lg:pr-[var(--pad)] motion-reduce:lg:pb-4"
          >
            <ol className="flex flex-col gap-9 lg:flex-row lg:gap-[var(--gap)]">
              {steps.map((item, index) => {
                const isActive = index <= activeStep;
                const isCurrent = index === activeStep;
                const isLast = index === count - 1;

                return (
                  <li
                    key={item.step}
                    ref={(element) => {
                      stepRefs.current[index] = element;
                    }}
                    data-index={index}
                    className="relative pl-[56px] lg:w-[var(--step-w)] lg:shrink-0 lg:pl-0"
                  >
                    {/* Mobile connector to the next step */}
                    {!isLast && (
                      <>
                        <div
                          aria-hidden="true"
                          className="absolute left-[19px] top-[40px] -bottom-9 w-[2px] rounded-full bg-[#D5DAE3] lg:hidden"
                        />
                        <div
                          aria-hidden="true"
                          className="absolute left-[19px] top-[40px] -bottom-9 w-[2px] origin-top rounded-full bg-[#245FD4] transition-transform duration-150 ease-out lg:hidden"
                          style={{
                            transform: `scaleY(${index < activeStep ? 1 : 0})`,
                          }}
                        />
                      </>
                    )}

                    {/* Number circle */}
                    <div
                      ref={(el) => {
                        circleRefs.current[index] = el;
                      }}
                      data-timeline-circle
                      data-active={animateDesktop ? undefined : isActive}
                      data-current={animateDesktop ? undefined : isCurrent}
                      className={`group/circle absolute left-0 top-0 z-10 flex h-10 w-10 items-center justify-center rounded-full transition-transform duration-200 ease-out data-[current=true]:scale-115 lg:static lg:size-[var(--timeline-dot)] ${
                        isActive
                          ? "bg-gradient-to-b from-[#245FD4] to-[#022977] text-white"
                          : "border-2 border-[#C9CFDA] bg-white text-[#64748B] lg:border-0 lg:bg-gradient-to-b lg:from-[#245FD4] lg:to-[#022977] lg:text-white"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute -inset-1.5 rounded-full bg-[#245FD4]/20 opacity-0 scale-90 transition-[opacity,transform] duration-200 ease-out group-data-[current=true]/circle:opacity-100 group-data-[current=true]/circle:scale-100"
                      />
                      <span className="relative font-heading text-[13px] font-bold lg:text-[11px]">
                        {item.step}
                      </span>
                    </div>

                    <div className="lg:mt-[18px]">
                      <h3 className="font-heading text-[15px] font-bold leading-snug tracking-[-0.01em] text-slate-900 lg:text-[13px]">
                        {item.title}
                      </h3>
                      <p className="font-body mt-2 max-w-[300px] text-[13px] leading-[1.7] text-[#6B7280] lg:mt-[7px] lg:max-w-[262px] lg:text-[12px]">
                        {item.description}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
        {footer && (
          <div ref={footerRef} className="mt-10 shrink-0 lg:mt-0 motion-safe:lg:pt-[clamp(1rem,3dvh,2rem)] motion-reduce:lg:pt-[clamp(1.5rem,4dvh,3.5rem)]">
            {footer}
          </div>
        )}
      </div>
    </section>
  );
}
