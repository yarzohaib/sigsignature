import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

describe("Cookie Page Polish & ClickUp Subtasks Verification", () => {
  const filePath = path.join(
    process.cwd(),
    "src/app/(marketing)/cookies/page.tsx"
  );
  const content = fs.readFileSync(filePath, "utf-8");

  test("z8tvbhy79a: Replace inline plain text message with theme-aligned toast notification on save", () => {
    // Must import toast
    assert.match(content, /import\s+\{\s*toast\s*\}\s+from\s+["']@\/lib\/toast["']/);
    // Must call toast.success on save
    assert.match(content, /toast\.success\(\s*["']Preferences saved!["']\s*\)/);
    // Inline text indicator should be removed
    assert.doesNotMatch(content, /\{savedFeedback &&/);
  });

  test("z8tvbhy79b: Redesign category toggle pills into design system toggle switches", () => {
    // Essential has an 'Always on' badge with an icon
    assert.match(content, /<span>Always on<\/span>/);
    // Preferences and Analytics use interactive role="switch" buttons with animated knobs
    assert.match(content, /role="switch"/);
    assert.match(content, /preferencesEnabled \? "bg-\[#245FD4\]" : "bg-slate-200"/);
    assert.match(content, /analyticsEnabled \? "bg-\[#245FD4\]" : "bg-slate-200"/);
    assert.match(content, /translate-x-5/);
  });

  test("z8tvbhy79t: Fix inconsistent top and bottom spacing in cookie settings card and section", () => {
    // Symmetrical section padding
    assert.match(content, /section className="py-8 sm:py-10 lg:py-12"/);
    // Symmetrical card padding
    assert.match(content, /p-6 sm:p-8 lg:p-9/);
    assert.match(content, /pb-6 sm:pb-7 border-b border-slate-100/);
  });

  test("z8tvbhy7b7: Replace enclosed table card box with open layout and clean horizontal row separator lines", () => {
    // Table is an open table with overflow-x-auto, no enclosing card borders or drop shadow container
    assert.doesNotMatch(content, /rounded-2xl border border-slate-200\/90 bg-white shadow-xs/);
    assert.match(content, /divide-y divide-slate-100 border-b border-slate-100/);
  });

  test("z8tvbhy7b8: Header bar palette background color matches design", () => {
    // Header uses bg-[#F8FAFC]
    assert.match(content, /<tr className="bg-\[#F8FAFC\]">/);
  });

  test("z8tvbhy7b9: Category numbers and titles brand navy typography and color polish", () => {
    // Category numbers and titles use brand navy text and bold font weight
    assert.match(
      content,
      /text-sm sm:text-\[15px\] font-bold text-\[#022977\] tracking-tight/
    );
  });

  test("z8tvbhy7cx: Replace 4 isolated rounded cards with 2x2 grid cross-separator lines layout", () => {
    // 2x2 grid divided by cross separator lines
    assert.match(
      content,
      /grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200\/80 border-y border-slate-200\/80/
    );
    // No isolated cards with rounded-3xl and shadows in the 4 grid section
    assert.doesNotMatch(content, /grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8/);
  });

  test("z8tvbhy7cy: Heading and body typography aligned on bottom CTA banner", () => {
    // Semi-bold heading with normal tracking
    assert.match(
      content,
      /font-heading text-2xl sm:text-3xl lg:text-\[38px\] font-semibold text-white tracking-normal leading-snug/
    );
    // Balanced body text
    assert.match(content, /text-white\/85 max-w-xl mx-auto leading-relaxed/);
  });
});
