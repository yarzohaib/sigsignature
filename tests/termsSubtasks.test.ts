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

  test("z8tvbhy7da: The contact banner points readers to support", () => {
    assert.match(
      content,
      /font-heading text-2xl sm:text-3xl lg:text-\[38px\] font-semibold text-white tracking-normal leading-snug/
    );
    assert.match(content, /href="\/contact"[\s\S]*?Contact our team/);
  });

  test("The terms provide dates and link to the PDF signer, privacy policy and account controls", () => {
    assert.match(content, /<dt[^>]*>Effective<\/dt>/);
    assert.match(content, /<dt[^>]*>Last updated<\/dt>/);
    assert.equal(content.match(/<time dateTime=\{termsDate\}/g)?.length, 2);

    for (const href of ["/e-signature#upload", "/privacy", "/settings#data-privacy", "/pricing"]) {
      assert.ok(content.includes(`href="${href}"`), `Missing link to ${href}`);
    }
  });
});
