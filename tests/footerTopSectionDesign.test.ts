import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

describe("Footer Top Section Redesign & Exact Design Match", () => {
  const footerPath = path.join(__dirname, "../src/components/landing/Footer.tsx");
  const content = fs.readFileSync(footerPath, "utf-8");

  test("verifies official logo, branding and tagline in top-left column", () => {
    assert.ok(content.includes('src="/logo.svg"'), "Must render official logo.svg");
    assert.ok(content.includes("Sig Signature"), "Must render Sig Signature brand text");
    assert.ok(
      content.includes("font-heading text-2xl font-semibold text-[#022977] 3xl:text-3xl"),
      "Must match font styling of previous footer (font-heading text-2xl font-semibold text-[#022977] 3xl:text-3xl)"
    );
    assert.ok(
      content.includes(
        "Professional email signatures ensure every email reflects a consistent and professional brand identity."
      ),
      "Must render official tagline below logo"
    );
  });

  test("verifies desktop 4-column layout structure with official blue headings", () => {
    // 4 Columns: Brand, Products, Company, Email Signature Tools
    assert.ok(
      content.includes("md:flex") || content.includes("md:grid"),
      "Must use responsive flex or grid for desktop/tablet"
    );
    assert.ok(
      content.includes("text-cta-gradient") && content.includes("from-[#245FD4] to-[#022977]"),
      "Must use gradient blue color for column headings"
    );

    // Headings
    assert.ok(content.includes("Products"), "Must include Products heading");
    assert.ok(content.includes("Company"), "Must include Company heading");
    assert.ok(content.includes("Email Signature Tools"), "Must include Email Signature Tools heading");
  });

  test("verifies authentication logic for Dashboard/Design vs Login/Sign Up", () => {
    assert.ok(content.includes("isAuthenticated ?"), "Must conditionally check authentication state");
    assert.ok(content.includes('href="/dashboard"'), "Must render Dashboard link when authenticated");
    assert.ok(content.includes('href="/design-studio"'), "Must render Design Studio link when authenticated");
    assert.ok(content.includes('href="/login"'), "Must render Login link when not authenticated");
    assert.ok(content.includes('href="/signup"'), "Must render Sign Up link when not authenticated");
  });

  test("verifies mobile layout (< md) includes 2-column group and chevron tool rows", () => {
    // Mobile 2-column grid for Products and Company
    assert.ok(content.includes("grid grid-cols-2 gap-x-5 gap-y-7"), "Must render Products and Company in a two-column grid on mobile");

    // Email Signature Tools chevron list with dividers
    assert.ok(content.includes("divide-y divide-slate-100"), "Must render dividers on mobile tool list");
    assert.ok(content.includes("M9 5l7 7-7 7"), "Must render right chevron SVG arrows on mobile tool rows");

    // Links present in tools list
    assert.ok(content.includes('href="/gmail-signature-generator"'), "Must include Gmail link");
    assert.ok(content.includes('href="/outlook-signature-generator"'), "Must include Outlook link");
    assert.ok(content.includes('href="/apple-mail-signature-generator"'), "Must include Apple Mail link");
  });

  test("verifies tight vertical spacing without excess top/bottom gaps", () => {
    // Check that top padding is compact (pt-8)
    assert.ok(content.includes("pt-8 sm:pt-10"), "Footer top padding must be compact (pt-8 sm:pt-10)");
    // Check that excess vertical padding is not present
    assert.ok(!content.includes("pt-16"), "Footer should not have excess pt-16");
    assert.ok(!content.includes("pt-20"), "Footer should not have excess pt-20");
  });
});
