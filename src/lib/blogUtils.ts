import type { BlogPost } from "@/lib/blogData";

export interface BlogFaqItem {
  question: string;
  answer: string;
}

export interface BlogHeading {
  id: string;
  text: string;
}

const FAQ_HEADING = "## Frequently Asked Questions";

/** Turns heading text into a stable anchor id. */
export function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .replace(/`|\*\*/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Removes markdown syntax so text can be used in JSON-LD and plain labels. */
export function stripInlineMarkdown(text: string): string {
  return text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/`([^`]+)`/g, "$1")
    .trim();
}

/** Removes editorial metadata headers and fenced source examples from article bodies. */
export function cleanBlogMarkdown(markdown: string): string {
  return markdown
    .replace(/^[ \t]*>[ \t]*\*\*Category:\*\*[\s\S]*?^[ \t]*---[ \t]*$/gim, "")
    .replace(/^[ \t]*```[^\n]*\n[\s\S]*?^[ \t]*```[ \t]*$/gm, "")
    .replace(/^[ \t]*<table\b[\s\S]*?<\/table>[ \t]*$/gim, "");
}

/**
 * Splits the "## Frequently Asked Questions" block out of the article markdown.
 * Returns the markdown without the FAQ block plus the parsed questions.
 * Posts without a FAQ block return an empty faqs array and the same markdown.
 */
export function splitFaqFromMarkdown(markdown: string): {
  body: string;
  faqs: BlogFaqItem[];
} {
  const lines = markdown.split("\n");
  const start = lines.findIndex((line) => line.trim() === FAQ_HEADING);
  if (start === -1) return { body: markdown, faqs: [] };

  let end = lines.length;
  for (let i = start + 1; i < lines.length; i++) {
    const t = lines[i].trim();
    if (t.startsWith("## ")) {
      end = i;
      break;
    }
  }

  const faqLines = lines.slice(start + 1, end);
  const faqs: BlogFaqItem[] = [];
  let current: { question: string; answer: string[] } | null = null;

  for (const raw of faqLines) {
    const t = raw.trim();
    if (t.startsWith("### ")) {
      if (current) faqs.push(finishFaq(current));
      current = { question: t.slice(4).trim().replace(/^Q:\s*/i, ""), answer: [] };
    } else if (current && t !== "---") {
      current.answer.push(raw);
    }
  }
  if (current) faqs.push(finishFaq(current));

  const body = [...lines.slice(0, start), ...lines.slice(end)].join("\n");
  return { body, faqs: faqs.filter((f) => f.question && f.answer) };
}

function finishFaq(item: { question: string; answer: string[] }): BlogFaqItem {
  return {
    question: stripInlineMarkdown(item.question),
    answer: stripInlineMarkdown(item.answer.join(" ").replace(/\s+/g, " ").trim())
      .replace(/^(?:A|Answer):\s*/i, "")
      .trim(),
  };
}

/** Level two headings used for the "In this Article" list. */
export function extractHeadings(markdown: string): BlogHeading[] {
  const headings: BlogHeading[] = [];
  let inCode = false;
  for (const raw of markdown.split("\n")) {
    const line = raw.trim();
    if (line.startsWith("```")) {
      inCode = !inCode;
      continue;
    }
    if (inCode) continue;
    if (line.startsWith("## ")) {
      const text = stripInlineMarkdown(line.slice(3));
      headings.push({ id: slugifyHeading(text), text });
    }
  }
  return headings;
}

const TAGS_BY_CATEGORY: Record<BlogPost["category"], string[]> = {
  "Signature design": ["EmailSignature", "EmailDesign", "ProfessionalEmail", "Branding"],
  "Brand consistency": ["EmailSignature", "Branding", "BrandConsistency", "ProfessionalEmail"],
  "HTML & compatibility": ["EmailSignature", "HTMLEmail", "EmailDesign", "Outlook", "Gmail"],
  "Team workflows": ["EmailSignature", "TeamSignatures", "ProfessionalEmail", "EmailTips"],
  "Email marketing": ["EmailSignature", "EmailMarketing", "EmailDeliverability", "EmailTips"],
};

/** Uses post.tags when present, otherwise falls back to tags for the category. */
export function getPostTags(post: BlogPost & { tags?: string[] }): string[] {
  return post.tags && post.tags.length > 0 ? post.tags : TAGS_BY_CATEGORY[post.category] ?? [];
}
