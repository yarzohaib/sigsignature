import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { BLOG_POSTS } from "../src/lib/blogData";

describe("New Blogs Package, Pagination & Lazy Loading Verification", () => {
  const root = path.join(__dirname, "..");

  const newSlugs = [
    "why-one-line-email-replies-trigger-spam",
    "never-host-email-signature-images-on-website-domain",
    "url-shorteners-destroy-email-deliverability",
    "mobile-first-email-signatures-iphone-android",
    "centralized-employee-email-signature-governance",
    "dynamic-email-signature-marketing-banners",
    "vcard-qr-code-email-signatures",
    "why-svg-breaks-in-outlook-retina-png-fix",
    "b2b-email-signature-legal-disclaimers-guide",
    "email-signatures-for-fractional-executives-consultants",
  ];

  test("verifies all 10 new blogs are added to BLOG_POSTS", () => {
    assert.strictEqual(BLOG_POSTS.length, 18, "Should have 18 total blog posts (10 new + 8 existing)");

    for (const slug of newSlugs) {
      const post = BLOG_POSTS.find((p) => p.slug === slug);
      assert.ok(post, `Post with slug "${slug}" must exist in BLOG_POSTS`);
      assert.ok(post.title, `Post "${slug}" must have a non-empty title`);
      assert.ok(post.excerpt, `Post "${slug}" must have a non-empty excerpt`);
      assert.ok(post.coverImage, `Post "${slug}" must have a coverImage`);
      assert.strictEqual(post.pdfUrl, undefined, `Post "${slug}" must NOT have a pdfUrl`);
      assert.strictEqual(post.excludeFromSitemap, true, `Post "${slug}" must have excludeFromSitemap: true`);
    }
  });

  test("verifies new blogs are positioned at the beginning (top pages)", () => {
    // The first 10 items in BLOG_POSTS must be the new blogs
    const first10Slugs = BLOG_POSTS.slice(0, 10).map((p) => p.slug);
    for (const slug of newSlugs) {
      assert.ok(first10Slugs.includes(slug), `New blog "${slug}" must be in the first 10 items of BLOG_POSTS`);
    }

    // Page 1 (first 9 items) must only contain new blogs
    const page1Slugs = BLOG_POSTS.slice(0, 9).map((p) => p.slug);
    for (const slug of page1Slugs) {
      assert.ok(newSlugs.includes(slug), `Page 1 blog "${slug}" must be from the new blogs`);
    }
  });

  test("verifies all 10 thumbnail webp files exist on disk and companion PDFs are not in project", () => {
    for (const slug of newSlugs) {
      const post = BLOG_POSTS.find((p) => p.slug === slug)!;
      const thumbPath = path.join(root, "public", post.coverImage!);
      assert.ok(fs.existsSync(thumbPath), `Thumbnail must exist on disk: ${thumbPath}`);

      const pdfFilename = `${slug}.pdf`;
      const pdfPath = path.join(root, "public/blog", pdfFilename);
      assert.ok(!fs.existsSync(pdfPath), `PDF must NOT exist in public/blog: ${pdfPath}`);
    }
  });

  test("verifies NONE of the 10 new blog URLs are added to public/sitemap.xml", () => {
    const sitemapPath = path.join(root, "public/sitemap.xml");
    const sitemapContent = fs.readFileSync(sitemapPath, "utf-8");

    for (const slug of newSlugs) {
      assert.ok(
        !sitemapContent.includes(`/blog/${slug}`),
        `New blog "${slug}" MUST NOT be in public/sitemap.xml as requested by user`
      );
    }
  });

  test("verifies existing 8 original blogs REMAIN in public/sitemap.xml", () => {
    const sitemapPath = path.join(root, "public/sitemap.xml");
    const sitemapContent = fs.readFileSync(sitemapPath, "utf-8");

    const original8Slugs = [
      "why-outlook-uses-microsoft-word-to-render-html",
      "why-gmail-clips-email-signatures-102kb-fix",
      "how-to-prevent-outlook-image-blowouts-dpi-scaling",
      "the-base64-image-trap-why-embedded-signatures-trigger-spam",
      "the-dark-mode-email-inversion-blueprint-protecting-logos",
      "the-times-new-roman-trap-defensive-email-font-stacks",
      "do-email-signature-links-hurt-domain-deliverability",
      "why-div-tags-fail-in-email-signatures-nested-table-architecture",
    ];

    for (const slug of original8Slugs) {
      assert.ok(
        sitemapContent.includes(`/blog/${slug}`),
        `Original blog "${slug}" MUST remain in public/sitemap.xml`
      );
    }
  });

  test("verifies BlogListSection implements pagination with 9 blogs per page", () => {
    const listSectionPath = path.join(root, "src/components/blog/BlogListSection.tsx");
    const content = fs.readFileSync(listSectionPath, "utf-8");

    assert.ok(content.includes("POSTS_PER_PAGE = 9"), "Must configure 9 posts per page");
    assert.ok(content.includes("paginatedPosts"), "Must slice filtered posts for current page");
    assert.ok(content.includes("totalPages > 1"), "Must conditionally render pagination controls");
    assert.ok(content.includes("aria-label=\"Blog pagination\""), "Must include accessible pagination nav");
    assert.ok(content.includes("Previous"), "Must include Previous button");
    assert.ok(content.includes("Next"), "Must include Next button");
  });

  test("verifies thumbnails have lazy loading attribute configured", () => {
    const visualPath = path.join(root, "src/components/blog/BlogCardVisual.tsx");
    const content = fs.readFileSync(visualPath, "utf-8");

    assert.ok(content.includes('loading="lazy"'), "BlogCardVisual must use loading=\"lazy\" on Image thumbnail");
    assert.ok(content.includes('decoding="async"'), "BlogCardVisual must use decoding=\"async\"");
  });
});
