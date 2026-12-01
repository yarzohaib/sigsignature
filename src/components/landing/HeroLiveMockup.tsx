"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion } from "motion/react";

/**
 * Live builder mockup for the desktop hero.
 *
 * The first render is identical to the old static Preview.svg (persona 0, blue).
 * After a short pause it plays a looping story: type new details, pick a brand
 * color, press Export HTML, then Send. Everything is laid out in `em` units on a
 * stage whose font size follows its width, so it scales like an image would.
 * Design reference size: 895 x 683 (1 design px = 0.1em).
 */

type Field = "name" | "title" | "email";

type Persona = {
  name: string;
  title: string;
  email: string;
  phone: string;
  color: number;
};

const PERSONAS: Persona[] = [
  { name: "The Nevon", title: "Leadership Platform • Ceo", email: "thenevon@gmail.com", phone: "+655 863 1279", color: 0 },
  { name: "Ada Lovelace", title: "Chief Technology Officer", email: "ada@analytical.io", phone: "+44 20 7946 0958", color: 1 },
  { name: "Sam Rivera", title: "Head of Marketing", email: "sam@brightlabs.co", phone: "+1 415 555 0132", color: 3 },
  { name: "Priya Nair", title: "Founder & Designer", email: "priya@nair.studio", phone: "+91 98765 43210", color: 4 },
];

const SWATCHES = ["#2563D9", "#0E8A3C", "#34363B", "#BC9A33", "#DF4030"];
const SWATCH_X = [52, 102, 150, 196, 242];
const AVATAR = ["#2468E0", "#1FA050", "#4A4D55", "#C9A43A", "#E4513F"];
const TILE = ["#0B0B0D", "#0B4F25", "#17181B", "#6E571A", "#8F1F13"];
const FIELD_Y: Record<Field, number> = { name: 310, title: 382, email: 454 };
const FIELD_TOP: Record<Field, number> = { name: 287, title: 359, email: 431 };

const CANCEL = Symbol("cancel");

const em = (px: number) => `${px / 10}em`;

function Abs({
  x,
  y,
  w,
  h,
  className = "",
  style,
  children,
}: {
  x: number;
  y: number;
  w?: number;
  h?: number;
  className?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}) {
  return (
    <div
      className={`absolute ${className}`}
      style={{
        left: em(x),
        top: em(y),
        width: w === undefined ? undefined : em(w),
        height: h === undefined ? undefined : em(h),
        ...style,
      }}
    >
      {children}
    </div>
  );
}

function T({
  size,
  className = "",
  style,
  children,
}: {
  size: number;
  className?: string;
  style?: React.CSSProperties;
  children?: React.ReactNode;
}) {
  return (
    <span className={`block whitespace-nowrap leading-[1.2] ${className}`} style={{ fontSize: em(size), ...style }}>
      {children}
    </span>
  );
}

function Chevron({ color = "currentColor" }: { color?: string }) {
  return (
    <svg viewBox="0 0 24 24" width="100%" height="100%" fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 5l7 7-7 7" />
    </svg>
  );
}

export default function HeroLiveMockup() {
  const reduceMotion = useReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const visibleRef = useRef(true);
  const [stageFontSize, setStageFontSize] = useState<number | null>(null);

  const [values, setValues] = useState({
    name: PERSONAS[0].name,
    title: PERSONAS[0].title,
    email: PERSONAS[0].email,
    phone: PERSONAS[0].phone,
  });
  const [color, setColor] = useState(0);
  const [activeField, setActiveField] = useState<Field | null>(null);
  const [cursor, setCursor] = useState({ x: 600, y: 520, show: false, press: false });
  const [exported, setExported] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const updateStageScale = () => {
      // The 895px design width maps to 89.5em at the stage font size.
      setStageFontSize(root.getBoundingClientRect().width / 89.5);
    };

    updateStageScale();
    const resizeObserver = new ResizeObserver(updateStageScale);
    resizeObserver.observe(root);
    return () => resizeObserver.disconnect();
  }, []);

  useEffect(() => {
    if (reduceMotion) return;
    const root = rootRef.current;
    if (!root) return;

    let cancelled = false;
    const isActive = () => visibleRef.current && !document.hidden;

    const observer = new IntersectionObserver(
      ([entry]) => {
        visibleRef.current = entry.isIntersecting;
      },
      { threshold: 0.2 }
    );
    observer.observe(root);

    /** Waits `ms` of active time. The clock stops while the hero is off screen or the tab is hidden. */
    const tick = async (ms: number) => {
      let left = ms;
      while (left > 0) {
        if (cancelled) throw CANCEL;
        await new Promise((resolve) => setTimeout(resolve, 40));
        if (isActive()) left -= 40;
      }
      if (cancelled) throw CANCEL;
    };

    const move = (x: number, y: number) => setCursor((c) => ({ ...c, x, y, show: true }));
    const press = async () => {
      setCursor((c) => ({ ...c, press: true }));
      await tick(140);
      setCursor((c) => ({ ...c, press: false }));
    };

    const play = async (p: Persona) => {
      for (const field of ["name", "title", "email"] as Field[]) {
        move(150, FIELD_Y[field]);
        await tick(700);
        setActiveField(field);
        setValues((s) => ({ ...s, [field]: "" }));
        await tick(180);
        const text = p[field];
        for (let k = 1; k <= text.length; k++) {
          setValues((s) => ({ ...s, [field]: text.slice(0, k) }));
          await tick(32);
        }
        await tick(220);
      }
      setActiveField(null);
      setValues((s) => ({ ...s, phone: p.phone }));

      move(SWATCH_X[p.color], 557);
      await tick(750);
      await press();
      setColor(p.color);
      await tick(1000);

      move(178, 630);
      await tick(750);
      await press();
      setExported(true);
      await tick(1500);

      move(795, 426);
      await tick(750);
      await press();
      setSent(true);
      await tick(1600);

      setExported(false);
      setSent(false);
      setCursor((c) => ({ ...c, show: false }));
    };

    (async () => {
      try {
        await tick(2600);
        let i = 0;
        for (;;) {
          i = (i + 1) % PERSONAS.length;
          await play(PERSONAS[i]);
          await tick(2400);
        }
      } catch (err) {
        if (err !== CANCEL) throw err;
      }
    })();

    return () => {
      cancelled = true;
      observer.disconnect();
    };
  }, [reduceMotion]);

  const fieldBox = (field: Field, label: string, value: string) => {
    const active = activeField === field;
    return (
      <Abs
        key={field}
        x={29}
        y={FIELD_TOP[field]}
        w={246}
        h={46}
        className="rounded-[1.2em] bg-white"
        style={{
          border: `${em(1.6)} solid ${active ? "#245FD4" : "#D3D3D3"}`,
          boxShadow: active ? "0 0 0 0.3em rgba(36,95,212,0.15)" : "none",
          transition: "border-color 150ms, box-shadow 150ms",
        }}
      >
        <div className="flex h-full items-center overflow-hidden" style={{ paddingLeft: em(13) }} aria-label={label}>
          <T size={16} className="text-[#1B1B1B]">
            {value}
          </T>
          {active && <span className="hero-caret" style={{ height: em(19), marginLeft: em(1) }} />}
        </div>
      </Abs>
    );
  };

  return (
    <div
      ref={rootRef}
      role="img"
      aria-label="Live signature builder preview: edit your details, pick a brand color and export clean HTML"
      className="relative w-full min-w-0 max-w-full overflow-hidden rounded-[2.2rem] bg-white font-body text-[#1B1B1B] drop-shadow-md [container-type:inline-size]"
      style={{ aspectRatio: "895 / 683" }}
    >
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{ fontSize: stageFontSize === null ? "1.1173cqw" : `${stageFontSize}px` }}
      >
        {/* Right side background */}
        <Abs x={0} y={80} w={895} h={603} className="bg-[#F8F7F3]" />
        {/* Left panel */}
        <Abs x={0} y={80} w={373} h={603} className="rounded-br-[3.6em] rounded-tr-[3.6em] bg-white" />

        {/* Window chrome */}
        {[
          [33, "#DCC9BF"],
          [59, "#E8DABD"],
          [84, "#B7D8B6"],
        ].map(([x, c]) => (
          <Abs key={String(x)} x={Number(x) - 7} y={33} w={14} h={14} className="rounded-full" style={{ background: String(c) }} />
        ))}
        <Abs x={374} y={26} w={240} h={33} className="flex items-center gap-[1em] rounded-full bg-[#F4F3EF]" style={{ paddingLeft: em(24) }}>
          <svg viewBox="0 0 24 24" width={em(16)} height={em(16)} fill="none" stroke="#222" strokeWidth="1.8" aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" />
          </svg>
          <T size={15} className="text-[#222]">
            www.sigsignature.com
          </T>
        </Abs>

        {/* Template */}
        <Abs x={27} y={108}>
          <T size={15} className="uppercase tracking-wide text-[#2A2A2A]">
            Template
          </T>
        </Abs>
        {[26, 130, 235].map((x) => (
          <Abs key={x} x={x} y={140} w={86} h={72} className="rounded-[1.4em] bg-[#F1F0EC]">
            <div className="absolute" style={{ left: em(14), top: em(16), width: em(28), height: em(4), background: "#8C8C8C", borderRadius: em(2) }} />
            {[28, 40, 52].map((top) => (
              <div key={top} className="absolute" style={{ left: em(14), top: em(top), width: em(58), height: em(1.8), background: "#B3B3B3" }} />
            ))}
          </Abs>
        ))}

        {/* Profile */}
        <Abs x={26} y={243}>
          <T size={15} className="font-medium uppercase tracking-wide text-[#111]">
            Profile
          </T>
        </Abs>
        {fieldBox("name", "Name", values.name)}
        {fieldBox("title", "Job title", values.title)}
        {fieldBox("email", "Email", values.email)}

        {/* Brand color */}
        <Abs x={29} y={502}>
          <T size={15} className="uppercase tracking-wide text-[#2A2A2A]">
            Brand color
          </T>
        </Abs>
        {SWATCHES.map((c, i) => (
          <Abs key={c} x={SWATCH_X[i] - 20} y={537} w={40} h={40} className="rounded-full" style={{ background: c }} />
        ))}
        <Abs
          x={SWATCH_X[color] - 23}
          y={534}
          w={46}
          h={46}
          className="rounded-full"
          style={{ border: `${em(2)} solid #111`, transition: "left 350ms cubic-bezier(0.4,0,0.2,1)" }}
        />

        {/* Export button */}
        <Abs
          x={29}
          y={606}
          w={298}
          h={49}
          className="flex items-center justify-center gap-[0.8em] rounded-full text-white"
          style={{
            background: exported ? "#0E7C43" : "#000",
            transform: cursor.press && cursor.y === 630 ? "scale(0.97)" : "scale(1)",
            transition: "background-color 250ms, transform 120ms",
          }}
        >
          <T size={15.5} className="text-white">
            {exported ? "✓ Copied" : "</> Export HTML"}
          </T>
          <span style={{ width: em(16), height: em(16) }}>
            <Chevron color="#fff" />
          </span>
        </Abs>

        {/* Live preview */}
        <Abs x={391} y={108}>
          <T size={20} className="font-semibold text-[#111]">
            Live Preview
          </T>
        </Abs>
        <Abs x={391} y={152} w={468} h={241} className="rounded-[2.8em] bg-white" style={{ border: `${em(1)} solid #E8E8E8` }} />
        <Abs
          x={415}
          y={183}
          w={80}
          h={80}
          className="rounded-full"
          style={{
            backgroundColor: AVATAR[color],
            backgroundImage: "linear-gradient(180deg, rgba(255,255,255,0.28) 0%, rgba(0,0,0,0.55) 100%)",
            transition: "background-color 500ms",
          }}
        />
        <Abs x={514} y={181}>
          <T size={22} className="font-bold text-[#0B0B0D]" style={{ minHeight: em(26) }}>
            {values.name || " "}
          </T>
        </Abs>
        <Abs x={514} y={215}>
          <T size={17} className="text-[#1B1B1B]" style={{ minHeight: em(20) }}>
            {values.title || " "}
          </T>
        </Abs>
        <Abs x={514} y={251} w={324} h={1.2} className="bg-[#D5D5D5]" />
        <Abs x={514} y={268} className="flex items-center" style={{ gap: em(10) }}>
          <T size={16} className="text-[#1B1B1B]" style={{ minHeight: em(19) }}>
            {values.email || " "}
          </T>
          <span className="block bg-[#D5D5D5]" style={{ width: em(1.2), height: em(18) }} />
          <T size={16} className="text-[#1B1B1B]">
            {values.phone}
          </T>
        </Abs>
        {[514, 556, 598].map((x, i) => (
          <Abs
            key={x}
            x={x}
            y={338}
            w={32}
            h={32}
            className="flex items-center justify-center rounded-[0.9em]"
            style={{ backgroundColor: TILE[color], transition: "background-color 500ms" }}
          >
            <svg viewBox="0 0 24 24" width={em(16)} height={em(16)} fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              {i === 0 && (
                <>
                  <circle cx="12" cy="12" r="9" />
                  <path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" />
                </>
              )}
              {i === 1 && (
                <>
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <path d="m3 7 9 6 9-6" />
                </>
              )}
              {i === 2 && <path d="M6.6 3h3l1.6 4-2 1.3a11 11 0 0 0 5.5 5.5L16 11.8l4 1.6v3A2.4 2.4 0 0 1 17.6 19 14.6 14.6 0 0 1 5 6.4 2.4 2.4 0 0 1 6.6 3z" />}
            </svg>
          </Abs>
        ))}

        <Abs x={400} y={417} w={270}>
          <T size={17} className="text-[#B1B1B1]" style={{ lineHeight: 1.2, whiteSpace: "normal" }}>
            Renders perfectly in Gmail, Outlook, Superhuman
          </T>
        </Abs>
        <Abs
          x={756}
          y={412}
          w={77}
          h={29}
          className="flex items-center justify-center gap-[0.4em] rounded-[0.8em]"
          style={{
            background: sent ? "#D9F2E3" : "#DEE1EA",
            color: sent ? "#0E7C43" : "#2457CF",
            transform: cursor.press && cursor.y === 426 ? "scale(0.94)" : "scale(1)",
            transition: "background-color 250ms, color 250ms, transform 120ms",
          }}
        >
          <T size={15} className="font-bold" style={{ color: "inherit" }}>
            {sent ? "Sent ✓" : "Send"}
          </T>
          {!sent && (
            <span style={{ width: em(13), height: em(13) }}>
              <Chevron />
            </span>
          )}
        </Abs>

        {/* Cursor */}
        {!reduceMotion && (
          <motion.div
            className="pointer-events-none absolute z-30"
            style={{ width: em(24), height: em(24) }}
            initial={false}
            animate={{
              left: em(cursor.x),
              top: em(cursor.y),
              opacity: cursor.show ? 1 : 0,
              scale: cursor.press ? 0.82 : 1,
            }}
            transition={{
              left: { duration: 0.65, ease: [0.4, 0, 0.2, 1] },
              top: { duration: 0.65, ease: [0.4, 0, 0.2, 1] },
              opacity: { duration: 0.25 },
              scale: { duration: 0.12 },
            }}
          >
            <svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true" style={{ filter: "drop-shadow(0 2px 3px rgba(0,0,0,0.3))" }}>
              <path d="M4 2l15 9-6.5 1.8L9.5 19.5 4 2z" fill="#111" stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" />
            </svg>
          </motion.div>
        )}
      </div>
    </div>
  );
}
