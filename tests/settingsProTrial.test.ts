import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

describe("Settings Page Plan & Usage Pro Trial Status", () => {
  const planUsageCardPath = path.join(
    process.cwd(),
    "src/components/settings/PlanUsageCard.tsx"
  );
  const settingsPagePath = path.join(
    process.cwd(),
    "src/app/(app)/settings/page.tsx"
  );

  const planCardContent = fs.readFileSync(planUsageCardPath, "utf-8");
  const settingsContent = fs.readFileSync(settingsPagePath, "utf-8");

  test("PlanUsageCard supports isProTrial and trialDaysRemaining props", () => {
    assert.match(planCardContent, /isProTrial\?: boolean;/);
    assert.match(planCardContent, /trialDaysRemaining\?: number \| null;/);
    // Shows Pro Plan (Trial) badge when trial is active
    assert.match(planCardContent, /Pro Plan \(Trial\)/);
    // Displays trial days remaining
    assert.match(planCardContent, /\{trialDaysRemaining \?\? 30\}d left/);
    // Shows unlimited signatures
    assert.match(planCardContent, /Unlimited/);
    assert.match(planCardContent, /signatures unlocked/);
    // Links to pro plans
    assert.match(planCardContent, /View Pro Plans/);
  });

  test("Settings page correctly derives isProTrial and trialDaysRemaining from active user and account data", () => {
    assert.match(settingsContent, /const currentUser = accountData\?\.user \|\|/);
    assert.match(settingsContent, /currentUser\?\.isProTrialActive/);
    assert.match(settingsContent, /currentUser\?\.proTrialUntil/);
    assert.match(settingsContent, /isProTrial=\{isProTrial\}/);
    assert.match(settingsContent, /trialDaysRemaining=\{trialDaysRemaining\}/);
  });
});
