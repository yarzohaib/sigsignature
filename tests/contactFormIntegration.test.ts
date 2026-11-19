import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

test("Contact Form Integration to support@sigsignature.com", async (t) => {
  const contactFormPath = path.resolve(__dirname, "../src/components/contact/ContactForm.tsx");
  const contactFormContent = fs.readFileSync(contactFormPath, "utf-8");

  const apiPath = path.resolve(__dirname, "../src/app/lib/api.ts");
  const apiContent = fs.readFileSync(apiPath, "utf-8");

  await t.test("api.ts exports submitContactMessage connecting to /api/v1/contact", () => {
    assert.match(
      apiContent,
      /export\s+async\s+function\s+submitContactMessage/,
      "Must export submitContactMessage in api.ts"
    );
    assert.match(
      apiContent,
      /\/api\/v1\/contact/,
      "submitContactMessage must call /api/v1/contact"
    );
  });

  await t.test("ContactForm imports submitContactMessage and triggers it on valid submit", () => {
    assert.match(
      contactFormContent,
      /import\s*\{[^}]*submitContactMessage[^}]*\}\s*from\s*["']@\/app\/lib\/api["']/,
      "ContactForm must import submitContactMessage from api.ts"
    );
    assert.match(
      contactFormContent,
      /await\s+submitContactMessage\(\s*\{[\s\S]*?name[\s\S]*?email[\s\S]*?message[\s\S]*?\}\)/,
      "ContactForm handleSubmit must call submitContactMessage with form fields"
    );
  });

  await t.test("ContactForm handles server errors and displays informative error message", () => {
    assert.match(
      contactFormContent,
      /setErrorMessage\(\s*err\?\.message/,
      "ContactForm must catch errors and display server error message"
    );
  });
});
