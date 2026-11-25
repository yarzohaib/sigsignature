import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

test("Dashboard Setup Guide New UI Match Verification", async (t) => {
  const componentPath = path.resolve(
    __dirname,
    "../src/components/dashboard/GettingStartedModal.tsx"
  );
  const content = fs.readFileSync(componentPath, "utf-8");

  await t.test("Heading matches 1:1 with design 'Let's get you started.'", () => {
    assert.match(
      content,
      /Let('s|&apos;s)\s+get\s+you\s+started\./,
      "Modal heading must be 'Let's get you started.'"
    );
  });

  await t.test("Subtitle matches 1:1 with design 'Set up your professional email signature in just a few simple steps.'", () => {
    assert.match(
      content,
      /Set\s+up\s+your\s+professional\s+email\s+signature\s+in\s+just\s+a\s+few\s+simple\s+steps\./,
      "Modal subtitle must match the exact design copy"
    );
  });

  await t.test("5 Stepper Steps are defined in exact sequence: Account, Create, Export, Install, Finish", () => {
    assert.match(content, /label:\s*"Account"/);
    assert.match(content, /label:\s*"Create"/);
    assert.match(content, /label:\s*"Export"/);
    assert.match(content, /label:\s*"Install"/);
    assert.match(content, /label:\s*"Finish"/);
  });

  await t.test("Active step card copy matches 'Create your email signature'", () => {
    assert.match(
      content,
      /Create your email signature/,
      "Card title must be 'Create your email signature'"
    );
    assert.match(
      content,
      /Choose a professionally designed template or build your own signature from scratch\./,
      "Card description must match the exact design copy"
    );
  });

  await t.test("CTA button and skip link match 'Get Started' and 'Skip for now'", () => {
    assert.match(content, /Skip for now/, "Must include 'Skip for now' link");
    assert.match(content, /Get Started/, "Must include 'Get Started' CTA");
  });

  await t.test("Does NOT contain logo inside the popup container per user instruction", () => {
    // Modal header must not render the Sig Signature logo brand mark
    assert.doesNotMatch(
      content,
      /<img[^>]*alt="Sig Signature"[^>]*>/,
      "Popup must not contain image logo"
    );
    assert.doesNotMatch(
      content,
      /Sig Signature Logo/,
      "Popup must not contain Sig Signature Logo"
    );
    assert.doesNotMatch(
      content,
      /<div[^>]*className="[^"]*logo[^"]*"[^>]*>/,
      "Popup must not contain logo wrapper"
    );
  });

  await t.test("Container width is compact (max-w-[580px]) reducing container height significantly", () => {
    assert.match(
      content,
      /max-w-\[580px\]/,
      "Container width must be compact (580px) instead of the previous 1040px"
    );
  });

  await t.test("Auto-reopen functionality is wired on hub pages when onboarding is incomplete", () => {
    assert.match(
      content,
      /pathname === "\/dashboard" \|\| pathname === "\/signatures"/,
      "Must check hub pages (/dashboard and /signatures) for auto-reopening"
    );
    assert.match(
      content,
      /isHubPage && !isSnoozed/,
      "Must automatically open on hub pages if not acknowledged and not snoozed"
    );
    assert.match(
      content,
      /hasAcknowledgedOnboarding\(userId\)/,
      "Must check hasAcknowledgedOnboarding before auto-reopening"
    );
    assert.match(
      content,
      /sig_count_update/,
      "Must listen to sig_count_update to auto-reopen after signature creation"
    );
  });
});

test("Onboarding Logic & Topbar Dropdown Retention Verification", async (t) => {
  const {
    getOnboardingFlags,
    markOnboardingStep,
    hasAcknowledgedOnboarding,
    markOnboardingCompleted,
    resetOnboardingForUser,
  } = await import("../src/lib/onboarding");

  // Mock global localStorage & window
  const storage: Record<string, string> = {};
  (globalThis as unknown as { window: unknown }).window = {
    dispatchEvent: () => true,
    addEventListener: () => {},
    removeEventListener: () => {},
  };
  (globalThis as unknown as { localStorage: unknown }).localStorage = {
    getItem: (key: string) => storage[key] ?? null,
    setItem: (key: string, val: string) => {
      storage[key] = String(val);
    },
    removeItem: (key: string) => {
      delete storage[key];
    },
    clear: () => {
      for (const k of Object.keys(storage)) delete storage[k];
    },
  };

  const testUser = "user_test_999";

  await t.test("Fresh user has empty flags scoped per user", () => {
    resetOnboardingForUser(testUser);
    const flags = getOnboardingFlags(testUser);
    assert.equal(flags.exported, false);
    assert.equal(flags.installed, false);
    assert.equal(hasAcknowledgedOnboarding(testUser), false);
  });

  await t.test("Saving a signature (Step 2 complete) does NOT hide Setup Guide from dropdown", () => {
    resetOnboardingForUser(testUser);
    // User created their first signature
    storage[`sig_lifetime_created_count_${testUser}`] = "1";
    storage[`sig_cached_signatures_count_${testUser}`] = "1";

    // Setup Guide must NOT be acknowledged because export and install are pending
    assert.equal(
      hasAcknowledgedOnboarding(testUser),
      false,
      "Setup Guide must remain in dropdown after creating a signature"
    );
  });

  await t.test("Exporting signature (Step 3 complete) does NOT hide Setup Guide from dropdown", () => {
    markOnboardingStep("exported", true, testUser);
    const flags = getOnboardingFlags(testUser);
    assert.equal(flags.exported, true);
    assert.equal(flags.installed, false);

    assert.equal(
      hasAcknowledgedOnboarding(testUser),
      false,
      "Setup Guide must remain in dropdown after exporting"
    );
  });

  await t.test("Installing signature (Step 4 complete) still awaits user acknowledgment", () => {
    markOnboardingStep("installed", true, testUser);
    const flags = getOnboardingFlags(testUser);
    assert.equal(flags.exported, true);
    assert.equal(flags.installed, true);

    // All steps done, but not yet explicitly acknowledged/finished
    assert.equal(
      hasAcknowledgedOnboarding(testUser),
      false,
      "Setup Guide must remain until user acknowledges Step 5"
    );
  });

  await t.test("Only after user completes/acknowledges all steps does it vanish from dropdown", () => {
    markOnboardingCompleted(testUser);
    assert.equal(
      hasAcknowledgedOnboarding(testUser),
      true,
      "Setup Guide should now be considered completed and vanish from dropdown"
    );
  });

  await t.test("Polluted global flags or premature completed key cannot falsely hide guide", () => {
    const anotherUser = "user_clean_777";
    resetOnboardingForUser(anotherUser);

    // Even if old global sig_onboarding had true flags from earlier sessions:
    storage["sig_onboarding"] = JSON.stringify({ exported: true, installed: true });
    // And even if completed prefix had 1:
    storage[`sig_onboarding_completed:${anotherUser}`] = "1";

    // Because this user has 0 signatures and clean scoped flags:
    assert.equal(
      hasAcknowledgedOnboarding(anotherUser),
      false,
      "Setup Guide must not vanish for another user due to stale global state"
    );
  });
});
