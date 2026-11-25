import { test, describe } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import ReactDOMServer from "react-dom/server";
import MarkdownRenderer from "../src/components/blog/MarkdownRenderer";
import { BLOG_POSTS } from "../src/lib/blogData";

describe("Blog Markdown Rendering Polish (QA Defect Fixes)", () => {
  describe("1. Nested Markdown Link & Bold Parsing (QA Img 1 & 2)", () => {
    test("renders bold link with colon '**[Sig Signature](url):**' as <strong><a href='url'>Sig Signature</a>:</strong>", () => {
      const md = "* **[Sig Signature](https://www.sigsignature.com):** Autonomous enterprise email signature generator.";
      const html = ReactDOMServer.renderToStaticMarkup(
        React.createElement(MarkdownRenderer, { content: md })
      );

      // Verify anchor tag is inside strong tag
      assert.ok(
        html.includes("<a href=\"https://www.sigsignature.com\""),
        "Must generate anchor tag for Sig Signature"
      );
      assert.ok(
        html.includes("target=\"_blank\""),
        "Must open external link in new tab"
      );
      assert.ok(
        html.includes("rel=\"noopener noreferrer\""),
        "Must include secure rel attributes"
      );
      assert.ok(
        html.includes("<strong class=\"font-bold text-slate-900\"><a href=\"https://www.sigsignature.com\""),
        "Link must be nested inside strong"
      );
      assert.ok(
        html.includes("</a>:</strong>"),
        "Colon must follow anchor inside strong"
      );
      // Ensure no raw markdown leaked
      assert.ok(!html.includes("[Sig Signature]("), "Must not render raw markdown link syntax");
    });

    test("renders link wrapping bold '[**Sig Signature**](url)' correctly", () => {
      const md = "Visit [**Sig Signature**](https://www.sigsignature.com) today.";
      const html = ReactDOMServer.renderToStaticMarkup(
        React.createElement(MarkdownRenderer, { content: md })
      );

      assert.ok(
        html.includes("<a href=\"https://www.sigsignature.com\""),
        "Must generate anchor tag"
      );
      assert.ok(
        html.includes("<strong class=\"font-bold text-slate-900\">Sig Signature</strong>"),
        "Bold text must be inside link"
      );
    });

    test("renders HTML <strong> and <b> tags within inline text", () => {
      const md = "This is <strong>critical</strong> and <b>bold</b>.";
      const html = ReactDOMServer.renderToStaticMarkup(
        React.createElement(MarkdownRenderer, { content: md })
      );

      assert.ok(
        html.includes("<strong class=\"font-bold text-slate-900\">critical</strong>"),
        "Must parse <strong> into styled strong"
      );
      assert.ok(
        html.includes("<strong class=\"font-bold text-slate-900\">bold</strong>"),
        "Must parse <b> into styled strong"
      );
    });
  });

  describe("2. HTML Comparison Table Rendering (QA Img 3 & 4)", () => {
    test("renders HTML table markup into structured responsive table with #011E48 header", () => {
      const tableMd = `
## Signature Link Strategy Comparison

<table border="1" cellpadding="8" cellspacing="0" style="width:100%; border-collapse:collapse; text-align:left;">
  <thead>
    <tr style="background-color:#011E48; color:#FFFFFF;">
      <th>Metric</th>
      <th>Cluttered Billboard (7+ Links)</th>
      <th>The 1-CTA Discipline (2 Links Max)</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td><strong>Spam Filter Risk</strong></td>
      <td>High (Link density penalty)</td>
      <td>Minimal (Standard B2B correspondence)</td>
    </tr>
  </tbody>
</table>
`;
      const html = ReactDOMServer.renderToStaticMarkup(
        React.createElement(MarkdownRenderer, { content: tableMd })
      );

      // Verify container and table elements exist
      assert.ok(html.includes("<table class=\"w-full border-collapse text-left text-sm\">"), "Must render table element");
      assert.ok(html.includes("<thead class=\"bg-[#011E48] text-white\">"), "Must render styled navy header");
      assert.ok(html.includes("<th class=\"px-5 py-3.5 text-xs sm:text-sm font-semibold tracking-wide text-white uppercase border-b border-slate-800/20\">Metric</th>"), "Must render header cell");
      assert.ok(html.includes("<tbody class=\"divide-y divide-slate-100 bg-white text-slate-700\">"), "Must render tbody");
      assert.ok(html.includes("<strong class=\"font-bold text-slate-900\">Spam Filter Risk</strong>"), "Must parse strong in cell");

      // Verify no raw HTML leaked into <p> tags
      assert.ok(!html.includes("&lt;table"), "Table tags must not be escaped in paragraphs");
      assert.ok(!html.includes("<p>&lt;table"), "No raw table in paragraph");
      assert.ok(!html.includes("<p><table"), "Table must not be nested inside p");
    });

    test("renders standard Markdown table (| Col 1 | Col 2 |) into structured responsive table", () => {
      const mdTable = `
| Feature | Basic | Pro |
| --- | --- | --- |
| Signatures | 1 | Unlimited |
| Dark Mode | No | Yes |
`;
      const html = ReactDOMServer.renderToStaticMarkup(
        React.createElement(MarkdownRenderer, { content: mdTable })
      );

      assert.ok(html.includes("<table class=\"w-full border-collapse text-left text-sm\">"), "Must render table");
      assert.ok(html.includes("Feature"), "Must contain header");
      assert.ok(html.includes("Unlimited"), "Must contain cell data");
      assert.ok(!html.includes("| --- |"), "Must skip divider row");
    });
  });

  describe("3. Production Blog Posts Verification", () => {
    test("verifies all 5 comparison table blog posts render structured tables with zero tag leaks", () => {
      const comparisonTableSlugs = [
        "the-base64-image-trap-why-embedded-signatures-trigger-spam",
        "the-dark-mode-email-inversion-blueprint-protecting-logos",
        "the-times-new-roman-trap-defensive-email-font-stacks",
        "do-email-signature-links-hurt-domain-deliverability",
        "why-div-tags-fail-in-email-signatures-nested-table-architecture",
      ];

      for (const slug of comparisonTableSlugs) {
        const post = BLOG_POSTS.find((p) => p.slug === slug);
        assert.ok(post, `Blog post ${slug} must exist`);

        const html = ReactDOMServer.renderToStaticMarkup(
          React.createElement(MarkdownRenderer, { content: post.contentMarkdown })
        );

        // Must render a real table
        assert.ok(html.includes("<table class=\"w-full border-collapse text-left text-sm\">"), `${slug} must render <table>`);
        assert.ok(html.includes("<thead class=\"bg-[#011E48] text-white\">"), `${slug} must render <thead>`);

        // Must not leak unrendered table or rows into <p> tags
        assert.ok(!html.includes("<p>&lt;table"), `${slug} must not have <p>&lt;table`);
        assert.ok(!html.match(/<p[^>]*>[^<]*&lt;(thead|tbody|tr|th|td)/i), `${slug} must not leak table tags into <p>`);
      }
    });

    test("verifies all 7 Ecosystem Engineering Tools sections render active hyperlinks", () => {
      let verifiedPostsCount = 0;

      for (const post of BLOG_POSTS) {
        if (post.contentMarkdown.includes("Ecosystem Engineering Tools")) {
          verifiedPostsCount++;
          const html = ReactDOMServer.renderToStaticMarkup(
            React.createElement(MarkdownRenderer, { content: post.contentMarkdown })
          );

          assert.ok(
            html.includes("<a href=\"https://www.sigsignature.com\""),
            `${post.slug} must link to Sig Signature`
          );
          assert.ok(
            html.includes("<a href=\"https://www.crushsvg.net\""),
            `${post.slug} must link to CrushSVG`
          );
          assert.ok(
            html.includes("<a href=\"https://thenevon.com\""),
            `${post.slug} must link to The Nevon`
          );
          assert.ok(
            !html.includes("[Sig Signature]("),
            `${post.slug} must not leave raw markdown for Sig Signature`
          );
          assert.ok(
            !html.includes("[CrushSVG]("),
            `${post.slug} must not leave raw markdown for CrushSVG`
          );
          assert.ok(
            !html.includes("[The Nevon]("),
            `${post.slug} must not leave raw markdown for The Nevon`
          );
        }
      }

      assert.equal(verifiedPostsCount, 7, "All 7 posts with Ecosystem Engineering Tools must be verified");
    });

    test("handles empty or undefined content gracefully without throwing", () => {
      assert.doesNotThrow(() => {
        // @ts-expect-error test undefined input
        ReactDOMServer.renderToStaticMarkup(React.createElement(MarkdownRenderer, { content: undefined }));
      });
      assert.doesNotThrow(() => {
        ReactDOMServer.renderToStaticMarkup(React.createElement(MarkdownRenderer, { content: "" }));
      });
    });
  });
});
