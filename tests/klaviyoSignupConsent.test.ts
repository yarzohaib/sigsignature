import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

test("Signup Page Klaviyo Newsletter Consent Integration", async (t) => {
  const signupPagePath = path.resolve(__dirname, "../src/app/(Auth)/signup/page.tsx");
  const signupPageContent = fs.readFileSync(signupPagePath, "utf-8");

  const apiPath = path.resolve(__dirname, "../src/app/lib/api.ts");
  const apiContent = fs.readFileSync(apiPath, "utf-8");

  await t.test("SignupPayload includes optional subscribeNewsletter field", () => {
    assert.match(
      apiContent,
      /export\s+interface\s+SignupPayload\s*\{[\s\S]*?subscribeNewsletter\?:\s*boolean;[\s\S]*?\}/,
      "SignupPayload interface in api.ts must include subscribeNewsletter?: boolean"
    );
  });

  await t.test("SignupFormState tracks subscribeNewsletter boolean defaulting to false", () => {
    assert.match(
      signupPageContent,
      /type\s+SignupFormState\s*=\s*\{[\s\S]*?subscribeNewsletter:\s*boolean;[\s\S]*?\}/,
      "SignupFormState must include subscribeNewsletter boolean"
    );

    assert.match(
      signupPageContent,
      /const\s+initialForm:\s*SignupFormState\s*=\s*\{[\s\S]*?subscribeNewsletter:\s*false,[\s\S]*?\}/,
      "initialForm must default subscribeNewsletter to false"
    );
  });

  await t.test("Signup form renders 'Send me tips and updates' checkbox matching brand style", () => {
    assert.match(
      signupPageContent,
      /id="signup-subscribe-newsletter"/,
      "Must have an input checkbox with id 'signup-subscribe-newsletter'"
    );

    assert.match(
      signupPageContent,
      /Send me tips and updates/,
      "Must contain label 'Send me tips and updates'"
    );

    assert.match(
      signupPageContent,
      /className="[^"]*h-4\s+w-4\s+rounded\s+border-line\s+accent-brand[^"]*"/,
      "Checkbox styling must match brand checkbox styling"
    );
  });

  await t.test("Signup submit handler passes subscribeNewsletter to signupUser API call", () => {
    assert.match(
      signupPageContent,
      /await\s+signupUser\(\s*\{[\s\S]*?subscribeNewsletter:\s*form\.subscribeNewsletter[\s\S]*?\}\)/,
      "signupUser invocation must forward form.subscribeNewsletter"
    );
  });
});
