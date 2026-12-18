"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import BlogCardVisual from "@/components/blog/BlogCardVisual";
import type { BlogHeading } from "@/lib/blogUtils";

export interface SidebarRelatedPost {
  slug: string;
  title: string;
  publishedAt: string;
  visualType: string;
  coverImage?: string;
}

interface BlogSidebarProps {
  url: string;
  title: string;
  headings: BlogHeading[];
  tags: string[];
  related: SidebarRelatedPost[];
}

const iconClass = "h-4 w-4";

function FacebookIcon() {
  return (
    <svg className={iconClass} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M13.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.5-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4v2.2H7.8v3h2.6V21h3.1z" />
    </svg>
  );
}

function XIcon() {
  return (
    <svg className={iconClass} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.3L5.3 21H2.2l7.2-8.3L1.9 3h6.4l4.4 5.8L17.8 3zm-1.1 16.2h1.7L7.3 4.7H5.5l11.2 14.5z" />
    </svg>
  );
}

function InstagramIcon() {
  return (
    <svg className={iconClass} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

function LinkIcon() {
  return (
    <svg className={iconClass} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M10 13a5 5 0 007.1 0l2.8-2.8a5 5 0 00-7.1-7.1l-1.1 1.1" />
      <path d="M14 11a5 5 0 00-7.1 0l-2.8 2.8a5 5 0 007.1 7.1l1.1-1.1" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg className={iconClass} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

const shareButton =
  "flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:border-[#245FD4] hover:text-[#245FD4]";

/** Share buttons (Facebook, Instagram, X, copy link). Used in the sidebar and at the top of posts on mobile. */
export function BlogShareButtons({
  url,
  title,
  className = "",
  compact = false,
}: {
  url: string;
  title: string;
  className?: string;
  /** Icon-only "Copy link" button, for tight rows on mobile. */
  compact?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const [instagramHint, setInstagramHint] = useState(false);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard can be blocked; the share buttons still work.
    }
  };

  // Instagram has no web share link. On phones, open the device share sheet (Instagram is
  // listed there). Elsewhere, copy the link, open Instagram in a new tab and say so.
  const shareInstagram = () => {
    const isTouch = window.matchMedia("(pointer: coarse)").matches;
    if (isTouch && typeof navigator.share === "function") {
      navigator.share({ title, url }).catch(() => {
        // Sheet closed or share failed: nothing to do.
      });
      return;
    }
    // Opened synchronously so popup blockers treat it as part of the click.
    window.open("https://www.instagram.com/", "_blank", "noopener,noreferrer");
    navigator.clipboard?.writeText(url).catch(() => {});
    setInstagramHint(true);
    window.setTimeout(() => setInstagramHint(false), 3500);
  };

  const encodedUrl = encodeURIComponent(url);
  const encodedTitle = encodeURIComponent(title);

  return (
    <div className={`flex items-center ${compact ? "flex-nowrap gap-1.5 min-[360px]:gap-2" : "flex-wrap gap-2.5"} ${className}`}>
      <a
        href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Share on Facebook"
        className={shareButton}
      >
        <FacebookIcon />
      </a>
      <span className="relative inline-flex">
        <button type="button" onClick={shareInstagram} aria-label="Share on Instagram" className={shareButton}>
          <InstagramIcon />
        </button>
        <span
          role="status"
          className={`pointer-events-none absolute left-0 top-full z-20 mt-2 whitespace-nowrap sm:left-1/2 sm:-translate-x-1/2 rounded-lg bg-[#101B30] px-2.5 py-1.5 font-body text-[11px] font-medium text-white shadow-lg transition-opacity duration-200 ${
            instagramHint ? "opacity-100" : "opacity-0"
          }`}
        >
          {instagramHint ? "Link copied, paste it in Instagram" : ""}
        </span>
      </span>
      <a
        href={`https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Share on X"
        className={shareButton}
      >
        <XIcon />
      </a>
      {compact ? (
        <button
          type="button"
          onClick={copyLink}
          aria-label={copied ? "Link copied" : "Copy link"}
          title={copied ? "Link copied" : "Copy link"}
          className={`${shareButton} ${copied ? "border-[#245FD4] text-[#245FD4]" : ""}`}
        >
          {copied ? <CheckIcon /> : <LinkIcon />}
          <span className="sr-only" aria-live="polite">{copied ? "Link copied" : ""}</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={copyLink}
          className="font-body inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-600 transition hover:border-[#245FD4] hover:text-[#245FD4]"
        >
          <LinkIcon />
          <span aria-live="polite">{copied ? "Link copied" : "Copy Link"}</span>
        </button>
      )}
    </div>
  );
}

/** Tag pills. */
export function BlogTagList({ tags, className = "" }: { tags: string[]; className?: string }) {
  if (tags.length === 0) return null;
  return (
    <ul className={`flex flex-wrap gap-2 ${className}`}>
      {tags.map((tag) => (
        <li
          key={tag}
          className="font-body rounded-lg bg-[#EBF3FE] px-3 py-1 text-xs font-medium text-[#245FD4]"
        >
          {tag}
        </li>
      ))}
    </ul>
  );
}

/**
 * Mobile/tablet toolbar under the post header: share icons on the left and a
 * "Tags" toggle on the right that expands the tag list below the row.
 * (Desktop shows share and tags in the sidebar instead.)
 */
export function BlogMobileShareTags({
  url,
  title,
  tags,
  className = "",
}: {
  url: string;
  title: string;
  tags: string[];
  className?: string;
}) {
  const [tagsOpen, setTagsOpen] = useState(false);
  const panelId = "blog-mobile-tags";

  return (
    <div className={`border-y border-slate-200/80 py-3 ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <BlogShareButtons url={url} title={title} compact />
        {tags.length > 0 && (
          <button
            type="button"
            onClick={() => setTagsOpen((open) => !open)}
            aria-expanded={tagsOpen}
            aria-controls={panelId}
            className={`font-body inline-flex h-9 shrink-0 items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold transition min-[360px]:gap-1.5 min-[360px]:px-3 ${
              tagsOpen
                ? "border-[#245FD4] bg-[#EBF3FE] text-[#245FD4]"
                : "border-slate-200 bg-white text-slate-600 hover:border-[#245FD4] hover:text-[#245FD4]"
            }`}
          >
            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z" />
              <circle cx="7.5" cy="7.5" r="1.5" fill="currentColor" stroke="none" />
            </svg>
            <span>Tags</span>
            <span className="rounded-md bg-slate-100 px-1.5 text-[10px] leading-4 text-slate-500">{tags.length}</span>
            <svg
              className={`h-3.5 w-3.5 transition-transform duration-200 ${tagsOpen ? "rotate-180" : ""}`}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </button>
        )}
      </div>
      {tags.length > 0 && (
        <div id={panelId} hidden={!tagsOpen}>
          <BlogTagList tags={tags} className="mt-3" />
        </div>
      )}
    </div>
  );
}

/** Collapsible "In this Article" list shown above the content on mobile and tablet. */
export function BlogMobileToc({ headings }: { headings: BlogHeading[] }) {
  if (headings.length === 0) return null;
  return (
    <details className="group border-y border-slate-200/80 lg:hidden">
      {/* Flush with the article text (no side padding), matching the share/tags row above */}
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-3.5 [&::-webkit-details-marker]:hidden">
        <span className="font-heading text-[15px] font-semibold text-[#101B30]">In this Article</span>
        <svg
          className="h-4 w-4 shrink-0 text-[#245FD4] transition-transform duration-200 group-open:rotate-180"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </summary>
      <ol className="space-y-2.5 border-t border-slate-200/80 pb-4 pt-3">
        {headings.map((h, i) => (
          <li key={h.id}>
            <a href={`#${h.id}`} className="font-body flex gap-2 text-sm leading-snug text-slate-600 hover:text-[#245FD4]">
              <span className="shrink-0">{i + 1}.</span>
              <span>{h.text}</span>
            </a>
          </li>
        ))}
      </ol>
    </details>
  );
}

export default function BlogSidebar({ url, title, headings, tags, related }: BlogSidebarProps) {
  const [activeId, setActiveId] = useState<string | null>(headings[0]?.id ?? null);

  useEffect(() => {
    const elements = headings
      .map((h) => document.getElementById(h.id))
      .filter((el): el is HTMLElement => el !== null);
    const firstHeading = elements[0];
    if (!firstHeading) return;

    let frame: number | null = null;
    const syncActiveHeading = () => {
      frame = null;
      // Use the same offset as the anchor links, allowing for scroll rounding.
      const readingTop = parseFloat(getComputedStyle(firstHeading).scrollMarginTop) + 2;
      let current = firstHeading;
      for (const heading of elements) {
        if (heading.getBoundingClientRect().top > readingTop) break;
        current = heading;
      }
      setActiveId(current.id);
    };

    const scheduleSync = () => {
      if (frame === null) frame = window.requestAnimationFrame(syncActiveHeading);
    };

    scheduleSync();
    window.addEventListener("scroll", scheduleSync, { passive: true });
    window.addEventListener("resize", scheduleSync);
    const article = firstHeading.closest("article");
    const observer = new ResizeObserver(scheduleSync);
    if (article) observer.observe(article);
    return () => {
      window.removeEventListener("scroll", scheduleSync);
      window.removeEventListener("resize", scheduleSync);
      observer.disconnect();
      if (frame !== null) window.cancelAnimationFrame(frame);
    };
  }, [headings]);

  return (
    <aside
      aria-label="Article sidebar"
      className="border-t border-slate-200/80 pt-8 lg:grid lg:grid-rows-[1fr_auto] lg:border-t-0 lg:pt-1.5"
    >
      <div className="hidden lg:block">
        <div className="sticky top-24 space-y-8">
          <div>
            <h2 className="font-heading text-base font-semibold text-[#101B30]">Share on Social Media</h2>
            <BlogShareButtons url={url} title={title} className="mt-3" />
          </div>

          {headings.length > 0 && (
            <nav aria-label="In this article" className="rounded-2xl border border-[#E2E8F4] bg-[#F4F7FD] p-4">
              <h2 className="px-2 font-heading text-base font-semibold text-[#101B30]">In this Article</h2>
              <ol className="mt-2 space-y-0.5">
                {headings.map((h, i) => {
                  const active = activeId === h.id;
                  return (
                    <li key={h.id}>
                      <a
                        href={`#${h.id}`}
                        aria-current={active ? "location" : undefined}
                        className={`font-body flex gap-2 rounded-md px-2 py-1 text-sm font-medium leading-snug transition-colors focus-visible:outline-2 focus-visible:outline-[#245FD4] ${
                          active ? "bg-[#E6EEFF] text-[#163F91]" : "text-slate-600 hover:text-[#245FD4]"
                        }`}
                      >
                        <span aria-hidden="true" className="shrink-0">{i + 1}.</span>
                        <span>{h.text}</span>
                      </a>
                    </li>
                  );
                })}
              </ol>
            </nav>
          )}
        </div>
      </div>

      <div className="space-y-8 lg:pt-8">
        {tags.length > 0 && (
          <div className="hidden lg:block">
            <h2 className="font-heading text-base font-semibold text-[#101B30]">All Tags</h2>
            <BlogTagList tags={tags} className="mt-3" />
          </div>
        )}

        {related.length > 0 && (
          <div>
            <h2 className="font-heading text-base font-semibold text-[#101B30]">You May Also Like</h2>
            <ul className="mt-3">
              {related.map((post) => (
                <li key={post.slug} className="group py-4 first:pt-0">
                  <Link href={`/blog/${post.slug}`} className="flex items-center gap-3">
                    <div className="w-24 shrink-0 overflow-hidden rounded-lg ring-1 ring-slate-200/70 sm:w-28">
                      <BlogCardVisual
                        type={post.visualType}
                        coverImage={post.coverImage}
                        title={post.title}
                        roundedClassName="rounded-lg"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="font-heading line-clamp-3 text-sm font-medium leading-snug text-[#101B30] transition group-hover:text-[#245FD4]">
                        {post.title}
                      </p>
                      <p className="font-body mt-1 text-xs text-slate-500">{post.publishedAt}</p>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </aside>
  );
}
