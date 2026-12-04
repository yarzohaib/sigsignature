import React from "react";
import Link from "next/link";

/** Renders **bold**, `code` and [links](url) inside a single line of text. */
export default function InlineMarkdown({ text }: { text: string }) {
  const parts: React.ReactNode[] = [];
  const regex = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) parts.push(text.substring(lastIndex, match.index));
    const token = match[0];

    if (token.startsWith("**")) {
      parts.push(
        <strong key={match.index} className="font-bold text-slate-900">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith("`")) {
      parts.push(
        <code
          key={match.index}
          className="rounded-md border border-slate-200/80 bg-slate-100 px-1.5 py-0.5 font-mono text-xs font-semibold text-[#245FD4]"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else {
      const link = token.match(/\[([^\]]+)\]\(([^)]+)\)/);
      if (link) {
        const cls = "font-semibold text-[#245FD4] underline underline-offset-2 hover:text-[#1746A2]";
        parts.push(
          link[2].startsWith("http") ? (
            <a key={match.index} href={link[2]} target="_blank" rel="noopener noreferrer" className={cls}>
              {link[1]}
            </a>
          ) : (
            <Link key={match.index} href={link[2]} className={cls}>
              {link[1]}
            </Link>
          )
        );
      }
    }
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < text.length) parts.push(text.substring(lastIndex));
  return <>{parts}</>;
}
