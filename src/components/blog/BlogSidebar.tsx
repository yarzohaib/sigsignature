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

const shareButton =
  "flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-600 transition hover:border-[#245FD4] hover:text-[#245FD4]";

export default function BlogSidebar({ url, title, headings, tags, related }: BlogSidebarProps) {
  const [copied, setCopied] = useState(false);
  const [activeId, setActiveId] = useState<string | null>(headings[0]?.id ?? null);

  // Highlight the heading that is currently in view.
  useEffect(() => {
    const elements = headings
      .map((h) => document.getElementById(h.id))
      .filter((el): el is HTMLElement => el !== null);
    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        if (visible[0]) setActiveId(visible[0].target.id);
      },
      { rootMargin: "-100px 0px -60% 0px", threshold: 0 }
    );
    elements.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [headings]);

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard can be blocked; the share buttons still work.
    }
  };

  // Instagram has no web share link, so use the device share sheet or copy the link.
  const shareInstagram = async () => {
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({ title, url });
        return;
      } catch {
        // User closed the sheet; fall through to copy.
      }
    }
    await copyLink();
  };

  const encodedUrl = encodeURIComponent(url);
  const encodedTitle = encodeURIComponent(title);

  return (
    <aside aria-label="Article sidebar" className="space-y-8">
      {/* Share */}
      <div>
        <h2 className="font-heading text-base font-semibold text-[#101B30]">Share on Social Media</h2>
        <div className="mt-3 flex flex-wrap items-center gap-2.5">
          <a
            href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Share on Facebook"
            className={shareButton}
          >
            <FacebookIcon />
          </a>
          <button type="button" onClick={shareInstagram} aria-label="Share on Instagram" className={shareButton}>
            <InstagramIcon />
          </button>
          <a
            href={`https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Share on X"
            className={shareButton}
          >
            <XIcon />
          </a>
          <button
            type="button"
            onClick={copyLink}
            className="font-body inline-flex h-9 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-600 transition hover:border-[#245FD4] hover:text-[#245FD4]"
          >
            <LinkIcon />
            <span aria-live="polite">{copied ? "Link copied" : "Copy Link"}</span>
          </button>
        </div>
      </div>

      {/* Table of contents */}
      {headings.length > 0 && (
        <nav aria-label="In this article" className="rounded-2xl border border-[#E2E8F4] bg-[#F4F7FD] p-5">
          <h2 className="font-heading text-base font-semibold text-[#101B30]">In this Article</h2>
          <ol className="mt-3 space-y-2">
            {headings.map((h, i) => {
              const active = activeId === h.id;
              return (
                <li key={h.id}>
                  <a
                    href={`#${h.id}`}
                    className={`font-body flex gap-2 text-sm leading-snug transition ${
                      active ? "font-semibold text-[#245FD4]" : "text-slate-600 hover:text-[#245FD4]"
                    }`}
                  >
                    <span className="shrink-0">{i + 1}.</span>
                    <span>{h.text}</span>
                  </a>
                </li>
              );
            })}
          </ol>
        </nav>
      )}

      {/* Tags */}
      {tags.length > 0 && (
        <div>
          <h2 className="font-heading text-base font-semibold text-[#101B30]">All Tags</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {tags.map((tag) => (
              <li
                key={tag}
                className="font-body rounded-full bg-[#EBF3FE] px-3 py-1 text-xs font-medium text-[#245FD4]"
              >
                {tag}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Related */}
      {related.length > 0 && (
        <div>
          <h2 className="font-heading text-base font-semibold text-[#101B30]">You May Also Like</h2>
          <ul className="mt-3">
            {related.map((post) => (
              <li key={post.slug} className="group py-4 first:pt-0">
                <Link href={`/blog/${post.slug}`} className="flex items-center gap-3">
                  <div className="w-24 shrink-0 overflow-hidden rounded-lg">
                    <BlogCardVisual type={post.visualType} coverImage={post.coverImage} title={post.title} />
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
    </aside>
  );
}
