import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

describe("404 Page Logo Brand Styling (z8tvbhy799)", () => {
  const notFoundPath = path.join(process.cwd(), "src/app/not-found.tsx");
  const notFoundContent = fs.readFileSync(notFoundPath, "utf-8");

  test("renders unified brand navy color text without split color", () => {
    // Should not split "Sig" and "Signature" into two different color spans
    assert.doesNotMatch(notFoundContent, /Sig <span className="text-\[#245FD4\]">Signature<\/span>/);
    // Should use the unified font-semibold text-[#022977] matching the global Navbar
    assert.match(
      notFoundContent,
      /<span className="font-heading text-lg font-semibold sm:text-xl text-\[#022977\]">\s*Sig Signature\s*<\/span>/
    );
  });
});
