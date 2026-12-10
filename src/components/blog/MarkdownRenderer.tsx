import React from "react";
import Link from "next/link";
import { slugifyHeading, stripInlineMarkdown } from "@/lib/blogUtils";

interface MarkdownRendererProps {
  content: string;
}

/** "| a | b |" → ["a", "b"]; "\|" stays a literal pipe inside a cell. */
function splitTableRow(line: string): string[] {
  // Protect escaped pipes, trim the outer pipes, then split (no regex lookbehind:
  // older Safari versions can't parse it).
  const body = line.trim().replace(/\\\|/g, "\u0000").replace(/^\|/, "").replace(/\|$/, "");
  return body.split("|").map((cell) => cell.trim().replace(/\u0000/g, "|"));
}

const TABLE_DIVIDER = /^\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?$/;

/* Word/Symbol-font bullets are Private Use Area characters (e.g. U+F0B7) that browsers
   draw as "?" or a box. Text pasted or imported from Word can contain them. */
const PUA = /[-]/g;
const GLYPH_BULLET_LINE = /^\s*(?:[-]|[•●▪◦‣])\s*/;
const LEADING_BULLETS = /^(?:[\s-]|[•●▪◦‣·])+/;

/** Turns glyph-bulleted lines into markdown list items and drops stray PUA characters. */
function normalizeGlyphs(raw: string[]): string[] {
  const out: string[] = [];
  for (const rawLine of raw) {
    // An older import could turn a bulleted list into a heading: "### • A • B".
    const line = rawLine.replace(/^#{1,6}\s+(?=[-•●▪◦‣])/, "");
    if (GLYPH_BULLET_LINE.test(line) && !line.trimStart().startsWith("- ")) {
      // Several glyph bullets can end up on one line ("• A • B") — one item each.
      line
        .split(/(?:^|\s)(?:[-]|[•●▪◦‣])(?:\s|$)/)
        .map((part) => part.replace(LEADING_BULLETS, "").trim())
        .filter(Boolean)
        .forEach((part) => out.push(`- ${part}`));
    } else out.push(line.replace(PUA, ""));
  }
  return out;
}

export default function MarkdownRenderer({ content }: MarkdownRendererProps) {
  // Split into blocks: code blocks or regular paragraphs
  const lines = normalizeGlyphs(content.trim().split("\n"));
  const blocks: React.ReactNode[] = [];

  let inCodeBlock = false;
  let codeBuffer: string[] = [];
  let codeLang = "";
  let listBuffer: string[] = [];
  let isNumberedList = false;

  const flushList = (key: string) => {
    if (listBuffer.length === 0) return null;
    const items = listBuffer.map((item, idx) => (
      <li key={idx} className="pl-1 leading-[1.65] sm:leading-relaxed">
        {renderInline(item)}
      </li>
    ));
    const listEl = isNumberedList ? (
      <ol key={key} className="my-4 sm:my-5 ml-5 sm:ml-6 list-decimal space-y-2 text-left sm:text-justify text-slate-700 font-body text-[15px] sm:text-base marker:font-semibold marker:text-[#245FD4]">
        {items}
      </ol>
    ) : (
      <ul key={key} className="my-4 sm:my-5 ml-5 sm:ml-6 list-disc space-y-2 text-left sm:text-justify text-slate-700 font-body text-[15px] sm:text-base marker:text-[#245FD4]">
        {items}
      </ul>
    );
    listBuffer = [];
    isNumberedList = false;
    return listEl;
  };

  const renderInline = (text: string): React.ReactNode => {
    // Process bold, inline code, and links
    const parts: React.ReactNode[] = [];
    // Regular expression matching **bold**, *italic*, `code`, [link](url)
    const regex = /(\*\*[^*]+\*\*|\*[^*\s][^*]*?\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = regex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        parts.push(text.substring(lastIndex, match.index));
      }

      const token = match[0];
      if (token.startsWith("**") && token.endsWith("**")) {
        parts.push(
          <strong key={match.index} className="font-bold text-slate-900">
            {token.slice(2, -2)}
          </strong>
        );
      } else if (token.startsWith("*") && token.endsWith("*")) {
        parts.push(
          <em key={match.index} className="italic">
            {token.slice(1, -1)}
          </em>
        );
      } else if (token.startsWith("`") && token.endsWith("`")) {
        parts.push(
          <code
            key={match.index}
            className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-xs font-semibold text-[#245FD4] border border-slate-200/80 [overflow-wrap:anywhere] [box-decoration-break:clone] [-webkit-box-decoration-break:clone]"
          >
            {token.slice(1, -1)}
          </code>
        );
      } else if (token.startsWith("[")) {
        const linkMatch = token.match(/\[([^\]]+)\]\(([^)]+)\)/);
        if (linkMatch) {
          const linkText = linkMatch[1];
          const linkHref = linkMatch[2];
          const isExternal = linkHref.startsWith("http");
          parts.push(
            isExternal ? (
              <a
                key={match.index}
                href={linkHref}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#245FD4] underline underline-offset-2 hover:text-[#1746A2]"
              >
                {linkText}
              </a>
            ) : (
              <Link
                key={match.index}
                href={linkHref}
                className="font-semibold text-[#245FD4] underline underline-offset-2 hover:text-[#1746A2]"
              >
                {linkText}
              </Link>
            )
          );
        }
      }

      lastIndex = regex.lastIndex;
    }

    if (lastIndex < text.length) {
      parts.push(text.substring(lastIndex));
    }

    return parts;
  };

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const line = rawLine.trim();

    // Check code fence
    if (line.startsWith("```")) {
      if (inCodeBlock) {
        // Flush code block
        blocks.push(
          <div key={`code-${i}`} className="my-5 sm:my-6 overflow-hidden rounded-2xl border border-slate-800 bg-[#0A1224] text-slate-100 shadow-md">
            <div className="flex items-center justify-between border-b border-slate-800/80 px-4 py-2 bg-[#060D1A] text-xs font-mono text-slate-400">
              <span>{codeLang || "code"}</span>
              <span className="text-[10px] text-slate-500">Read-Only</span>
            </div>
            <pre className="overflow-x-auto p-4 sm:p-5 font-mono text-xs sm:text-sm leading-relaxed text-slate-200">
              <code>{codeBuffer.join("\n")}</code>
            </pre>
          </div>
        );
        codeBuffer = [];
        inCodeBlock = false;
        codeLang = "";
      } else {
        const flushed = flushList(`list-before-code-${i}`);
        if (flushed) blocks.push(flushed);
        inCodeBlock = true;
        codeLang = line.replace("```", "").trim();
      }
      continue;
    }

    if (inCodeBlock) {
      codeBuffer.push(rawLine);
      continue;
    }

    // Table: "| Head | Head |" followed by a "| --- | --- |" divider row
    if (line.startsWith("|") && i + 1 < lines.length && TABLE_DIVIDER.test(lines[i + 1].trim())) {
      const flushedTable = flushList(`list-before-table-${i}`);
      if (flushedTable) blocks.push(flushedTable);
      const header = splitTableRow(line);
      const rows: string[][] = [];
      let j = i + 2;
      while (j < lines.length && lines[j].trim().startsWith("|")) {
        rows.push(splitTableRow(lines[j]));
        j++;
      }
      // A PDF page footer saved as a table by an older import ("Title | Page 3 of 4").
      if (!rows.length && /^page\s+\d+\s*(of|\/)\s*\d+$/i.test((header[header.length - 1] || "").replace(/\*/g, "").trim())) {
        i = j - 1;
        continue;
      }
      blocks.push(
        <div key={`table-${i}`} className="my-6 overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full min-w-[480px] border-collapse text-left font-body text-[14px] sm:text-[15px] [overflow-wrap:normal]">
            <thead className="bg-[#F5F8FE]">
              <tr>
                {header.map((cell, c) => (
                  <th key={c} scope="col" className="px-4 py-3 align-bottom font-semibold text-[#101B30]">
                    {renderInline(cell)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, r) => (
                <tr key={r} className="border-t border-slate-200">
                  {header.map((_, c) => (
                    <td key={c} className="px-4 py-3 align-top leading-relaxed text-[#334155]">
                      {renderInline(row[c] ?? "")}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      i = j - 1;
      continue;
    }

    // List item (bullet or numbered)
    const isBulletItem = line.startsWith("* ") || line.startsWith("- ");
    const isNumberItem = /^\d+\.\s/.test(line);

    if (isBulletItem || isNumberItem) {
      if (isNumberItem && !isNumberedList && listBuffer.length === 0) {
        isNumberedList = true;
      }
      const itemText = isBulletItem ? line.slice(2) : line.replace(/^\d+\.\s/, "");
      // "- • text" would render two bullets; the list already draws its own marker.
      listBuffer.push(itemText.replace(LEADING_BULLETS, ""));
      continue;
    }

    // Blank line
    if (!line) continue;

    // Horizontal Rule
    if (line === "---" || line === "***") {
      const flushed = flushList(`list-before-hr-${i}`);
      if (flushed) blocks.push(flushed);
      continue;
    }

    // Headings
    if (line.startsWith("# ")) {
      // Top H1: skip if rendered in hero, or render as page title
      continue;
    }

    if (line.startsWith("## ")) {
      const flushed = flushList(`list-before-h2-${i}`);
      if (flushed) blocks.push(flushed);
      blocks.push(
        <h2
          key={`h2-${i}`}
          id={slugifyHeading(stripInlineMarkdown(line.slice(3)))}
          className="scroll-mt-28 mt-8 first:mt-0 sm:mt-12 mb-2 sm:mb-4 font-heading text-[20px] leading-[1.3] sm:text-3xl sm:leading-normal font-semibold tracking-tight text-[#101B30]"
          style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
        >
          {renderInline(line.slice(3))}
        </h2>
      );
      continue;
    }

    if (line.startsWith("### ")) {
      const flushed = flushList(`list-before-h3-${i}`);
      if (flushed) blocks.push(flushed);
      blocks.push(
        <h3
          key={`h3-${i}`}
          id={slugifyHeading(stripInlineMarkdown(line.slice(4)))}
          className="scroll-mt-28 mt-6 sm:mt-8 mb-1.5 sm:mb-3 font-heading text-[17px] leading-snug sm:text-2xl sm:leading-normal font-semibold tracking-tight text-[#101B30]"
          style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
        >
          {renderInline(line.slice(4))}
        </h3>
      );
      continue;
    }

    // Blockquote / callout ("> text")
    if (line.startsWith(">")) {
      const flushedQuote = flushList(`list-before-quote-${i}`);
      if (flushedQuote) blocks.push(flushedQuote);
      // Consecutive "> " lines form one quote (e.g. an example email: message, sign-off,
      // name). A bare ">" separates paragraphs inside it; other lines keep their breaks.
      const quoteLines = [line.replace(/^>\s?/, "")];
      while (i + 1 < lines.length && lines[i + 1].trim().startsWith(">")) {
        i++;
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ""));
      }
      const paragraphs = quoteLines
        .join("\n")
        .split(/\n\s*\n/)
        .map((p) => p.split("\n").filter((l) => l.trim()))
        .filter((p) => p.length);
      blocks.push(
        <blockquote
          key={`quote-${i}`}
          className="my-5 sm:my-6 rounded-2xl border-l-4 border-[#245FD4] bg-[#EFF6FF] px-4 py-3.5 sm:px-5 sm:py-4 font-body text-[15px] sm:text-base leading-[1.7] text-[#1E293B]"
          style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
        >
          {paragraphs.map((p, pi) => (
            <p key={pi} className={pi ? "mt-3" : undefined}>
              {p.map((l, li) => (
                <span key={li}>
                  {li > 0 && <br />}
                  {renderInline(l)}
                </span>
              ))}
            </p>
          ))}
        </blockquote>
      );
      continue;
    }

    // Paragraph
    const flushed = flushList(`list-before-p-${i}`);
    if (flushed) blocks.push(flushed);

    blocks.push(
      <p
        key={`p-${i}`}
        className="my-3 sm:my-4 text-left sm:text-justify font-body text-[15px] sm:text-[17px] leading-[1.65] sm:leading-[1.8] text-[#334155] [overflow-wrap:break-word]"
        style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
      >
        {renderInline(line)}
      </p>
    );
  }

  // Final list flush
  const finalFlushed = flushList("list-final");
  if (finalFlushed) blocks.push(finalFlushed);

  return <div className="prose-clean min-w-0 max-w-none [overflow-wrap:anywhere]">{blocks}</div>;
}
