import React from "react";
import Link from "next/link";

interface MarkdownRendererProps {
  content: string;
}

export default function MarkdownRenderer({ content }: MarkdownRendererProps) {
  // Split into blocks: code blocks, tables, lists, or regular paragraphs
  const lines = (content || "").trim().split("\n");
  const blocks: React.ReactNode[] = [];

  let inCodeBlock = false;
  let codeBuffer: string[] = [];
  let codeLang = "";
  let listBuffer: string[] = [];
  let isNumberedList = false;

  const flushList = (key: string) => {
    if (listBuffer.length === 0) return null;
    const items = listBuffer.map((item, idx) => (
      <li key={idx} className="leading-relaxed">
        {renderInline(item, `${key}-item-${idx}-`)}
      </li>
    ));
    const listEl = isNumberedList ? (
      <ol key={key} className="my-5 ml-6 list-decimal space-y-2 text-slate-700 font-body text-sm sm:text-base">
        {items}
      </ol>
    ) : (
      <ul key={key} className="my-5 ml-6 list-disc space-y-2 text-slate-700 font-body text-sm sm:text-base marker:text-[#245FD4]">
        {items}
      </ul>
    );
    listBuffer = [];
    isNumberedList = false;
    return listEl;
  };

  const renderInline = (text: string, keyPrefix = ""): React.ReactNode => {
    // Process links, bold (**...**, <strong>, <b>), inline code (`...`, <code>), line breaks (<br>)
    const parts: React.ReactNode[] = [];
    const regex = /(\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*|<strong>[\s\S]*?<\/strong>|<b>[\s\S]*?<\/b>|`[^`]+`|<code>[\s\S]*?<\/code>|<br\s*\/?>)/gi;
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = regex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        parts.push(text.substring(lastIndex, match.index));
      }

      const token = match[0];
      const matchKey = `${keyPrefix}${match.index}`;

      if (token.startsWith("[") && token.includes("](")) {
        const linkMatch = token.match(/\[([^\]]+)\]\(([^)]+)\)/);
        if (linkMatch) {
          const linkText = linkMatch[1];
          const linkHref = linkMatch[2];
          const isExternal = linkHref.startsWith("http");
          parts.push(
            isExternal ? (
              <a
                key={matchKey}
                href={linkHref}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#245FD4] underline underline-offset-2 hover:text-[#1746A2]"
              >
                {renderInline(linkText, `${matchKey}-link-`)}
              </a>
            ) : (
              <Link
                key={matchKey}
                href={linkHref}
                className="font-semibold text-[#245FD4] underline underline-offset-2 hover:text-[#1746A2]"
              >
                {renderInline(linkText, `${matchKey}-link-`)}
              </Link>
            )
          );
        }
      } else if (token.startsWith("**") && token.endsWith("**")) {
        const inner = token.slice(2, -2);
        parts.push(
          <strong key={matchKey} className="font-bold text-slate-900">
            {renderInline(inner, `${matchKey}-bold-`)}
          </strong>
        );
      } else if (/^<(strong|b)>[\s\S]*?<\/(strong|b)>$/i.test(token)) {
        const inner = token.replace(/^<(strong|b)>/i, "").replace(/<\/(strong|b)>$/i, "");
        parts.push(
          <strong key={matchKey} className="font-bold text-slate-900">
            {renderInline(inner, `${matchKey}-strong-`)}
          </strong>
        );
      } else if (token.startsWith("`") && token.endsWith("`")) {
        parts.push(
          <code
            key={matchKey}
            className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-xs font-semibold text-[#245FD4] border border-slate-200/80"
          >
            {token.slice(1, -1)}
          </code>
        );
      } else if (/^<code>[\s\S]*?<\/code>$/i.test(token)) {
        const inner = token.replace(/^<code>/i, "").replace(/<\/code>$/i, "");
        parts.push(
          <code
            key={matchKey}
            className="rounded-md bg-slate-100 px-1.5 py-0.5 font-mono text-xs font-semibold text-[#245FD4] border border-slate-200/80"
          >
            {inner}
          </code>
        );
      } else if (/^<br\s*\/?>$/i.test(token)) {
        parts.push(<br key={matchKey} />);
      }

      lastIndex = regex.lastIndex;
    }

    if (lastIndex < text.length) {
      parts.push(text.substring(lastIndex));
    }

    return parts.length === 1 && typeof parts[0] === "string" ? parts[0] : parts;
  };

  const renderTableBlock = (headers: string[], rows: string[][], key: string) => {
    return (
      <div
        key={key}
        className="my-8 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs"
      >
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            {headers.length > 0 && (
              <thead className="bg-[#011E48] text-white">
                <tr>
                  {headers.map((header, hIdx) => (
                    <th
                      key={hIdx}
                      className="px-5 py-3.5 text-xs sm:text-sm font-semibold tracking-wide text-white uppercase border-b border-slate-800/20"
                    >
                      {renderInline(header, `${key}-th-${hIdx}-`)}
                    </th>
                  ))}
                </tr>
              </thead>
            )}
            {rows.length > 0 && (
              <tbody className="divide-y divide-slate-100 bg-white text-slate-700">
                {rows.map((row, rIdx) => (
                  <tr
                    key={rIdx}
                    className={
                      rIdx % 2 === 1
                        ? "bg-slate-50/60 hover:bg-blue-50/30 transition-colors"
                        : "bg-white hover:bg-blue-50/30 transition-colors"
                    }
                  >
                    {row.map((cell, cIdx) => (
                      <td
                        key={cIdx}
                        className={`px-5 py-4 text-xs sm:text-sm leading-relaxed ${
                          cIdx === 0
                            ? "font-semibold text-slate-900"
                            : "text-slate-600"
                        }`}
                      >
                        {renderInline(cell, `${key}-td-${rIdx}-${cIdx}-`)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            )}
          </table>
        </div>
      </div>
    );
  };

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const line = rawLine.trim();

    // Check code fence
    if (line.startsWith("```")) {
      if (inCodeBlock) {
        // Flush code block
        blocks.push(
          <div key={`code-${i}`} className="my-6 overflow-hidden rounded-2xl border border-slate-800 bg-[#0A1224] text-slate-100 shadow-md">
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

    // HTML Table Block
    if (line.startsWith("<table")) {
      const flushed = flushList(`list-before-table-${i}`);
      if (flushed) blocks.push(flushed);

      let tableHtml = rawLine + "\n";
      if (!line.includes("</table>")) {
        i++;
        while (i < lines.length) {
          tableHtml += lines[i] + "\n";
          if (lines[i].includes("</table>")) {
            break;
          }
          i++;
        }
      }

      // Extract headers from <thead>
      const theadMatch = tableHtml.match(/<thead>([\s\S]*?)<\/thead>/i);
      const headers: string[] = [];
      if (theadMatch) {
        const thMatches = Array.from(theadMatch[1].matchAll(/<th[^>]*>([\s\S]*?)<\/th>/gi));
        for (const m of thMatches) {
          headers.push(m[1].trim());
        }
      }

      // Extract rows from <tbody>
      const tbodyMatch = tableHtml.match(/<tbody>([\s\S]*?)<\/tbody>/i);
      const rows: string[][] = [];
      if (tbodyMatch) {
        const trMatches = Array.from(tbodyMatch[1].matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi));
        for (const tr of trMatches) {
          const tdMatches = Array.from(tr[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi));
          const row: string[] = [];
          for (const td of tdMatches) {
            row.push(td[1].trim());
          }
          if (row.length > 0) rows.push(row);
        }
      }

      // Fallback if no <thead> or <tbody> tags
      if (headers.length === 0 && rows.length === 0) {
        const trMatches = Array.from(tableHtml.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi));
        for (let rIdx = 0; rIdx < trMatches.length; rIdx++) {
          const trContent = trMatches[rIdx][1];
          const thMatches = Array.from(trContent.matchAll(/<th[^>]*>([\s\S]*?)<\/th>/gi));
          if (thMatches.length > 0 && headers.length === 0) {
            headers.push(...thMatches.map((m) => m[1].trim()));
          } else {
            const tdMatches = Array.from(trContent.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi));
            if (tdMatches.length > 0) {
              rows.push(tdMatches.map((m) => m[1].trim()));
            }
          }
        }
      }

      if (headers.length > 0 || rows.length > 0) {
        blocks.push(renderTableBlock(headers, rows, `html-table-${i}`));
      }
      continue;
    }

    // Markdown Table Block (| col1 | col2 |)
    if (line.startsWith("|") && line.endsWith("|")) {
      const flushed = flushList(`list-before-mdtable-${i}`);
      if (flushed) blocks.push(flushed);

      const tableLines: string[] = [line];
      while (
        i + 1 < lines.length &&
        lines[i + 1].trim().startsWith("|") &&
        lines[i + 1].trim().endsWith("|")
      ) {
        i++;
        tableLines.push(lines[i].trim());
      }

      if (tableLines.length >= 2) {
        const mdHeaders = tableLines[0]
          .split("|")
          .slice(1, -1)
          .map((s) => s.trim());

        const mdRows: string[][] = [];
        for (let r = 1; r < tableLines.length; r++) {
          const rawRow = tableLines[r];
          // Skip divider row like |---|---|
          if (/^\|(\s*:?-+:?\s*\|)+$/.test(rawRow)) {
            continue;
          }
          const cells = rawRow
            .split("|")
            .slice(1, -1)
            .map((s) => s.trim());
          if (cells.length > 0) {
            mdRows.push(cells);
          }
        }

        blocks.push(renderTableBlock(mdHeaders, mdRows, `md-table-${i}`));
      }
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
      listBuffer.push(itemText);
      continue;
    } else if (listBuffer.length > 0 && line.length === 0) {
      const flushed = flushList(`list-${i}`);
      if (flushed) blocks.push(flushed);
      continue;
    }

    // Blank line
    if (!line) continue;

    // Horizontal Rule
    if (line === "---" || line === "***") {
      const flushed = flushList(`list-before-hr-${i}`);
      if (flushed) blocks.push(flushed);
      blocks.push(
        <hr key={`hr-${i}`} className="my-10 border-t border-slate-200/90" />
      );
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
          className="mt-12 mb-4 font-heading text-2xl sm:text-3xl font-semibold tracking-tight text-[#101B30]"
          style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
        >
          {renderInline(line.slice(3), `h2-${i}-`)}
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
          className="mt-8 mb-3 font-heading text-xl sm:text-2xl font-medium tracking-tight text-[#101B30]"
          style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
        >
          {renderInline(line.slice(4), `h3-${i}-`)}
        </h3>
      );
      continue;
    }

    // Paragraph
    const flushed = flushList(`list-before-p-${i}`);
    if (flushed) blocks.push(flushed);

    blocks.push(
      <p
        key={`p-${i}`}
        className="my-4 font-body text-base sm:text-[17px] leading-[1.8] text-[#334155]"
        style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
      >
        {renderInline(line, `p-${i}-`)}
      </p>
    );
  }

  // Final list flush
  const finalFlushed = flushList("list-final");
  if (finalFlushed) blocks.push(finalFlushed);

  return <div className="prose-clean max-w-none">{blocks}</div>;
}
