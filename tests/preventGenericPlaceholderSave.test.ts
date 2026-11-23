import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  isGenericPlaceholder,
  hasValidSignatureIdentity,
  GENERIC_PLACEHOLDERS,
} from "../src/lib/validation";

describe("[Business Logic & Validation] [Design Studio] Prevent Saving Signatures with Only Generic Dummy Placeholders", () => {
  const root = process.cwd();
  const designStudioPath = path.join(root, "src/app/design-studio/page.tsx");
  const templateEditorPath = path.join(root, "src/components/templates/TemplateEditor.tsx");

  it("identifies generic placeholder strings correctly", () => {
    assert.equal(isGenericPlaceholder("Your text here"), true);
    assert.equal(isGenericPlaceholder("Full Name"), true);
    assert.equal(isGenericPlaceholder("hello@example.com"), true);
    assert.equal(isGenericPlaceholder("https://example.com"), true);
    assert.equal(isGenericPlaceholder("+1 (555) 000-0000"), true);
    assert.equal(isGenericPlaceholder(""), true);
    assert.equal(isGenericPlaceholder("   "), true);
    assert.equal(isGenericPlaceholder(null), true);
    assert.equal(isGenericPlaceholder(undefined), true);

    // Template default sample names and dummy emails should be flagged as generic placeholders
    assert.equal(isGenericPlaceholder("John Smith"), true);
    assert.equal(isGenericPlaceholder("john@company.com"), true);

    // Real user inputs should NOT be flagged as generic placeholders
    assert.equal(isGenericPlaceholder("Muhammad Zohaib"), false);
    assert.equal(isGenericPlaceholder("zohaib.khan@mycompany.com"), false);
    assert.equal(isGenericPlaceholder("https://mycompany.com"), false);
  });

  it("validates signature identity requiring at least a customized non-placeholder Name or Email", () => {
    // Both empty
    assert.equal(hasValidSignatureIdentity({ fullName: "", email: "" }), false);

    // Only generic placeholders
    assert.equal(
      hasValidSignatureIdentity({ fullName: "Full Name", email: "hello@example.com" }),
      false
    );
    assert.equal(
      hasValidSignatureIdentity({ fullName: "Your text here", email: "test@example.com" }),
      false
    );

    // Only dummy website / job title (missing valid personal identity)
    assert.equal(
      hasValidSignatureIdentity({ fullName: undefined, email: undefined }),
      false
    );

    // Valid personal Name provided
    assert.equal(
      hasValidSignatureIdentity({ fullName: "Muhammad Zohaib", email: "" }),
      true
    );

    // Valid business Email provided
    assert.equal(
      hasValidSignatureIdentity({ fullName: "", email: "zohaib@sigsignature.com" }),
      true
    );

    // Both valid
    assert.equal(
      hasValidSignatureIdentity({
        fullName: "Ali Aun",
        email: "ali@sigsignature.com",
      }),
      true
    );
  });

  it("enforces minimum content validation before save in Design Studio", () => {
    const studioContent = fs.readFileSync(designStudioPath, "utf-8");

    // Verifies Design Studio imports hasValidSignatureIdentity
    assert.ok(
      studioContent.includes("hasValidSignatureIdentity"),
      "Design Studio must import hasValidSignatureIdentity"
    );

    // Verifies Design Studio validates name and email elements before save
    assert.ok(
      studioContent.includes("hasValidSignatureIdentity({ fullName: effectiveName, email: effectiveEmail })"),
      "Design Studio must check hasValidSignatureIdentity before saving"
    );

    // Verifies toast message informs user
    assert.ok(
      studioContent.includes("Please add at least your Name or Email before saving your signature."),
      "Design Studio must warn user if only unedited placeholders exist"
    );
  });

  it("enforces minimum content validation before save in Template Editor", () => {
    const editorContent = fs.readFileSync(templateEditorPath, "utf-8");

    assert.ok(
      editorContent.includes("hasValidSignatureIdentity"),
      "Template Editor must import hasValidSignatureIdentity"
    );

    assert.ok(
      editorContent.includes("hasValidSignatureIdentity({ fullName: formData.fullName, email: formData.email })"),
      "Template Editor must check hasValidSignatureIdentity before saving"
    );
  });
});
