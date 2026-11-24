import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

describe("Apple Mail Email Signature — SEO Content & Design Match Verification", () => {
  const pagePath = path.join(__dirname, "../src/app/(marketing)/apple-mail-signature-generator/page.tsx");
  const mockupPath = path.join(__dirname, "../src/components/seo-landing/AppleMailGeneratorHeroMockup.tsx");
  const pageContent = fs.readFileSync(pagePath, "utf-8");
  const mockupContent = fs.readFileSync(mockupPath, "utf-8");

  test("SECTION 1: Meta tags compliance (< 60 chars title, < 155 chars description, keywords)", () => {
    // Title
    assert.ok(
      pageContent.includes('title: "Apple Mail Email Signature Creator | Sig Signature"'),
      "Meta title must match exact specification"
    );
    const title = "Apple Mail Email Signature Creator | Sig Signature";
    assert.ok(title.length <= 60, `Title length (${title.length}) must be <= 60 chars`);
    assert.strictEqual(title.length, 50);

    // Description
    assert.ok(
      pageContent.includes(
        'description:\n    "Create professional HTML email signatures for Apple Mail on Mac and iPhone. Dark-mode resilient, clean formatting, and free for up to 3 signatures."'
      ) ||
      pageContent.includes(
        "Create professional HTML email signatures for Apple Mail on Mac and iPhone. Dark-mode resilient, clean formatting, and free for up to 3 signatures."
      ),
      "Meta description must match exact specification"
    );
    const desc = "Create professional HTML email signatures for Apple Mail on Mac and iPhone. Dark-mode resilient, clean formatting, and free for up to 3 signatures.";
    assert.ok(desc.length <= 155, `Description length (${desc.length}) must be <= 155 chars`);
    assert.strictEqual(desc.length, 147);

    // Keywords
    const expectedKeywords = [
      "email signature apple mail",
      "mac email signature creator",
      "mac mail signature creator",
      "mail signature template",
      "signature mail mac",
      "mac mail app signature",
      "sigsignature",
    ];
    for (const kw of expectedKeywords) {
      assert.ok(pageContent.includes(kw), `Keywords list must contain: ${kw}`);
    }
  });

  test("SECTION 2: Hero Section copy and mockup copy", () => {
    // Eyebrow
    assert.ok(
      pageContent.includes("FREE APPLE MAIL EMAIL SIGNATURE CREATOR"),
      "Eyebrow tag must be FREE APPLE MAIL EMAIL SIGNATURE CREATOR"
    );

    // H1 Heading
    assert.ok(
      pageContent.includes("Apple Mail") &&
      pageContent.includes("Email Signature") &&
      pageContent.includes("Creator"),
      "H1 must render Apple Mail Email Signature Creator without Generator"
    );

    // Hero Subheading
    assert.ok(
      pageContent.includes(
        "Design a custom email signature for Apple Mail on Mac and iPhone. Personalize your layout, add clickable social icons, and export clean HTML code in minutes. Free for up to 3 signatures."
      ),
      "Hero subheading must match exact copy"
    );

    // CTA Button & Microcopy
    assert.ok(pageContent.includes("Create for Apple Mail"), "CTA button must be Create for Apple Mail");
    assert.ok(
      pageContent.includes("* Up to 3 signatures 100% free. No credit card required."),
      "Hero micro-copy must specify free for up to 3 signatures"
    );

    // Hero Mockup graphic copy
    assert.ok(
      mockupContent.includes("HTML signature verified") && mockupContent.includes("on Mac &amp; iOS"),
      "Mockup top badge pill must be verified on Mac & iOS"
    );
    assert.ok(
      mockupContent.includes("Subject: Signature draft looks sharp."),
      "Mockup subject must be Signature draft looks sharp."
    );
    assert.ok(
      mockupContent.includes("Alex Morgan"),
      "Mockup card name must be Alex Morgan"
    );
    assert.ok(
      mockupContent.includes("alex@sigsignature.com") &&
      mockupContent.includes("dribbble.com/alex") &&
      mockupContent.includes("+1 (415) 555-0142"),
      "Mockup card contact details must match Alex Morgan specs"
    );
    assert.ok(
      mockupContent.includes("View my portfolio"),
      "Mockup button must be View my portfolio"
    );
    assert.ok(
      mockupContent.includes("Dark-mode resilient") && mockupContent.includes("HTML code"),
      "Mockup bottom pill must be Dark-mode resilient HTML code"
    );
  });

  test("SECTION 3: Core Export Capabilities numbered rows", () => {
    assert.ok(
      pageContent.includes(
        "Bring your signature into your email client with production-ready HTML code that renders flawlessly in Apple Mail, iPhone, and Mac clients."
      ),
      "Row 01 HTML export copy must match specification"
    );
    assert.ok(
      pageContent.includes(
        "Download a crisp 2x retina image export for simple drag-and-drop needs or platforms where raw HTML code isn't supported."
      ) ||
      pageContent.includes(
        "Download a crisp 2x retina image export for simple drag-and-drop needs or platforms where raw HTML code isn&apos;t supported."
      ),
      "Row 02 Image export copy must match specification"
    );
    assert.ok(
      pageContent.includes(
        "Tested thoroughly for macOS Mail, iOS Mail, and modern Apple apps. Preview exactly how your mac mail app signature looks before sending."
      ),
      "Row 03 Email-client preview copy must match specification"
    );
  });

  test("SECTION 4: Best Practices Comparison (Include vs Avoid)", () => {
    // Left card
    assert.ok(pageContent.includes("A clear identity"), "Left card point 1 title");
    assert.ok(
      pageContent.includes("Add your full name, job role, company brand, and professional headshot to personalize your signature."),
      "Left card point 1 text"
    );
    assert.ok(pageContent.includes("A direct way to connect"), "Left card point 2 title");
    assert.ok(
      pageContent.includes("Provide click-to-call phone numbers, active professional profiles, and calendar links where relevant."),
      "Left card point 2 text"
    );
    assert.ok(pageContent.includes("Clean Apple-native styling"), "Left card point 3 title");
    assert.ok(
      pageContent.includes("Clean HTML tables and crisp Retina graphics that adapt seamlessly to macOS light and dark appearance."),
      "Left card point 3 text"
    );

    // Right card
    assert.ok(pageContent.includes("Too many competing links"), "Right card point 1 title");
    assert.ok(
      pageContent.includes("Choose one primary next action rather than spreading attention across every social network."),
      "Right card point 1 text"
    );
    assert.ok(pageContent.includes("An oversized banner"), "Right card point 2 title");
    assert.ok(
      pageContent.includes("Keep your signature compact and well-proportioned so messages load instantly without clutter."),
      "Right card point 2 text"
    );
    assert.ok(pageContent.includes("Broken or unhosted images"), "Right card point 3 title");
    assert.ok(
      pageContent.includes("Use cloud-hosted CDN assets so Apple Mail never blocks your logo or shows missing image boxes."),
      "Right card point 3 text"
    );
  });

  test("SECTION 5: Customization Section", () => {
    assert.ok(
      pageContent.includes(
        "Make every detail feel like you. As a flexible mac mail signature creator, customize your colors, fonts, logos, social icons, and layout without touching raw HTML."
      ),
      "Customizer sub-paragraph must match specification"
    );
    assert.ok(pageContent.includes("Brand colors &amp; typography"), "Feature row 1");
    assert.ok(pageContent.includes("Logos, social links, &amp; banners"), "Feature row 2");
    assert.ok(pageContent.includes("Mail signature template or blank canvas"), "Feature row 3");

    // Right preview card
    assert.ok(pageContent.includes("Creative Agency &amp; Co."), "Card badge subtitle");
    assert.ok(pageContent.includes("connect@thenevon.com"), "Card email");
    assert.ok(pageContent.includes("+1 888 620 1279"), "Card phone");
    assert.ok(pageContent.includes("Fine-tune the details."), "Bottom note line 1");
    assert.ok(pageContent.includes("Watch the result update as you go."), "Bottom note line 2");
  });

  test("SECTION 6: Bottom CTA Banner", () => {
    assert.ok(pageContent.includes("Make your next introduction count."), "H2 CTA banner");
    assert.ok(
      pageContent.includes(
        "Create a custom HTML email signature for Apple Mail that elevates your professional brand across Mac and iPhone. Free for up to 3 signatures."
      ),
      "CTA subtext paragraph"
    );
    assert.ok(pageContent.includes("Create Your Free Signature"), "CTA button text");
    assert.ok(
      pageContent.includes("No credit card required. Up to 3 signatures 100% free."),
      "Micro-copy under button"
    );
  });
});
