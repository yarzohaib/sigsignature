import { chromium } from "playwright";
import assert from "node:assert";

async function run() {
  console.log("🚀 Starting Playwright E2E verification of ClickUp issues...");
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 900 },
  });

  const baseUrl = "http://localhost:3000";

  // Provide session cookies so Next.js middleware and client auth grant access
  await context.addCookies([
    { name: "sig_token", value: "valid_test_session_token", domain: "localhost", path: "/" },
    { name: "sig_access_token", value: "valid_test_session_token", domain: "localhost", path: "/" },
    { name: "access_token", value: "valid_test_session_token", domain: "localhost", path: "/" },
    { name: "refresh_token", value: "valid_test_session_token", domain: "localhost", path: "/" },
  ]);

  const page = await context.newPage();

  // Mock /api/v1/auth/me to return a Pro user with active trial
  const mockProUser = {
    id: "usr_playwright_test",
    email: "testuser@sigsignature.com",
    firstName: "Test",
    lastName: "User",
    companyName: "Acme Corp",
    isActive: true,
    isVerified: true,
    onboardingSeenAt: new Date().toISOString(),
    proTrialUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
    isProTrialActive: true,
  };

  // Seed localStorage with mock user before navigation
  await page.addInitScript((user) => {
    localStorage.setItem("sig_user", JSON.stringify(user));
    localStorage.setItem("sig_access_token", "valid_test_session_token");
    localStorage.setItem(`sig_onboarding_seen:${user.id}`, "1");
    localStorage.setItem(`sig_onboarding_completed:${user.id}`, "1");
    localStorage.setItem("sig_onboarding_seen", "1");
    sessionStorage.setItem("sig_onboarding_snoozed", "1");
    sessionStorage.setItem("sig_cached_user", JSON.stringify(user));
  }, mockProUser);

  // Mock team endpoint to return a team
  const mockTeam = {
    id: "team_test_123",
    ownerId: mockProUser.id,
    name: "Acme Team",
    memberLimit: 0, // Pro unlimited
    members: [
      {
        id: "mem_1",
        teamId: "team_test_123",
        name: "Alice Owner",
        email: "alice@acme.com",
        jobTitle: "Founder",
        status: "active",
        socials: [],
        createdAt: new Date().toISOString(),
      },
    ],
    templateData: {
      template: "corporate-clean",
      data: {
        fullName: "Template Name",
        jobTitle: "Job Title",
        email: "contact@acme.com",
      },
    },
    createdAt: new Date().toISOString(),
  };

  // Mock Gmail integration status
  let lastPushedSigId = "sig_gmail_active_1";

  // Intercept backend API routes
  await page.route("**/api/v1/auth/me", (route) => {
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        success: true,
        data: { user: mockProUser },
      }),
    });
  });

  await page.route("**/api/v1/team", (route) => {
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        success: true,
        data: mockTeam,
      }),
    });
  });

  await page.route("**/api/v1/integrations/gmail**", (route) => {
    if (route.request().method() === "GET") {
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: {
            configured: true,
            connected: true,
            connection: {
              provider: "gmail",
              accountEmail: "testuser@gmail.com",
              lastPushedAt: new Date().toISOString(),
              lastSignatureId: lastPushedSigId,
              connectedAt: new Date().toISOString(),
            },
          },
        }),
      });
    } else if (route.request().method() === "POST") {
      const postData = route.request().postDataJSON() || {};
      lastPushedSigId = postData.signatureId || "sig_pushed";
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          data: {
            accountEmail: "testuser@gmail.com",
            lastPushedAt: new Date().toISOString(),
            characters: 1200,
          },
        }),
      });
    } else {
      route.continue();
    }
  });

  await page.route("**/api/v1/integrations/zoho**", (route) => {
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        success: true,
        data: {
          configured: false,
          connected: false,
          connection: null,
        },
      }),
    });
  });

  const mockSignatures = [
    {
      id: "sig_gmail_active_1",
      userId: mockProUser.id,
      name: "Primary Executive Signature",
      kind: "template",
      template: "modern-minimal",
      data: {
        fullName: "Test User",
        email: "testuser@sigsignature.com",
        jobTitle: "CEO",
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
    {
      id: "sig_other_2",
      userId: mockProUser.id,
      name: "Secondary Marketing Signature",
      kind: "studio",
      data: {
        elements: [],
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    },
  ];

  await page.route("**/api/v1/signatures**", (route) => {
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({
        success: true,
        data: mockSignatures,
      }),
    });
  });

  console.log("----------------------------------------------------------------");
  console.log("TEST 1: Team Signatures displays Unlimited on Pro Plan");
  console.log("----------------------------------------------------------------");
  await page.goto(`${baseUrl}/team-signatures`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1500);

  // Check header badge text: should say "Unlimited on Pro"
  const headerContent = await page.textContent("body");
  assert(
    headerContent.includes("Unlimited on Pro"),
    "Expected header to display 'Unlimited on Pro' for Pro user"
  );
  console.log("✅ Verified: Team signatures header shows 'Unlimited on Pro'");

  // Check Add Member Card does not say 'limit reached' or show 'X free signatures left'
  assert(
    headerContent.includes("Unlimited signatures"),
    "Expected Add Member card to indicate 'Unlimited signatures'"
  );
  console.log("✅ Verified: Add Member Card displays 'Unlimited signatures'");

  console.log("----------------------------------------------------------------");
  console.log("TEST 2 & 3: Add Member Form Validation (noValidate, toast & inline error)");
  console.log("----------------------------------------------------------------");
  // Click Add Team Member button
  const addMemberBtn = page.locator("button:has-text('Add member'), button:has-text('Add Team Member')").first();
  await addMemberBtn.click();
  await page.waitForSelector("#member-form", { state: "visible" });

  // 1. Verify form has noValidate attribute (suppressing browser native bubble)
  const formNoValidate = await page.getAttribute("#member-form", "noValidate");
  assert(
    formNoValidate !== null,
    "Expected #member-form to have 'noValidate' attribute to prevent native browser bubble tooltips"
  );
  console.log("✅ Verified: #member-form has noValidate attribute");

  // 2. Submit blank form to trigger validation toast and inline error
  const submitBtn = page.locator("#member-form button[type='submit'], button:has-text('Add member')").last();
  await submitBtn.click();
  await page.waitForTimeout(500);

  // Verify toast appears
  const bodyTextAfterEmptySubmit = await page.textContent("body");
  assert(
    bodyTextAfterEmptySubmit.includes("Please correct the highlighted fields before submitting"),
    "Expected custom toast warning to appear on invalid form submit"
  );
  console.log("✅ Verified: Custom toast 'Please correct the highlighted fields before submitting.' displayed");

  // 3. Test invalid email format with invalid domain / TLD (e.g. aliaunnn2@gmail.orq-3com)
  const nameInput = page.locator("#member-form input[placeholder*='Sara Ahmed']");
  await nameInput.fill("John Doe");

  const emailInput = page.locator("#member-form input[type='email']");
  await emailInput.fill("aliaunnn2@gmail.orq-3com");
  await submitBtn.click();
  await page.waitForTimeout(500);

  const emailErrorMsg = await page.locator("#member-form p.text-rose-500").textContent();
  assert(
    emailErrorMsg.includes("Must be a valid email address"),
    `Expected inline error 'Must be a valid email address', but got: ${emailErrorMsg}`
  );
  console.log("✅ Verified: Inline error 'Must be a valid email address' displayed for invalid domain/TLD");

  // Close modal
  const closeBtn = page.locator("button[aria-label='Close modal']");
  await closeBtn.click();
  await page.waitForTimeout(500);

  console.log("----------------------------------------------------------------");
  console.log("TEST 4: Gmail Push Status & Active Badge / Duplicate Prevention");
  console.log("----------------------------------------------------------------");
  await page.goto(`${baseUrl}/signatures`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1500);

  // Verify that sig_gmail_active_1 has the "Gmail Active" badge
  const pageBody = await page.textContent("body");
  assert(
    pageBody.includes("Gmail Active"),
    "Expected 'Gmail Active' badge to appear on the currently pushed signature"
  );
  console.log("✅ Verified: 'Gmail Active' status badge is rendered on the published signature");

  // Open the 3-dot options menu on the active signature card
  const activeCard = page.locator("div.group").filter({ hasText: "Primary Executive Signature" });
  const menuBtn = activeCard.locator("button[aria-label='More options']");
  await menuBtn.click();
  await page.waitForSelector("[role='menu']", { state: "visible" });

  const menuText = await page.locator("[role='menu']").textContent();
  assert(
    menuText.includes("Update on Gmail"),
    `Expected menu button to say 'Update on Gmail', but got: ${menuText}`
  );
  assert(
    menuText.includes("Active"),
    "Expected 'Active' indicator inside the Gmail menu item"
  );
  console.log("✅ Verified: Menu reflects 'Update on Gmail' with 'Active' status to prevent duplicate confusion");

  console.log("----------------------------------------------------------------");
  console.log("🎉 ALL PLAYWRIGHT E2E CHECKS PASSED SUCCESSFULLY!");
  console.log("----------------------------------------------------------------");

  await browser.close();
}

run().catch((err) => {
  console.error("❌ Playwright test failed:", err);
  process.exit(1);
});
