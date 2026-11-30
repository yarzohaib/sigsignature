import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { getWorkspaceErrorMessage } from "@/app/lib/api";

describe("[Validation Logic] [Google Workspace Setup] Domain & Admin Email Validation", () => {
  it("maps WORKSPACE_DOMAIN_HAS_AT_SYMBOL to targeted @ symbol guidance", () => {
    const errorMsg = getWorkspaceErrorMessage("WORKSPACE_DOMAIN_HAS_AT_SYMBOL");
    assert.equal(
      errorMsg,
      "Enter your domain name only, without an @ symbol (for example: company.com)."
    );
  });

  it("maps WORKSPACE_ADMIN_DOMAIN_MISMATCH to domain matching error message", () => {
    const errorMsg = getWorkspaceErrorMessage("WORKSPACE_ADMIN_DOMAIN_MISMATCH");
    assert.equal(
      errorMsg,
      "Admin email must be an address on the specified company domain."
    );
  });

  it("maps WORKSPACE_FREE_MAIL_DOMAIN strictly when free provider is entered", () => {
    const errorMsg = getWorkspaceErrorMessage("WORKSPACE_FREE_MAIL_DOMAIN");
    assert.equal(
      errorMsg,
      "Free mail providers such as gmail.com are not supported. Enter your company domain."
    );
  });

  it("maps WORKSPACE_BAD_DOMAIN to valid company domain guidance", () => {
    const errorMsg = getWorkspaceErrorMessage("WORKSPACE_BAD_DOMAIN");
    assert.equal(
      errorMsg,
      "Enter a valid company domain (for example: company.com)."
    );
  });

  it("verifies WorkspacePushPanel disables Continue button until fields are valid and uses brand toast", () => {
    const fs = require("node:fs");
    const path = require("node:path");
    const componentPath = path.resolve(
      __dirname,
      "../src/components/team/WorkspacePushPanel.tsx"
    );
    const content = fs.readFileSync(componentPath, "utf-8");

    // Button disabled state
    assert.ok(
      content.includes("disabled={busy !== null || !isFormValid}"),
      "Continue button must be disabled when form is not valid"
    );
    assert.ok(
      content.includes("disabled:cursor-not-allowed"),
      "Continue button must have disabled:cursor-not-allowed style"
    );

    // Uses brand toast for error feedback
    assert.ok(
      content.includes('import { toast } from "@/lib/toast"'),
      "WorkspacePushPanel must import brand toast"
    );
    assert.ok(
      content.includes("toast.error(firstError)"),
      "WorkspacePushPanel must dispatch brand toast on validation error"
    );
    assert.ok(
      content.includes("toast.error(errMessage)"),
      "WorkspacePushPanel must dispatch brand toast on API claim rejection"
    );

    // Renders inline helper labels for inputs
    assert.ok(
      content.includes("text-rose-500"),
      "WorkspacePushPanel must display inline helper labels on error"
    );
  });
});
