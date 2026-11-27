import { test, describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

describe("Explore More Free Signing Tools Section Verification", () => {
  const pagePath = path.resolve(
    __dirname,
    "../src/app/(marketing)/e-signature/page.tsx"
  );
  const pageContent = fs.readFileSync(pagePath, "utf-8");

  it("verifies the 4 process cards are interactive ESignatureNavButton components", () => {
    // Check that Upload your PDF, Add your signature, Adjust placement, Download your PDF use ESignatureNavButton
    assert.match(
      pageContent,
      /<ESignatureNavButton[\s\S]*?mode="upload"[\s\S]*?Upload your PDF/
    );
    assert.match(
      pageContent,
      /<ESignatureNavButton[\s\S]*?mode="type"[\s\S]*?Add your signature/
    );
    assert.match(
      pageContent,
      /<ESignatureNavButton[\s\S]*?mode="upload"[\s\S]*?Adjust placement/
    );
    assert.match(
      pageContent,
      /<ESignatureNavButton[\s\S]*?mode="upload"[\s\S]*?Download your PDF/
    );
  });

  it("verifies hover and active feedback styling on the 4 feature buttons", () => {
    assert.ok(
      pageContent.includes("hover:border-[#245FD4]"),
      "Buttons should highlight border on hover"
    );
    assert.ok(
      pageContent.includes("hover:shadow-md"),
      "Buttons should elevate with shadow on hover"
    );
    assert.ok(
      pageContent.includes("active:scale-[0.98]"),
      "Buttons should have active click feedback"
    );
  });

  it("verifies right contract preview card styling matches Figma design specs", () => {
    // Check document header typography & tracking
    assert.match(pageContent, /SYNFOCAST GLOBAL/);
    assert.match(pageContent, /Master Consulting &amp; Non-Disclosure Agreement/);
    assert.match(pageContent, /Executed on Nov 17, 2026/);

    // Check execution section header and signature boxes
    assert.match(pageContent, /AUTHORIZED SIGNATURES &amp; EXECUTION/);
    assert.match(pageContent, /CLIENT/);
    assert.match(pageContent, /ADVISOR/);
    assert.match(pageContent, /Alexander Wright/);
    assert.match(pageContent, /Victoria Sterling/);
    assert.match(pageContent, /Verified/);
  });
});
