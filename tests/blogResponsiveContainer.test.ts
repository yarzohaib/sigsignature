import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

describe("Blog Page Container Responsive Scaling Across All Screen Sizes", () => {
  const root = path.join(__dirname, "..");

  test("verifies Navbar does not artificially contract on /blog", () => {
    const navbarPath = path.join(root, "src/components/landing/Navbar.tsx");
    const navbarContent = fs.readFileSync(navbarPath, "utf-8");
    assert.doesNotMatch(
      navbarContent,
      /pathname\.startsWith\("\/blog"\)\s*\?\s*"max-w-\[1288px\]"/,
      "Navbar must not contract to 1288px on /blog"
    );
    assert.ok(
      navbarContent.includes("max-w-[1440px] xl:px-12 2xl:max-w-[1536px] 3xl:max-w-[1720px]"),
      "Navbar must use standard wide container"
    );
  });

  test("verifies Blog index page uses standard responsive container (1440px / 1536px / 1720px)", () => {
    const blogPath = path.join(root, "src/app/(marketing)/blog/page.tsx");
    const blogContent = fs.readFileSync(blogPath, "utf-8");
    assert.doesNotMatch(
      blogContent,
      /max-w-\[1288px\]/,
      "Blog index page must not use 1288px container"
    );
    assert.ok(
      blogContent.includes("max-w-[1440px] px-4 sm:px-6 lg:px-8 xl:px-12 2xl:max-w-[1536px] 3xl:max-w-[1720px]"),
      "Blog hero and CTA banner must use standardized responsive container"
    );
  });

  test("verifies BlogListSection uses standard responsive container matching Team page and Navbar", () => {
    const blogListPath = path.join(root, "src/components/blog/BlogListSection.tsx");
    const blogListContent = fs.readFileSync(blogListPath, "utf-8");
    assert.doesNotMatch(
      blogListContent,
      /max-w-\[1288px\]/,
      "BlogListSection must not be constrained to 1288px"
    );
    assert.ok(
      blogListContent.includes("max-w-[1440px] px-4 sm:px-6 lg:px-8 xl:px-12 2xl:max-w-[1536px] 3xl:max-w-[1720px]"),
      "BlogListSection must use standardized responsive container"
    );
  });

  test("verifies Blog slug detail page uses standard responsive container for related stories and CTA", () => {
    const slugPath = path.join(root, "src/app/(marketing)/blog/[slug]/page.tsx");
    const slugContent = fs.readFileSync(slugPath, "utf-8");
    assert.doesNotMatch(
      slugContent,
      /max-w-\[1288px\]/,
      "Blog slug page must not use 1288px container for related stories or CTA banner"
    );
    assert.ok(
      slugContent.includes("max-w-[1440px] px-4 sm:px-6 lg:px-8 xl:px-12 2xl:max-w-[1536px] 3xl:max-w-[1720px]"),
      "Blog slug page must use standardized responsive container for related stories"
    );
  });
});
