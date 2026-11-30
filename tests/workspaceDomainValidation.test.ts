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
});
