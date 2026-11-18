import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

describe("[Business Logic & Quota Bypass] [Template Editor (/templates)] Free Plan Quota Enforcement (z8tvbhxrx3)", () => {
  const templateEditorPath = path.join(
    process.cwd(),
    "src/components/templates/TemplateEditor.tsx"
  );
  const saveSuccessModalPath = path.join(
    process.cwd(),
    "src/components/signatures/SaveSuccessModal.tsx"
  );
  const lifetimeTrackerPath = path.join(
    process.cwd(),
    "src/lib/signatures/lifetimeTracker.ts"
  );
  const backendSignatureServicePath = path.resolve(
    process.cwd(),
    "../ERP-BACKEND/src/services/signature.service.js"
  );

  it("verifies TemplateEditor redirects to /signatures on SaveSuccessModal dismissal", () => {
    assert.ok(fs.existsSync(templateEditorPath), "TemplateEditor.tsx must exist");
    const content = fs.readFileSync(templateEditorPath, "utf-8");

    // Check SaveSuccessModal onClose routes to /signatures
    assert.ok(
      content.includes('router.push("/signatures")'),
      "TemplateEditor must navigate to /signatures on modal dismissal"
    );
  });

  it("verifies TemplateEditor disables Save button and displays a quota limit banner when quota is reached for new creations", () => {
    const content = fs.readFileSync(templateEditorPath, "utf-8");

    // Check isLimitReachedForNew logic
    assert.ok(
      content.includes("isLimitReachedForNew"),
      "TemplateEditor must determine if limit is reached for new signatures"
    );
    assert.ok(
      content.includes("Free Plan Limit Reached (3 of 3 Signatures Used)"),
      "TemplateEditor must render quota limit banner"
    );
    assert.ok(
      content.includes("disabled={isSaving || isUploadingPhoto || isUploadingLogo || isLimitReachedForNew}"),
      "Save buttons must be disabled when isLimitReachedForNew is true"
    );
    assert.ok(
      content.includes("Quota Reached (3/3)"),
      "Save button text must reflect quota reached state"
    );
  });

  it("verifies lifetimeTracker inspects cached signature counts alongside lifetime counts", () => {
    assert.ok(fs.existsSync(lifetimeTrackerPath), "lifetimeTracker.ts must exist");
    const content = fs.readFileSync(lifetimeTrackerPath, "utf-8");

    assert.ok(
      content.includes("sig_cached_signatures_count_"),
      "isSignatureLimitReached must inspect per-user cached count"
    );
    assert.ok(
      content.includes("Math.max(activeCount, lifetime, cachedCount) >= 3"),
      "isSignatureLimitReached must evaluate maximum across active, lifetime, and cached count against limit of 3"
    );
  });

  it("verifies Backend Signature Service enforces 403 Forbidden with SIGNATURE_LIMIT_REACHED on create", () => {
    assert.ok(
      fs.existsSync(backendSignatureServicePath),
      "ERP-BACKEND signature.service.js must exist"
    );
    const content = fs.readFileSync(backendSignatureServicePath, "utf-8");

    assert.ok(
      content.includes("lifetimeCount >= limit"),
      "Backend must verify lifetimeCount against limit"
    );
    assert.ok(
      content.includes("SIGNATURE_LIMIT_REACHED"),
      "Backend must throw SIGNATURE_LIMIT_REACHED error"
    );
    assert.ok(
      content.includes("ForbiddenError"),
      "Backend must return ForbiddenError (403)"
    );
  });
});
