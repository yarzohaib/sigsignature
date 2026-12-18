"use client";

import { useEffect, useRef, type PointerEvent } from "react";
import styles from "./TestimonialsSection.module.css";

type Testimonial = {
  quote: string;
  name: string;
  role: string;
  initials: string;
  rating: number;
  highlighted?: boolean;
};

const testimonials: Testimonial[] = [
  {
    quote:
      "I built our whole team’s signatures in ten minutes. Every email now looks consistent and professional, and it works in Gmail and Outlook.",
    name: "Olivia Richardson",
    role: "Marketing Lead, New York",
    initials: "OR",
    rating: 5,
  },
  {
    quote:
      "The templates are clean and the customization is exactly what I needed. My logo, colors and social links all look sharp.",
    name: "Sophia Mitchell",
    role: "Freelance Designer, London",
    initials: "SM",
    rating: 4.5,
  },
  {
    quote:
      "I used to dread editing signatures in HTML. Now I pick a template, paste it in, and I’m done. It’s a huge time saver.",
    name: "Aisha Khan",
    role: "Founder, London",
    initials: "AK",
    rating: 5,
    highlighted: true,
  },
  {
    quote:
      "Clients keep mentioning how polished our emails look. The click-to-book button in my signature has already brought more meetings.",
    name: "Mia Lawrence",
    role: "Sales Manager, Toronto",
    initials: "ML",
    rating: 4,
  },
  {
    quote:
      "Free to start and simple to use. We upgraded to Pro for the team features and it paid for itself in the first week.",
    name: "Emily Sanders",
    role: "Operations, Sydney",
    initials: "ES",
    rating: 4.5,
  },
  {
    quote:
      "Rolling out one signature to 80 people used to take days. With Sig Signature it took one afternoon.",
    name: "Priya Deshmukh",
    role: "HR Manager, Mumbai",
    initials: "PD",
    rating: 5,
    highlighted: true,
  },
  {
    quote:
      "The live preview makes it easy. I can see exactly how my signature will look before I copy it into my email app.",
    name: "Hannah Berg",
    role: "Consultant, Berlin",
    initials: "HB",
    rating: 4,
  },
  {
    quote:
      "Our signatures finally match our brand. The setup was quick and the result looks like a designer made it.",
    name: "Zara Ahmed",
    role: "Agency Owner, Lahore",
    initials: "ZA",
    rating: 4.5,
  },
];

// Grey stars underneath, gold stars clipped on top to the rating width (allows halves).
function Stars({ rating, dark }: { rating: number; dark?: boolean }) {
  return (
    <div role="img" aria-label={`${rating} out of 5 stars`} className="relative w-max text-sm tracking-[3px]">
      <span className={dark ? "text-white/30" : "text-slate-300"}>★★★★★</span>
      <span
        className="absolute inset-y-0 left-0 overflow-hidden whitespace-nowrap text-[#F5B82E]"
        style={{ width: `${(rating / 5) * 100}%` }}
      >
        ★★★★★
      </span>
    </div>
  );
}

function TestimonialCard({ item }: { item: Testimonial }) {
  const dark = item.highlighted;
  return (
    <figure
      className={`${styles.card} flex h-full w-[min(240px,80vw)] flex-col rounded-2xl border p-4 sm:w-[352px] sm:p-6 ${
        dark ? "border-transparent text-white" : "border-[#E3E8F5] bg-white text-[#0F1B4C]"
      }`}
      style={dark ? { background: "linear-gradient(135deg, #0B1A55 0%, #245FD4 100%)" } : undefined}
    >
      <Stars rating={item.rating} dark={dark} />
      <blockquote className="font-body mt-2.5 text-[13px] font-medium leading-relaxed sm:mt-4 sm:text-[15px]">
        “{item.quote}”
      </blockquote>
      <figcaption className="mt-auto flex items-center gap-2 pt-3 sm:gap-3 sm:pt-5">
        <span
          aria-hidden="true"
          className={`flex size-8 shrink-0 items-center justify-center rounded-full font-heading text-xs font-bold sm:size-11 sm:text-[13px] ${
            dark ? "bg-white text-[#245FD4]" : "text-white"
          }`}
          style={dark ? undefined : { background: "linear-gradient(135deg, #245FD4 0%, #022977 100%)" }}
        >
          {item.initials}
        </span>
        <span>
          <span className="font-heading block text-[13px] font-semibold leading-tight sm:text-[15px]">{item.name}</span>
          <span className={`font-body block text-xs sm:text-[13px] ${dark ? "text-blue-100/80" : "text-slate-500"}`}>
            {item.role}
          </span>
        </span>
      </figcaption>
    </figure>
  );
}

export default function TestimonialsSection() {
  const trackRef = useRef<HTMLDivElement>(null);
  const drag = useRef<{ pointerId: number; x: number; scrollLeft: number } | null>(null);
  const activePointer = useRef<number | null>(null);
  const resumeTimer = useRef<number | undefined>(undefined);

  useEffect(() => () => window.clearTimeout(resumeTimer.current), []);

  function scheduleResume(viewport: HTMLDivElement) {
    window.clearTimeout(resumeTimer.current);
    if (!viewport.hasAttribute("data-manual") || activePointer.current !== null) return;

    resumeTimer.current = window.setTimeout(() => {
      const track = trackRef.current;
      const copyWidth = track?.firstElementChild?.getBoundingClientRect().width;
      if (!track || !copyWidth || viewport.matches(":focus-visible")) return;

      // The copies are identical. Resume the animation at the equivalent offset.
      const progress = (viewport.scrollLeft % copyWidth) / copyWidth;
      viewport.scrollLeft = 0;
      viewport.removeAttribute("data-manual");
      const animation = track.getAnimations()[0];
      const duration = animation?.effect?.getComputedTiming().duration;
      if (animation && typeof duration === "number") animation.currentTime = progress * duration;
    }, 1500);
  }

  function enableManualScroll(viewport: HTMLDivElement) {
    const track = trackRef.current;
    const copyWidth = track?.firstElementChild?.getBoundingClientRect().width;
    if (!track || !copyWidth || viewport.hasAttribute("data-manual")) return;

    const transform = getComputedStyle(track).transform;
    if (transform === "none") return;

    // Start from the same visible cards in the next copy so both directions have room.
    const translation = new DOMMatrixReadOnly(transform).m41;
    viewport.setAttribute("data-manual", "");
    viewport.scrollLeft = copyWidth - translation;
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (!event.isPrimary || event.button !== 0) return;
    const viewport = event.currentTarget;
    activePointer.current = event.pointerId;
    window.clearTimeout(resumeTimer.current);
    enableManualScroll(viewport);
    if (event.pointerType !== "mouse") return;

    event.preventDefault();
    drag.current = { pointerId: event.pointerId, x: event.clientX, scrollLeft: viewport.scrollLeft };
    viewport.setPointerCapture(event.pointerId);
  }

  function handlePointerEnd(event: PointerEvent<HTMLDivElement>) {
    if (activePointer.current !== event.pointerId) return;
    activePointer.current = null;
    drag.current = null;
    scheduleResume(event.currentTarget);
  }

  function handlePointerMove(event: PointerEvent<HTMLDivElement>) {
    const start = drag.current;
    if (!start || start.pointerId !== event.pointerId) return;
    event.currentTarget.scrollLeft = start.scrollLeft + start.x - event.clientX;
  }

  return (
    <section className="bg-[#FCFCFC] py-12 sm:py-16">
      <div className="mx-auto max-w-[1440px] px-4 text-center sm:px-6 lg:px-8">
        <h2 className="font-heading text-[clamp(1.75rem,1.1rem+2vw,2.5rem)] font-semibold leading-tight tracking-tight text-[#0F1B4C] [text-wrap:balance] lg:text-[43px] xl:text-[49px]">
          What people say about <span className="text-[#245FD4]">Sig Signature</span>
        </h2>
        <p className="font-body mx-auto mt-3 max-w-2xl text-[15px] leading-relaxed text-slate-500 sm:text-base">
          Don’t just take our word for it. See how teams and freelancers turned their email signature into a
          professional first impression.
        </p>
      </div>

      <div
        className={`${styles.viewport} mt-7 py-1 sm:mt-10`}
        tabIndex={0}
        role="region"
        aria-label="Customer testimonials"
        onFocus={(event) => enableManualScroll(event.currentTarget)}
        onBlur={(event) => scheduleResume(event.currentTarget)}
        onScroll={(event) => scheduleResume(event.currentTarget)}
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            enableManualScroll(event.currentTarget);
          }
        }}
        onWheel={(event) => {
          if (event.deltaX || (event.shiftKey && event.deltaY)) {
            enableManualScroll(event.currentTarget);
            scheduleResume(event.currentTarget);
          }
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onLostPointerCapture={handlePointerEnd}
      >
        <div ref={trackRef} className={styles.track}>
          {[0, 1, 2, 3].map((copy) => (
            <ul key={copy} aria-hidden={copy > 0 || undefined} className={`flex ${copy > 0 ? styles.copy : ""}`}>
              {testimonials.map((item) => (
                <li key={item.name} className={`${styles.item} me-3 sm:me-5`}>
                  <TestimonialCard item={item} />
                </li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </section>
  );
}
