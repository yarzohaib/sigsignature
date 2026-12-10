/**
 * Turns a formatted blog brief (PDF) into blog editor fields + markdown.
 *
 * Works on the PDF's text layer (pdf.js), using layout to recover structure:
 *   - font size          → title / ## section / ### subsection
 *   - font name          → **bold** runs (Bold/Semibold/Black…)
 *   - link annotations   → [text](url) (sigsignature.com links become site paths)
 *   - indentation/gaps   → paragraphs, bulleted and numbered lists
 *   - aligned columns    → markdown tables
 * Front-matter lines such as "Meta Title:", "URL Slug:", "Focus Keyword:" fill the
 * matching fields. "[Image: …]" placeholders are reported, not inserted.
 *
 * Only PDFs with selectable text work; scanned PDFs have no text layer.
 */

export interface PdfTextItem {
  str: string;
  x: number;
  y: number;
  w: number;
  size: number;
  font: string;
  bold: boolean;
  italic: boolean;
  link: string | null;
}

export interface PdfLine {
  page: number;
  y: number;
  items: PdfTextItem[];
}

export interface PdfImagePlaceholder {
  file: string;
  alt: string;
}

export interface PdfBlogImport {
  title: string;
  slug: string;
  description: string;
  metaTitle: string;
  metaDescription: string;
  tags: string[];
  category: string;
  authorName: string;
  authorRole: string;
  content: string;
  stats: { sections: number; tables: number; links: number; lists: number; faqs: number };
  images: PdfImagePlaceholder[];
  warnings: string[];
}

// ─── 1. PDF → positioned lines (pdf.js) ─────────────────────────────────────────

/* Minimal structural types for the parts of pdf.js we use (keeps this file free of
   a hard type dependency on a specific pdfjs-dist build). */
interface PdfJsTextItem {
  str?: string;
  transform: number[];
  width: number;
  height: number;
  fontName: string;
}
interface PdfJsPage {
  getTextContent(): Promise<{ items: PdfJsTextItem[] }>;
  getOperatorList(): Promise<unknown>;
  getAnnotations(): Promise<{ url?: string; rect: number[] }[]>;
  commonObjs: { get(id: string): { name?: string } | undefined };
}
interface PdfJsDoc {
  numPages: number;
  getPage(n: number): Promise<PdfJsPage>;
  destroy?: () => Promise<void>;
}
export interface PdfJsLike {
  getDocument(src: { data: Uint8Array }): { promise: Promise<PdfJsDoc> };
}

const MAX_PAGES = 60;

export async function extractPdfLines(pdfjs: PdfJsLike, data: Uint8Array): Promise<PdfLine[]> {
  const doc = await pdfjs.getDocument({ data }).promise;
  const lines: PdfLine[] = [];
  try {
    const pages = Math.min(doc.numPages, MAX_PAGES);
    for (let p = 1; p <= pages; p++) {
      const page = await doc.getPage(p);
      const content = await page.getTextContent();
      // Fonts (with their real names, e.g. "ABCDEF+Inter-SemiBold") are only resolved
      // once the page's operator list has been processed.
      await page.getOperatorList().catch(() => null);
      const fontNames = new Map<string, string>();
      const fontName = (id: string) => {
        if (!fontNames.has(id)) {
          let name = "";
          try {
            name = page.commonObjs.get(id)?.name || "";
          } catch {
            name = "";
          }
          fontNames.set(id, name);
        }
        return fontNames.get(id)!;
      };
      const links = (await page.getAnnotations().catch(() => [])).filter((a) => typeof a.url === "string" && a.url);

      const items: PdfTextItem[] = [];
      for (const it of content.items) {
        if (typeof it.str !== "string") continue;
        const str = cleanGlyphs(it.str);
        if (!str.trim()) continue;
        const [a, b, c, d, x, y] = it.transform;
        const size = Math.round((it.height || Math.hypot(c, d) || Math.hypot(a, b)) * 10) / 10;
        if (!size) continue;
        const name = fontName(it.fontName);
        const cx = x + it.width / 2;
        const cy = y + size * 0.35;
        const link = links.find((l) => cx >= l.rect[0] - 1 && cx <= l.rect[2] + 1 && cy >= l.rect[1] - 2 && cy <= l.rect[3] + 2);
        items.push({
          str,
          x,
          y,
          w: it.width,
          size,
          font: name || it.fontName,
          bold: /bold|semibold|demi|black|heavy|extrabold/i.test(name),
          italic: /italic|oblique/i.test(name),
          link: link?.url || null,
        });
      }

      // Group into visual lines (top → bottom, left → right).
      items.sort((m, n) => n.y - m.y || m.x - n.x);
      for (const item of items) {
        const last = lines.length ? lines[lines.length - 1] : null;
        if (last && last.page === p && Math.abs(last.y - item.y) <= Math.max(2, item.size * 0.3)) last.items.push(item);
        else lines.push({ page: p, y: item.y, items: [item] });
      }
      for (const line of lines) if (line.page === p) line.items.sort((m, n) => m.x - n.x);
    }
  } finally {
    await doc.destroy?.().catch(() => {});
  }
  return lines;
}

/**
 * Word/Symbol-font bullets come through as Private Use Area code points (e.g. U+F0B7),
 * which browsers draw as "?" or a box. A lone PUA glyph is a list bullet → "•";
 * stray PUA characters inside text are dropped.
 */
const PUA_RE = /[\uE000-\uF8FF]/g;
function cleanGlyphs(str: string): string {
  if (!PUA_RE.test(str)) return str;
  PUA_RE.lastIndex = 0;
  const trimmed = str.trim();
  if (trimmed && trimmed.replace(PUA_RE, "") === "" && trimmed.length <= 2) return "•";
  return str.replace(PUA_RE, "");
}

/** Browser entry point: reads the File with pdf.js (loaded on demand) and parses it. */
export async function importBlogFromPdf(file: File): Promise<PdfBlogImport> {
  const pdfjs = await import("pdfjs-dist");
  if (!pdfjs.GlobalWorkerOptions.workerSrc) pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
  const data = new Uint8Array(await file.arrayBuffer());
  const lines = await extractPdfLines(pdfjs as unknown as PdfJsLike, data);
  return parseBlogFromLines(lines, file.name);
}

// ─── 2. Lines → blocks ──────────────────────────────────────────────────────────

interface Run {
  text: string;
  bold: boolean;
  link: string | null;
}

type Block =
  | { type: "heading"; level: 1 | 2 | 3; runs: Run[]; size: number; page: number; y: number }
  | { type: "para"; runs: Run[]; x: number; page: number; y: number; size: number }
  | { type: "item"; ordered: boolean; runs: Run[]; x: number; textX: number; page: number; y: number; size: number }
  | { type: "table"; cols: number[]; rows: Run[][][]; page: number; y: number; size: number }
  /** Indented text without a list marker (e.g. an example email): paragraphs of lines. */
  | { type: "quote"; paras: Run[][][]; x: number; page: number; y: number; size: number };

const BULLET_RE = /^[•●▪◦‣■□·–-]\s+/;
const MARKER_BULLET_RE = /^[•●▪◦‣■□·o§–-]$/;
const MARKER_NUMBER_RE = /^\(?\d{1,2}[.)]$/;

/**
 * Word and most layout tools draw a list marker ("•", "1.") as its own text item,
 * followed by the item text at a hanging indent. Wrapped lines of the item start at
 * that indent (textX), not at the marker.
 */
function leadingMarker(line: PdfLine): { ordered: boolean; rest: PdfTextItem[]; textX: number } | null {
  const [first, second] = line.items;
  if (!first || !second) return null;
  const s = first.str.trim();
  const ordered = MARKER_NUMBER_RE.test(s);
  if (!ordered && !MARKER_BULLET_RE.test(s)) return null;
  const gap = second.x - (first.x + first.w);
  if (gap < 1 || gap > 48) return null;
  return { ordered, rest: line.items.slice(1), textX: second.x };
}
const NUMBER_RE = /^\(?\d{1,2}[.)]\s+/;
const END_OF_SENTENCE = /[.!?:;"”')\]]$/;

function weightedMode<T>(entries: [T, number][]): T | undefined {
  const totals = new Map<T, number>();
  for (const [k, w] of entries) totals.set(k, (totals.get(k) || 0) + w);
  let best: T | undefined;
  let max = -1;
  for (const [k, w] of totals) if (w > max) [best, max] = [k, w];
  return best;
}

function lineText(line: PdfLine) {
  return line.items.map((i) => i.str).join(" ").replace(/\s+/g, " ").trim();
}

/**
 * Splits a line into column cells wherever there is a wide horizontal gap — or a
 * narrower one right before a known column start (table cells can sit close together,
 * e.g. a long header cell followed by the next column's header).
 */
function cellsOf(line: PdfLine, columns: number[] = []): PdfTextItem[][] {
  const cells: PdfTextItem[][] = [];
  let prevEnd = -Infinity;
  for (const it of line.items) {
    const gap = it.x - prevEnd;
    const atColumn = gap > Math.max(5, it.size * 0.5) && columns.some((c) => Math.abs(c - it.x) < 1.5);
    if (!cells.length || gap > Math.max(14, it.size * 1.3) || atColumn) cells.push([it]);
    else cells[cells.length - 1].push(it);
    prevEnd = it.x + it.w;
  }
  return cells;
}

function runsOf(items: PdfTextItem[]): Run[] {
  const runs: Run[] = [];
  let prev: PdfTextItem | null = null;
  for (const it of items) {
    let text = it.str.replace(/\s+/g, " ");
    if (prev) {
      const gap = it.x - (prev.x + prev.w);
      const prevText = runs.length ? runs[runs.length - 1].text : "";
      const needsSpace =
        gap > it.size * 0.15 && !/^[\s,.;:!?)\]}”’%]/.test(text) && !/[\s([{“‘/]$/.test(prevText);
      if (needsSpace) text = ` ${text}`;
    }
    runs.push({ text, bold: it.bold, link: it.link });
    prev = it;
  }
  return runs;
}

/** Appends a wrapped line's runs to a block, handling hyphenated line breaks. */
function appendRuns(target: Run[], next: Run[]) {
  if (!next.length) return;
  const last = target[target.length - 1];
  const joinNoSpace = last && /\w-$/.test(last.text) && /^[a-z]/.test(next[0].text.trimStart());
  const first = { ...next[0], text: joinNoSpace ? next[0].text.trimStart() : ` ${next[0].text.trimStart()}` };
  target.push(first, ...next.slice(1));
}

function plain(runs: Run[]) {
  return runs.map((r) => r.text).join("").replace(/\s+/g, " ").trim();
}

function buildBlocks(lines: PdfLine[], warnings: string[]): { blocks: Block[]; bodySize: number } {
  const allItems = lines.flatMap((l) => l.items);
  const bodySize = weightedMode(allItems.map((i) => [Math.round(i.size * 2) / 2, i.str.length] as [number, number])) || 12;
  const bodyFont = weightedMode(allItems.filter((i) => Math.abs(i.size - bodySize) < 0.6 && !i.bold).map((i) => [i.font, i.str.length] as [string, number]));

  // Running headers/footers: the same line (ignoring page numbers) at the top or bottom
  // of two or more pages, e.g. "Article title        Page 3 of 4".
  const pageCount = new Set(lines.map((l) => l.page)).size;
  const edgeKey = (l: PdfLine) => lineText(l).toLowerCase().replace(/\d+/g, "#");
  const repeated = new Set<string>();
  if (pageCount >= 2) {
    const pagesByKey = new Map<string, Set<number>>();
    const byPage = new Map<number, PdfLine[]>();
    for (const l of lines) byPage.set(l.page, [...(byPage.get(l.page) || []), l]);
    for (const [page, pl] of byPage) {
      const edges = pl.length <= 4 ? pl : [...pl.slice(0, 2), ...pl.slice(-2)];
      for (const l of edges) {
        const key = edgeKey(l);
        if (!pagesByKey.has(key)) pagesByKey.set(key, new Set());
        pagesByKey.get(key)!.add(page);
      }
    }
    for (const [key, pages] of pagesByKey) if (key && pages.size >= 2) repeated.add(key);
  }

  // Drop running headers/footers: repeated edge lines, page numbers ("Page 3 of 4",
  // also at the end of a line) and text much smaller than body copy.
  const content = lines.filter((l, idx) => {
    const t = lineText(l);
    if (!t) return false;
    if (repeated.has(edgeKey(l))) return false;
    const lastOnPage = idx === lines.length - 1 || lines[idx + 1].page !== l.page;
    if (lastOnPage && /\bpage\s+\d+\s*(of|\/)\s*\d+$/i.test(t)) return false;
    if (/^(page\s+)?\d+(\s*(of|\/)\s*\d+)?$/i.test(t)) return false;
    return Math.max(...l.items.map((i) => i.size)) >= bodySize * 0.75;
  });

  const bodyLeft = Math.min(...content.filter((l) => Math.abs(l.items[0].size - bodySize) < 0.6).map((l) => l.items[0].x), Infinity);
  const left = Number.isFinite(bodyLeft) ? bodyLeft : 0;

  // Typical line spacing of body text (as a multiple of font size). A paragraph break is
  // a gap clearly larger than that; documents with tight spacing need a lower bar.
  const spacing: [number, number][] = [];
  for (let i = 1; i < content.length; i++) {
    const a = content[i - 1];
    const b = content[i];
    const sz = b.items[0].size;
    if (a.page !== b.page || Math.abs(sz - bodySize) > 0.6 || Math.abs(a.items[0].size - bodySize) > 0.6) continue;
    const ratio = (a.y - b.y) / sz;
    if (ratio >= 1 && ratio <= 2) spacing.push([Math.round(ratio * 20) / 20, 1]);
  }
  const lineRatio = weightedMode(spacing);
  const paraBreakRatio = lineRatio ? Math.min(1.6, lineRatio * 1.18) : 1.6;

  // Column starts per page: x positions (away from the left margin) where text starts
  // on three or more lines. In body text such repeated positions are rare; in tables
  // every row has them.
  const columnsByPage = new Map<number, number[]>();
  {
    const counts = new Map<string, number>();
    for (const l of content) {
      const seen = new Set<number>();
      for (const it of l.items) {
        const x = Math.round(it.x);
        if (x - left < 20 || seen.has(x)) continue;
        seen.add(x);
        counts.set(`${l.page}:${x}`, (counts.get(`${l.page}:${x}`) || 0) + 1);
      }
    }
    for (const [key, n] of counts) {
      if (n < 3) continue;
      const [page, x] = key.split(":").map(Number);
      columnsByPage.set(page, [...(columnsByPage.get(page) || []), x]);
    }
  }

  const blocks: Block[] = [];
  let prevLine: { page: number; y: number; size: number } | null = null;

  for (const line of content) {
    const size = Math.max(...line.items.map((i) => i.size));
    const text = lineText(line);
    const x = line.items[0].x;
    const gap = prevLine && prevLine.page === line.page ? prevLine.y - line.y : null;
    const cur = blocks[blocks.length - 1];
    // List item whose marker is a separate glyph ("•" / "1." then the text). Checked
    // before headings: a Symbol-font bullet must not make the line look like a heading.
    const marker = leadingMarker(line);
    if (marker && Math.max(...marker.rest.map((i) => i.size)) < bodySize * 1.2) {
      blocks.push({ type: "item", ordered: marker.ordered, runs: runsOf(marker.rest), x, textX: marker.textX, page: line.page, y: line.y, size });
      prevLine = { page: line.page, y: line.y, size };
      continue;
    }

    const allBold = line.items.every((i) => i.bold);
    const headingFont = line.items[0].font !== bodyFont && !line.items[0].bold;

    // Headings by size (or a distinct heading font slightly larger than body text).
    let level: 0 | 1 | 2 | 3 = 0;
    if (size >= bodySize * 1.6) level = 1;
    else if (size >= bodySize * 1.2) level = 2;
    else if (size > bodySize * 1.04 && (headingFont || allBold)) level = 3;

    if (level) {
      const continues =
        cur?.type === "heading" && cur.level === level && cur.page === line.page && gap !== null && gap < size * 1.6;
      if (continues) appendRuns(cur.runs, runsOf(line.items));
      else blocks.push({ type: "heading", level, runs: runsOf(line.items), size, page: line.page, y: line.y });
      prevLine = { page: line.page, y: line.y, size };
      continue;
    }

    // Tables: two or more aligned columns on one line. Inside a table, a line can also
    // hold a single cell: wrapped cell text, or cells that are vertically centred in a
    // taller row (so they sit on a different baseline from their neighbours).
    const cells = cellsOf(line, columnsByPage.get(line.page));
    const table = cur?.type === "table" && cur.page === line.page && gap !== null ? cur : null;
    const tol = cells.length >= 2 ? 8 : 3;
    const fitsTable =
      !!table &&
      cells.every((c) => table.cols.some((col) => Math.abs(col - c[0].x) < tol)) &&
      (cells.length >= 2 || (Math.abs(size - table.size) < 0.6 && gap! < size * 2.6));
    if (cells.length >= 2 || fitsTable) {
      const xs = cells.map((c) => c[0].x);
      if (fitsTable && table) {
        const row: Run[][] = table.cols.map(() => []);
        for (const c of cells) row[table.cols.findIndex((col) => Math.abs(col - c[0].x) < tol)] = runsOf(c);
        // Rows are separated by cell padding (a larger gap). A tight gap continues the
        // current row, unless this line is a full row and the current one is complete.
        const last = table.rows[table.rows.length - 1];
        const lastComplete = last.every((c) => c.length > 0);
        const newRow = gap! >= size * 1.6 || (cells.length === table.cols.length && lastComplete);
        if (newRow) table.rows.push(row);
        else row.forEach((r, i) => r.length && appendRuns(last[i], r));
      } else {
        blocks.push({ type: "table", cols: xs, rows: [cells.map((c) => runsOf(c))], page: line.page, y: line.y, size });
      }
      prevLine = { page: line.page, y: line.y, size };
      continue;
    }

    // Body text: paragraphs and list items.
    const indented = x - left > 8;
    const bulletChar = BULLET_RE.test(text);
    const numbered = NUMBER_RE.test(text);
    const paraBreak = gap === null ? false : gap > size * paraBreakRatio;
    const pageBreak = prevLine !== null && prevLine.page !== line.page;

    const sameColumn =
      cur &&
      (cur.type === "para" || cur.type === "item") &&
      (Math.abs(cur.x - x) < 6 || (cur.type === "item" && Math.abs(cur.textX - x) < 6));
    // Front matter: a "Label:" line always starts a new field, and a keyword/tag list
    // ends where prose starts (the intro can follow the tags with no gap at all).
    const startsMeta = META_RE.test(text);
    const inMetaList = cur?.type === "para" && META_LIST_RE.test(plain(cur.runs));
    const looksLikeProse = text.split(",").some((seg) => seg.trim().split(/\s+/).length > 5);
    const canContinue =
      cur &&
      (cur.type === "para" || cur.type === "item") &&
      sameColumn &&
      !startsMeta &&
      !(inMetaList && looksLikeProse) &&
      !bulletChar &&
      !(numbered && indented) &&
      (pageBreak ? !END_OF_SENTENCE.test(plain(cur.runs)) : !paraBreak);

    if (canContinue && (cur.type === "para" || cur.type === "item")) {
      appendRuns(cur.runs, runsOf(line.items));
    } else if (indented && !bulletChar && !numbered) {
      // Quote: keeps its own line breaks (a sign-off and the name below it) and
      // paragraph gaps; wrapped lines (not ending in punctuation) are joined.
      const runs = runsOf(line.items);
      const sameQuote =
        cur?.type === "quote" && cur.page === line.page && Math.abs(cur.x - x) < 6 && gap !== null && gap < size * 2.6;
      if (sameQuote && cur.type === "quote") {
        const para = cur.paras[cur.paras.length - 1];
        const lastLine = para[para.length - 1];
        if (paraBreak) cur.paras.push([runs]);
        else if (/[.!?,:;"”')\]]$/.test(plain(lastLine))) para.push(runs);
        else appendRuns(lastLine, runs);
      } else blocks.push({ type: "quote", paras: [[runs]], x, page: line.page, y: line.y, size });
    } else if (bulletChar || (indented && numbered)) {
      const items = [...line.items];
      // Strip a leading bullet/number glyph from the first item.
      const markerRe = bulletChar ? BULLET_RE : numbered ? NUMBER_RE : null;
      if (markerRe) {
        const first = { ...items[0], str: items[0].str.replace(markerRe, "") };
        if (first.str.trim()) items[0] = first;
        else items.shift();
        // "1." can be its own text item followed by the item text.
        if (items[0] && markerRe === NUMBER_RE && /^\s*$/.test(items[0].str)) items.shift();
      }
      blocks.push({ type: "item", ordered: numbered, runs: runsOf(items), x, textX: items[0]?.x ?? x, page: line.page, y: line.y, size });
    } else {
      blocks.push({ type: "para", runs: runsOf(line.items), x, page: line.page, y: line.y, size });
    }
    prevLine = { page: line.page, y: line.y, size };
  }

  // Indented text is usually a list whose bullets are drawn as shapes (not text). Keep
  // it as a quote only when it reads like one: it opens with a quotation mark, or has a
  // sign-off line ("Kind regards,") directly above another line. Otherwise: one list
  // item per paragraph.
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    if (b.type !== "quote") continue;
    const quoteLike = b.paras.some(
      (para) =>
        /^["“‘']/.test(plain(para[0])) ||
        para.some((l, k) => k < para.length - 1 && /,$/.test(plain(l)) && plain(l).split(/\s+/).length <= 4)
    );
    if (quoteLike) continue;
    const items: Block[] = b.paras.map((para) => {
      const runs: Run[] = [...para[0]];
      for (const l of para.slice(1)) appendRuns(runs, l);
      return { type: "item", ordered: false, runs, x: b.x, textX: b.x, page: b.page, y: b.y, size: b.size };
    });
    blocks.splice(i, 1, ...items);
    i += items.length - 1;
  }

  if (!content.length) warnings.push("No selectable text was found. Scanned PDFs (images of text) can't be imported.");
  return { blocks, bodySize };
}

// ─── 3. Blocks → markdown ───────────────────────────────────────────────────────

function normalizeUrl(url: string): string {
  try {
    const u = new URL(url);
    if (/^(www\.)?sigsignature\.com$/i.test(u.hostname)) return `${u.pathname}${u.search}${u.hash}` || "/";
    return u.toString();
  } catch {
    return url;
  }
}

function toMarkdown(runs: Run[], opts: { bold?: boolean } = {}): string {
  const allowBold = opts.bold !== false;
  // Merge neighbouring runs with the same formatting.
  const merged: Run[] = [];
  for (const r of runs) {
    const last = merged[merged.length - 1];
    const bold = allowBold && r.bold;
    if (last && last.bold === bold && last.link === r.link) last.text += r.text;
    else merged.push({ text: r.text, bold, link: r.link });
  }
  return merged
    .map((r) => {
      const lead = r.text.match(/^\s*/)![0] ? " " : "";
      const trail = r.text.match(/\s*$/)![0] ? " " : "";
      const core = r.text.trim().replace(/\*\*/g, "");
      if (!core) return r.text ? " " : "";
      if (r.link) return `${lead}[${core.replace(/[[\]]/g, "")}](${normalizeUrl(r.link).replace(/\)/g, "%29")})${trail}`;
      if (r.bold) {
        // Keep trailing punctuation outside the bold markers ("**Fields:**" stays as is).
        return `${lead}**${core}**${trail}`;
      }
      return `${lead}${core}${trail}`;
    })
    .join("")
    .replace(/\s+/g, " ")
    .trim();
}

const META_LABELS: Record<string, keyof PdfBlogImport | "focus" | "keywords"> = {
  "meta title": "metaTitle",
  "seo title": "metaTitle",
  "title tag": "metaTitle",
  "meta description": "metaDescription",
  "seo description": "metaDescription",
  "url slug": "slug",
  slug: "slug",
  url: "slug",
  "focus keyword": "focus",
  "primary keyword": "focus",
  "supporting keywords": "keywords",
  "secondary keywords": "keywords",
  keywords: "keywords",
  tags: "keywords",
  category: "category",
  excerpt: "description",
  summary: "description",
  author: "authorName",
  "author role": "authorRole",
};
const META_LIST_RE = /^(supporting keywords|secondary keywords|keywords|tags)\s*(\([^)]*\))?\s*:/i;
const META_RE = new RegExp(`^(${Object.keys(META_LABELS).sort((a, b) => b.length - a.length).join("|")})\\s*(\\([^)]*\\))?\\s*:\\s*(.*)$`, "i");

const TOC_RE = /^(in this (article|post|guide)|table of contents|contents|on this page)$/i;
const FAQ_RE = /^(frequently\s*asked\s*questions|faqs?)$/i;
const IMAGE_RE = /^\[\s*(image|img|figure|graphic)\s*:\s*([\s\S]*?)\]?$/i;

function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/^.*\/blog\//, "")
    .replace(/^\/+|\/+$/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 120);
}

export function parseBlogFromLines(lines: PdfLine[], fileName = "document.pdf"): PdfBlogImport {
  const warnings: string[] = [];
  const { blocks } = buildBlocks(lines, warnings);
  const result: PdfBlogImport = {
    title: "",
    slug: "",
    description: "",
    metaTitle: "",
    metaDescription: "",
    tags: [],
    category: "",
    authorName: "",
    authorRole: "",
    content: "",
    stats: { sections: 0, tables: 0, links: 0, lists: 0, faqs: 0 },
    images: [],
    warnings,
  };

  // Title: the first top-level heading (else the largest heading, else the file name).
  const titleIdx = blocks.findIndex((b) => b.type === "heading" && b.level === 1);
  if (titleIdx >= 0) {
    const titleBlock = blocks[titleIdx];
    if (titleBlock.type === "heading") result.title = plain(titleBlock.runs);
    blocks.splice(titleIdx, 1);
  } else {
    const firstHeading = blocks.find((b) => b.type === "heading");
    result.title = firstHeading ? plain(firstHeading.runs) : fileName.replace(/\.pdf$/i, "").replace(/[_-]+/g, " ");
    if (firstHeading) blocks.splice(blocks.indexOf(firstHeading), 1);
  }

  // Front matter: "Label: value" lines before the first section heading.
  const firstSection = blocks.findIndex((b) => b.type === "heading");
  const frontEnd = firstSection === -1 ? blocks.length : firstSection;
  let focus = "";
  let keywords: string[] = [];
  for (let i = 0; i < frontEnd; i++) {
    const b = blocks[i];
    if (b.type !== "para") continue;
    const m = plain(b.runs).match(META_RE);
    if (!m) continue;
    const key = META_LABELS[m[1].toLowerCase()];
    const value = m[3].trim();
    if (key === "focus") focus = value;
    else if (key === "keywords") keywords = keywords.concat(value.split(/[,;|]/));
    else if (key === "slug") result.slug = slugify(value);
    else if (key) (result[key] as string) = value;
    blocks.splice(i, 1);
    i--;
  }
  result.tags = Array.from(
    new Set([focus, ...keywords].map((t) => t.trim().toLowerCase().replace(/^#/, "").slice(0, 40)).filter(Boolean))
  ).slice(0, 15);

  // Image placeholders: "[Image: file.webp | Alt text: … | Format: …]".
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    if (b.type !== "para") continue;
    const m = plain(b.runs).match(IMAGE_RE);
    if (!m) continue;
    const parts = m[2].split("|").map((s) => s.trim());
    const alt = parts.find((p) => /^alt( text)?\s*:/i.test(p))?.replace(/^alt( text)?\s*:\s*/i, "") || "";
    result.images.push({ file: parts[0] || "image", alt });
    blocks.splice(i, 1);
    i--;
  }

  // Drop a manual table of contents — the blog page builds its own from the headings.
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    // Either a heading or a stand-alone (usually bold) line such as "In this Article".
    if ((b.type === "heading" || b.type === "para") && TOC_RE.test(plain(b.runs))) {
      let j = i + 1;
      const isTocEntry = (blk: Block) => blk.type === "item" || (blk.type === "para" && plain(blk.runs).length < 90);
      while (j < blocks.length && isTocEntry(blocks[j])) j++;
      blocks.splice(i, j - i);
      break;
    }
  }

  // Serialize.
  const out: string[] = [];
  let inFaq = false;
  let prevType: Block["type"] | null = null;
  for (const b of blocks) {
    if (b.type === "heading") {
      const text = toMarkdown(b.runs, { bold: false });
      if (b.level <= 2) {
        inFaq = FAQ_RE.test(plain(b.runs));
        out.push(inFaq ? "## Frequently Asked Questions" : `## ${text}`);
        if (!inFaq) result.stats.sections++;
      } else {
        out.push(`### ${text}`);
        if (inFaq) result.stats.faqs++;
      }
    } else if (b.type === "table") {
      const rows = b.rows.map((r) => r.map((cell) => toMarkdown(cell).replace(/\|/g, "\\|") || " "));
      const width = Math.max(...rows.map((r) => r.length));
      const fmt = (r: string[]) => `| ${Array.from({ length: width }, (_, k) => r[k] ?? " ").join(" | ")} |`;
      out.push([fmt(rows[0]), `| ${Array.from({ length: width }, () => "---").join(" | ")} |`, ...rows.slice(1).map(fmt)].join("\n"));
      result.stats.tables++;
    } else if (b.type === "quote") {
      out.push(b.paras.map((para) => para.map((l) => `> ${toMarkdown(l)}`).join("\n")).join("\n>\n"));
    } else if (b.type === "item") {
      const line = `${b.ordered ? "1." : "-"} ${toMarkdown(b.runs)}`;
      // Consecutive items form one list; a new list needs a blank line before it.
      if (prevType === "item") out[out.length - 1] += `\n${line}`;
      else {
        out.push(line);
        result.stats.lists++;
      }
    } else {
      // FAQ: "**Question?** Answer…" paragraphs become "### Question?" + answer.
      const md = toMarkdown(b.runs);
      const q = inFaq ? md.match(/^\*\*(.+?\?)\*\*\s*(.*)$/) : null;
      if (q) {
        out.push(`### ${q[1].trim()}`);
        if (q[2]) out.push(q[2]);
        result.stats.faqs++;
      } else out.push(md);
    }
    prevType = b.type;
  }

  // A closing paragraph after the last FAQ answer is the article's conclusion, not part of
  // that answer (the blog page turns everything under the FAQ heading into Q&A pairs).
  // Keep the first paragraph as the answer and move the rest above the FAQ section.
  const faqStart = out.indexOf("## Frequently Asked Questions");
  if (faqStart !== -1) {
    let faqEnd = out.findIndex((s, k) => k > faqStart && s.startsWith("## "));
    if (faqEnd === -1) faqEnd = out.length;
    let lastQ = -1;
    for (let k = faqStart + 1; k < faqEnd; k++) if (out[k].startsWith("### ")) lastQ = k;
    if (lastQ !== -1 && faqEnd - lastQ > 2) {
      const tail = out.splice(lastQ + 2, faqEnd - lastQ - 2);
      out.splice(faqStart, 0, ...tail);
    }
  }

  result.content = out.join("\n\n").replace(/\n{3,}/g, "\n\n").trim();
  result.stats.links = (result.content.match(/\]\(/g) || []).length;
  if (!result.description && result.metaDescription) result.description = result.metaDescription;
  if (result.description.length > 400) result.description = `${result.description.slice(0, 397).trimEnd()}…`;
  if (!result.slug && result.title) result.slug = slugify(result.title);
  if (result.metaTitle.length > 70) warnings.push(`Meta title is ${result.metaTitle.length} characters (limit 70) — shorten it before publishing.`);
  if (result.metaDescription.length > 170) warnings.push(`Meta description is ${result.metaDescription.length} characters (limit 170) — shorten it before publishing.`);
  return result;
}
