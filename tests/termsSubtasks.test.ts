import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

describe("Terms Page Polish & ClickUp Subtasks Verification", () => {
  const filePath = path.join(
    process.cwd(),
    "src/app/(marketing)/terms/page.tsx"
  );
  const content = fs.readFileSync(filePath, "utf-8");

  test("z8tvbhy7d8: Section Numbers Font Color Mismatch and Vertical Alignment Polish", () => {
    // Number uses brand navy blue text-[#022977] and bold font weight
    assert.match(
      content,
      /font-heading text-2xl sm:text-3xl lg:text-\[32px\] font-bold text-\[#022977\] pt-0\.5 sm:pt-1/
    );
    // Dark charcoal text color is replaced on section numbers
    assert.doesNotMatch(
      content,
      /font-heading text-2xl sm:text-3xl lg:text-\[32px\] font-semibold text-\[#101828\]/
    );
  });

  test("z8tvbhy7d9: Paragraph Text Container Prematurely Constrained to Half Page Width", () => {
    // Artificial max-w-4xl constraint should be removed so text spans naturally
    assert.doesNotMatch(content, /mt-3 max-w-4xl text-sm/);
    assert.match(content, /font-body mt-3 w-full text-sm sm:text-base leading-relaxed text-\[#5A5A5A\]/);
  });

  test("z8tvbhy7da: Terms Page CTA Banner Heading and Body Typography Mismatch", () => {
    // Clean semi-bold font weight with normal tracking (eliminating cramped tracking-tight)
    assert.match(
      content,
      /font-heading text-2xl sm:text-3xl lg:text-\[38px\] font-semibold text-white tracking-normal leading-snug/
    );
    // Supporting body copy typography balanced
    assert.match(
      content,
      /font-body mt-3 text-sm sm:text-base text-white\/85 max-w-xl mx-auto leading-relaxed/
    );
    // Helper notice subtle opacity polish
    assert.match(content, /font-body mt-4 text-xs sm:text-sm text-white\/70/);
  });
});
