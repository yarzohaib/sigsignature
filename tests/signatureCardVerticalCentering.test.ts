import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { generateFreeHtml } from "../src/lib/studio/free/renderFreeHtml";
import { StudioSignatureData } from "../src/types/studio";

describe("Signature Card Vertical Centering & Balanced Padding (z8tvbhy797)", () => {
  test("balances top and bottom padding symmetrically when content is inside card", () => {
    // Mimic the state in the user screenshot: elements positioned with a large gap from the top
    const testData: StudioSignatureData = {
      fullName: "Ali Ali",
      jobTitle: "Job Title",
      companyName: "",
      email: "aliaunnnn@gmail.com",
      phone: "+1 (555) 000-0000",
      website: "https://example.com",
      avatarUrl: "",
      companyLogoUrl: "",
      themeColor: "#245FD4",
      fontFamily: "Inter",
      layout: "two-column",
      socialIconsStyle: "filled",
      design: {
        theme: "corporate",
        shape: "rounded",
        buttonStyle: "solid",
      },
      socials: { linkedin: "", twitter: "", facebook: "", instagram: "" },
      optional: { address: "", tagline: "", disclaimer: "" },
      extras: [],
      canvas: { width: 600, height: 200 },
      elements: [
        {
          id: "web",
          type: "text",
          text: "https://example.com",
          size: "sm",
          bold: false,
          align: "left",
          icon: "website",
          x: 236,
          y: 94,
          w: 128,
          h: 20,
        },
        {
          id: "eml",
          type: "text",
          text: "aliaunnnn@gmail.com",
          size: "sm",
          bold: false,
          align: "left",
          icon: "email",
          x: 236,
          y: 118,
          w: 128,
          h: 20,
        },
        {
          id: "phn",
          type: "text",
          text: "+1 (555) 000-0000",
          size: "sm",
          bold: false,
          align: "left",
          icon: "phone",
          x: 236,
          y: 142,
          w: 128,
          h: 20,
        },
        {
          id: "job",
          type: "text",
          text: "Job Title",
          size: "sm",
          bold: false,
          align: "left",
          x: 236,
          y: 166,
          w: 128,
          h: 18,
        },
        {
          id: "name",
          type: "text",
          text: "Ali Ali",
          size: "lg",
          bold: true,
          align: "left",
          x: 236,
          y: 188,
          w: 128,
          h: 22,
        },
      ],
    };

    const html = generateFreeHtml(testData);

    // Parse top and bottom spacer row heights
    const topMatch = html.match(/<tr>\s*<td height="(\d+)"/);
    const allMatches = Array.from(html.matchAll(/<tr>\s*<td height="(\d+)"/g));

    assert.ok(allMatches.length >= 2, "Expected top and bottom spacer rows");
    const topHeight = parseInt(allMatches[0][1], 10);
    const bottomHeight = parseInt(allMatches[allMatches.length - 1][1], 10);

    // Both top and bottom padding should be balanced (difference <= 1px due to integer rounding)
    assert.ok(
      Math.abs(topHeight - bottomHeight) <= 1,
      `Expected top (${topHeight}) and bottom (${bottomHeight}) to be balanced symmetrically`
    );
    // Neither should be lop-sided (e.g. 100px top vs 0px bottom)
    assert.ok(topHeight < 60, `Top gap should not be excessive: ${topHeight}`);
    assert.ok(bottomHeight > 20, `Bottom gap should not be 0: ${bottomHeight}`);
  });
});
