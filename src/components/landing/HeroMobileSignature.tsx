"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

const PEOPLE = [
  { initials: "MN", name: "Muhammad Nadir", title: "Product Designer", email: "team@thenevon.com", from: "#245FD4", to: "#022977" },
  { initials: "AL", name: "Ada Lovelace", title: "Chief Technology Officer", email: "ada@analytical.io", from: "#1FA050", to: "#0B4F25" },
  { initials: "SR", name: "Sam Rivera", title: "Head of Marketing", email: "sam@brightlabs.co", from: "#C9A43A", to: "#6E571A" },
  { initials: "PN", name: "Priya Nair", title: "Founder & Designer", email: "priya@nair.studio", from: "#E4513F", to: "#8F1F13" },
];

/**
 * Mobile hero signature card. The first person matches the old static card exactly,
 * then it rotates through a few people so the preview feels alive without any heavy motion.
 */
export default function HeroMobileSignature() {
  const reduceMotion = useReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (reduceMotion) return;
    const root = rootRef.current;
    if (!root) return;

    let visible = true;
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
      },
      { threshold: 0.3 }
    );
    observer.observe(root);

    const timer = window.setInterval(() => {
      if (visible && !document.hidden) setIndex((i) => (i + 1) % PEOPLE.length);
    }, 3200);

    return () => {
      observer.disconnect();
      window.clearInterval(timer);
    };
  }, [reduceMotion]);

  const person = PEOPLE[index];

  return (
    <div
      ref={rootRef}
      className="flex items-center gap-4 rounded-xl border border-slate-200/80 bg-slate-50/60 p-4"
    >
      <div
        className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-base font-bold text-white transition-[background-image] duration-500"
        style={{ backgroundImage: `linear-gradient(135deg, ${person.from}, ${person.to})` }}
      >
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={person.initials}
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            transition={{ duration: 0.18 }}
          >
            {person.initials}
          </motion.span>
        </AnimatePresence>
      </div>
      <div className="min-w-0 flex-1">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={person.name}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.22 }}
          >
            <p className="text-base font-bold text-slate-900">{person.name}</p>
            <p className="text-sm text-slate-600">{person.title}</p>
            <p className="mt-1 break-all text-[13px] text-[#878787] sm:text-sm">{person.email}</p>
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
