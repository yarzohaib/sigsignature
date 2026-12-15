"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import Image from "next/image";
import { Lato } from "next/font/google";
import s from "./HeroTemplateCarousel.module.css";

/**
 * Desktop hero: a 3D carousel of four signature templates. The front card
 * faces the viewer, the side cards angle away, and every few seconds the
 * whole set turns one place to the left. It only turns while it is on screen
 * and the tab is visible, and stays still for people who prefer reduced motion.
 */

const lato = Lato({ subsets: ["latin"], weight: ["400", "700"], display: "swap" });

type Pos = "c" | "r" | "h" | "l";

/** Where each position moves on one turn (everything shifts one place left). */
const NEXT: Record<Pos, Pos> = { c: "l", r: "c", h: "r", l: "h" };
const START: Pos[] = ["c", "r", "h", "l"];
const NAMES = ["Orbit", "Centered", "Split", "Banner"];
const FIRST_TURN_MS = 1800;
const TURN_MS = 2800;

const ASSETS = "/landing/hero-carousel";

/* ---------- icons ---------- */

const socialIcons = {
  Facebook: (
    <svg className={s.ico} viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M12 2a10 10 0 0 0-1.6 19.9v-7H7.9V12h2.5V9.8c0-2.5 1.5-3.9 3.8-3.9 1.1 0 2.2.2 2.2.2v2.5h-1.3c-1.2 0-1.6.8-1.6 1.6V12h2.8l-.4 2.9h-2.4v7A10 10 0 0 0 12 2z" />
    </svg>
  ),
  Instagram: (
    <svg className={s.ico} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.4" cy="6.6" r="0.6" fill="currentColor" />
    </svg>
  ),
  X: (
    <svg className={s.ico} viewBox="0 0 24 24" aria-hidden="true">
      <path fill="currentColor" d="M3 3h5l13 18h-5z" />
      <path d="M20.4 3l-7 8M10.6 13L3.6 21" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  ),
  LinkedIn: (
    <svg className={s.ico} viewBox="0 0 24 24" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="2.5" fill="currentColor" />
      <g fill="var(--ib, #fff)">
        <rect x="6.6" y="10" width="2.4" height="7.6" />
        <circle cx="7.8" cy="7.2" r="1.4" />
        <path d="M11 10h2.3v1.1c.4-.7 1.3-1.3 2.6-1.3 2.3 0 2.8 1.5 2.8 3.4v4.4h-2.4v-3.9c0-.9-.1-2-1.3-2s-1.6.9-1.6 2v3.9H11z" />
      </g>
    </svg>
  ),
  Upwork: <span className={s.upwork} aria-hidden="true">up</span>,
};

type SocialLink = { platform: keyof typeof socialIcons; href: string };

const crushSvgLinks: SocialLink[] = [
  { platform: "Facebook", href: "https://www.facebook.com/profile.php?id=61593405728605" },
  { platform: "Instagram", href: "https://www.instagram.com/crushsvg_net/" },
  { platform: "LinkedIn", href: "https://www.linkedin.com/company/crushsvg/" },
];

const nevonLinks: SocialLink[] = [
  { platform: "Facebook", href: "https://www.facebook.com/profile.php?id=61591527347235" },
  { platform: "Instagram", href: "https://www.instagram.com/the_nevon/" },
  { platform: "X", href: "https://x.com/TheNevon" },
  { platform: "LinkedIn", href: "https://www.linkedin.com/company/the-nevon" },
  { platform: "Upwork", href: "https://www.upwork.com/agencies/1969012700406278397" },
];

function SocialLinks({ brand, links }: { brand: string; links: SocialLink[] }) {
  return links.map(({ platform, href }) => (
    <a
      key={platform}
      className={s.socialLink}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${brand} on ${platform}`}
    >
      {socialIcons[platform]}
    </a>
  ));
}

const stroke = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

const MailIcon = () => (
  <svg viewBox="0 0 24 24" {...stroke} aria-hidden="true">
    <rect x="3" y="5" width="18" height="14" rx="3" />
    <path d="m4 7 8 6 8-6" />
  </svg>
);
const WebIcon = () => (
  <svg viewBox="0 0 24 24" {...stroke} aria-hidden="true">
    <circle cx="12" cy="12" r="9" />
    <path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18" />
  </svg>
);
const PhoneIcon = () => (
  <svg viewBox="0 0 24 24" {...stroke} aria-hidden="true">
    <path d="M6.6 3h3l1.6 4-2 1.3a11 11 0 0 0 5.5 5.5L16 11.8l4 1.6v3A2.4 2.4 0 0 1 17.6 19 14.6 14.6 0 0 1 5 6.4 2.4 2.4 0 0 1 6.6 3z" />
  </svg>
);

/* ---------- the four signatures ---------- */

function OrbitSignature() {
  return (
    <div className={s.sg}>
      <span className={s.oEdge} />
      <span className={s.oArc} />
      <span className={s.oLogo}>
        <Image src={`${ASSETS}/crushsvg.svg`} alt="" width={64} height={63} />
      </span>
      <span className={s.oSoc}>
        <SocialLinks brand="CrushSVG" links={crushSvgLinks} />
      </span>
      <span className={s.oTxt}>
        <b>Gisele Baience</b>
        <span className={s.oRole}>Sales Director · CrushSVG</span>
      </span>
      <span className={s.oList}>
        <span className={s.oPill}>
          <MailIcon />
          <WebIcon />
          <PhoneIcon />
        </span>
        <span className={s.oRows}>
          <span>gisele@crushsvg.net</span>
          <span>www.crushsvg.net</span>
          <span>+1 (555) 789-6543</span>
        </span>
      </span>
    </div>
  );
}

function CenteredSignature() {
  return (
    <div className={`${s.sg} ${s.center}`}>
      <span className={s.cBrand}>
        <span className={s.cTile}>
          <Image src={`${ASSETS}/invoicexd.svg`} alt="" width={15} height={10} />
        </span>
        <span className={s.cBrandName}>InvoiceXD</span>
      </span>
      <span className={s.cPhoto}>
        <Image src={`${ASSETS}/michael.jpg`} alt="" width={72} height={72} />
      </span>
      <b>Michael Johnson</b>
      <span className={s.cRole}>Chief Executive Officer</span>
      <span className={s.cPanel}>
        <span>
          <i>Website</i>
          <em>www.invoicexd.com</em>
          <i>Phone number</i>
          <em>+1 (555) 789-6543</em>
        </span>
        <span>
          <i>Mail</i>
          <em>michael@invoicexd.com</em>
          <i>Location</i>
          <em>San Francisco, Street 2, House #43</em>
        </span>
      </span>
    </div>
  );
}

function SplitSignature() {
  return (
    <div className={s.sg}>
      <span className={s.sLeft}>
        <Image src="/logo-white.svg" alt="" width={65} height={33} />
        <span className={s.sCo}>SIG SIGNATURE</span>
      </span>
      <span className={s.sRight}>
        <b>Daniel Okafor</b>
        <span className={s.sRole}>Brand Strategist</span>
        <span className={s.sRule} />
        <span className={s.sRow}>
          <span className={s.sIc}><MailIcon /></span>daniel@sigsignature.com
        </span>
        <span className={s.sRow}>
          <span className={s.sIc}><WebIcon /></span>www.sigsignature.com
        </span>
        <span className={s.sRow}>
          <span className={s.sIc}><PhoneIcon /></span>+1 (555) 214-0987
        </span>
      </span>
    </div>
  );
}

function BannerSignature() {
  return (
    <div className={s.sg}>
      <span className={s.bTop}>
        <span className={s.bC1} />
        <span className={s.bC2} />
        <span className={s.bLogo}>
          <Image src={`${ASSETS}/nevon.svg`} alt="" width={31} height={23} />
        </span>
        <span className={s.bTxt}>
          <b>Sara Malik</b>
          <span>UI/UX Designer</span>
        </span>
        <span className={s.bSoc}>
          <SocialLinks brand="The Nevon" links={nevonLinks} />
        </span>
      </span>
      <span className={s.bFoot}>
        <span><i>Website</i>www.thenevon.com</span>
        <span><i>Phone number</i>+1 (555) 789-6543</span>
        <span><i>Address</i>San Francisco, Street 2</span>
      </span>
    </div>
  );
}

const CARDS = [OrbitSignature, CenteredSignature, SplitSignature, BannerSignature];

/* ---------- carousel ---------- */

export default function HeroTemplateCarousel() {
  const rootRef = useRef<HTMLDivElement>(null);
  const [positions, setPositions] = useState<Pos[]>(START);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let onScreen = false;
    let timer: number | undefined;

    const stop = () => {
      window.clearTimeout(timer);
      timer = undefined;
    };
    const schedule = (ms: number) => {
      stop();
      if (!onScreen || document.hidden) return;
      timer = window.setTimeout(() => {
        if (!root.matches(":hover, :focus-within")) {
          setPositions((prev) => prev.map((p) => NEXT[p]));
        }
        schedule(TURN_MS);
      }, ms);
    };

    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      if (onScreen) schedule(timer === undefined ? FIRST_TURN_MS : TURN_MS);
      else stop();
    });
    observer.observe(root);

    const onVisibility = () => (document.hidden ? stop() : schedule(TURN_MS));
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      stop();
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  const front = positions.indexOf("c");

  return (
    <div
      ref={rootRef}
      className={s.root}
      role="group"
      aria-label="Email signature template carousel"
    >
      <div className={`${s.stage} ${lato.className}`}>
        <div className={s.meta}>
          <span className={s.metaName}>{NAMES[front]}</span>
          <span className={s.pips} style={{ "--active-pip": front } as CSSProperties}>
            {NAMES.map((name, i) => (
              <button
                key={name}
                type="button"
                aria-label={`Show ${name} signature`}
                aria-pressed={i === front}
                onClick={() => setPositions(START.map((_, index) => START[(index - i + START.length) % START.length]))}
              />
            ))}
          </span>
          <span className={s.more}>20+ templates</span>
        </div>
        {CARDS.map((Card, i) => (
          <div
            key={NAMES[i]}
            className={s.card}
            data-pos={positions[i]}
            aria-hidden={i !== front || undefined}
            inert={i !== front}
          >
            <Card />
          </div>
        ))}
      </div>
    </div>
  );
}
