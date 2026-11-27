import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

describe("About Us & Use Cases 1:1 Content Replacement Verification", () => {
  const root = path.join(__dirname, "..");
  const aboutPath = path.join(root, "src/app/(marketing)/about/page.tsx");
  const useCasesPath = path.join(root, "src/app/(marketing)/use-cases/page.tsx");

  const aboutContent = fs.readFileSync(aboutPath, "utf-8");
  const useCasesContent = fs.readFileSync(useCasesPath, "utf-8");

  describe("/about page content verification", () => {
    test("verifies meta tags", () => {
      assert.ok(
        aboutContent.includes('title: "About Sig Signature | Our Story & Why We Built It"'),
        "Meta title must match"
      );
      assert.ok(
        aboutContent.includes(
          'description:\n    "Built by The Nevon, Sig Signature gives founders, professionals, and teams a fast, visual way to design clean email signatures without messy code."'
        ) ||
          aboutContent.includes(
            "Built by The Nevon, Sig Signature gives founders, professionals, and teams a fast, visual way to design clean email signatures without messy code."
          ),
        "Meta description must match"
      );
    });

    test("verifies Section 1 (Hero) copy", () => {
      assert.ok(
        aboutContent.includes(
          "Every email you send carries your name and reputation. Sig Signature makes sure the final impression at the bottom of your message feels intentional, sharp, and unmistakably yours."
        ),
        "Hero subtitle must match new copy"
      );
    });

    test("verifies Section 2 (Story & Preview Card) copy", () => {
      assert.ok(
        aboutContent.includes(
          "Your name, role, and a direct way to reach you—structured cleanly so every client conversation moves forward effortlessly."
        ),
        "Section 2 subtext must match new copy"
      );
      assert.ok(
        aboutContent.includes("Leadership Development Platform · CEO"),
        "Preview card must have CEO capitalized"
      );
      assert.ok(
        aboutContent.includes("+1 (555) 234-5678"),
        "Preview card must have +1 (555) 234-5678"
      );
    });

    test("verifies Section 3 (Why We Built Sig Signature) copy", () => {
      assert.ok(
        aboutContent.includes("Why We Built") && aboutContent.includes("Sig Signature"),
        "Section 3 heading must be Why We Built Sig Signature"
      );
      assert.ok(
        aboutContent.includes(
          "Most tools either force you into rigid CRM lead forms with third-party branding, or lock basic layout control behind recurring subscriptions. At The Nevon, we built Sig Signature as a focused visual studio—so anyone can craft a custom signature in minutes."
        ),
        "Section 3 subtitle must match new copy"
      );
      assert.ok(
        aboutContent.includes(
          "Prospects judge your credibility in seconds, yet most outreach emails end in plain text or broken spacing. Show up polished in every warm follow-up and cold pitch."
        ),
        "Sales card paragraph must match"
      );
      assert.ok(
        aboutContent.includes("Add a one-tap booking link so prospects can schedule meetings faster."),
        "Sales bullet 1 must match"
      );
      assert.ok(
        aboutContent.includes("Create tailored signatures for outbound SDRs, inbound reps, and account leads."),
        "Sales bullet 4 must match"
      );
      assert.ok(
        aboutContent.includes(
          "When you work independently, every touchpoint reflects your craft. A clean, well-balanced signature reinforces trust before a client even clicks your portfolio."
        ),
        "Freelancer card paragraph must match"
      );
      assert.ok(
        aboutContent.includes(
          "Hiring teams send hundreds of emails each week to top candidates weighing multiple offers. A unified, branded sign-off makes every message feel credible and official."
        ),
        "Recruiting card paragraph must match"
      );
      assert.ok(
        aboutContent.includes("Keep hiring communications consistent as your recruiting team scales."),
        "Recruiting bullet 4 must match"
      );
    });

    test("verifies Section 4 (Editor Showcase) copy", () => {
      assert.ok(
        aboutContent.includes(
          "Start from a curated template or a blank canvas. Adjust your colors, typography, and contact details in real time, then export lightweight HTML or a crisp image straight into your inbox."
        ),
        "Section 4 paragraph must match"
      );
      assert.ok(
        aboutContent.includes("Production-ready HTML and high-resolution image export."),
        "Section 4 feature line 3 must match"
      );
    });

    test("verifies Section 5 (3 Core Principles) copy and internal links", () => {
      assert.ok(
        aboutContent.includes(
          "Everything we build serves one simple purpose: helping professionals show up clearly and consistently in every inbox."
        ),
        "Section 5 subtitle must match"
      );
      assert.ok(
        aboutContent.includes(
          "Customize every color, font, and social icon visually—without touching raw HTML tables or dealing with bloated dashboards."
        ),
        "Column 1 body must match"
      );
      assert.ok(
        aboutContent.includes(
          "Keep a unified visual identity across your organization while giving each person room for their own role and contact details."
        ),
        "Column 2 body must match"
      );
      assert.ok(
        aboutContent.includes("/gmail-signature-generator") &&
          aboutContent.includes("/outlook-signature-generator") &&
          aboutContent.includes("/apple-mail-signature-generator"),
        "Column 3 must contain internal contextual links to Gmail, Outlook, and Apple Mail"
      );
    });
  });

  describe("/use-cases page content verification", () => {
    test("verifies meta tags", () => {
      assert.ok(
        useCasesContent.includes('title: "Sig Signature Use Cases | Built for Every Role"'),
        "Meta title must match"
      );
      assert.ok(
        useCasesContent.includes(
          "Discover how sales teams, marketers, and recruiters use Sig Signature to turn everyday email sign-offs into clean, on-brand touchpoints."
        ),
        "Meta description must match"
      );
    });

    test("verifies Hero copy", () => {
      assert.ok(
        useCasesContent.includes(
          "From your first client pitch to your next hiring outreach, Sig Signature turns every sign-off into a clean, recognizable brand touchpoint."
        ),
        "Hero subtitle must match"
      );
    });

    test("verifies Section 2 (Sales & Client Outreach)", () => {
      assert.ok(
        useCasesContent.includes("Close more deals.") &&
          useCasesContent.includes("Keep every follow-up sharp."),
        "Section 2 heading must match"
      );
      assert.ok(
        useCasesContent.includes(
          "Keep outreach personal and your booking link easy to spot. A clean signature puts your role, direct contact details, and calendar link in one trusted place."
        ),
        "Section 2 paragraph must match"
      );
      assert.ok(
        useCasesContent.includes("Show new prospects exactly who they are speaking with."),
        "Section 2 bullet 1 must match"
      );
      assert.ok(
        useCasesContent.includes("Give your meeting calendar or portfolio a clear home."),
        "Section 2 bullet 2 must match"
      );
      assert.ok(
        useCasesContent.includes("Keep every sales follow-up aligned with your brand."),
        "Section 2 bullet 3 must match"
      );
    });

    test("verifies Section 3 (Marketing & Brand Campaigns)", () => {
      assert.ok(
        useCasesContent.includes("Every daily email.") &&
          useCasesContent.includes("A new brand moment."),
        "Section 3 heading must match"
      );
      assert.ok(
        useCasesContent.includes(
          "Give a product launch, webinar, or resource a dedicated spot in emails your team already sends. Match your exact visual identity across every message."
        ),
        "Section 3 paragraph must match"
      );
      assert.ok(
        useCasesContent.includes("Customize with your brand colors, fonts, and icons."),
        "Section 3 bullet 1 must match"
      );
      assert.ok(
        useCasesContent.includes("Add a clean banner for one focused campaign message."),
        "Section 3 bullet 2 must match"
      );
      assert.ok(
        useCasesContent.includes("Switch between saved signatures for different campaigns."),
        "Section 3 bullet 3 must match"
      );
    });

    test("verifies Section 4 (Recruiting & Hiring Teams)", () => {
      assert.ok(
        useCasesContent.includes("Hire top talent.") &&
          useCasesContent.includes("With a human touch."),
        "Section 4 heading must match"
      );
      assert.ok(
        useCasesContent.includes(
          "Make candidate outreach feel like it came from a real person, not an automated system. Pair your verified identity with a direct link to open roles."
        ),
        "Section 4 paragraph must match"
      );
      assert.ok(
        useCasesContent.includes("Introduce the real recruiter behind every opportunity."),
        "Section 4 bullet 1 must match"
      );
      assert.ok(
        useCasesContent.includes("Keep company branding consistent across hiring emails."),
        "Section 4 bullet 2 must match"
      );
      assert.ok(
        useCasesContent.includes("Make open roles and careers pages easy to discover."),
        "Section 4 bullet 3 must match"
      );
    });

    test("verifies Section 5 (Workflow Steps & Contextual Links)", () => {
      assert.ok(
        useCasesContent.includes("Different roles.") &&
          useCasesContent.includes("One simple workflow."),
        "Section 5 heading must match"
      );
      assert.ok(
        useCasesContent.includes(
          "Pick a template or start from a blank canvas. Add the contact details, brand colors, and action links your role needs."
        ),
        "Step 01 description must match"
      );
      assert.ok(
        useCasesContent.includes(
          "Use the live preview to refine your fonts, spacing, and icons. Save multiple signatures for the different roles you manage."
        ),
        "Step 02 description must match"
      );
      assert.ok(
        useCasesContent.includes("/gmail-signature-generator") &&
          useCasesContent.includes("/outlook-signature-generator") &&
          useCasesContent.includes("/apple-mail-signature-generator"),
        "Step 03 must contain contextual internal links"
      );
    });

    test("verifies Section 6 (Bottom CTA Banner)", () => {
      assert.ok(
        useCasesContent.includes(
          "Start with your brand, shape it around your daily workflow, and make every sign-off count."
        ),
        "Section 6 subtitle must match"
      );
    });
  });
});
