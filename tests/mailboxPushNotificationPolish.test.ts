import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

test("[UX and Notification & Feedback] Push to Gmail and Zoho Polish (z8tvbhya1r & z8tvbhya44)", async (t) => {
  const signaturesPagePath = path.join(process.cwd(), "src/app/(app)/signatures/page.tsx");
  const signaturesCode = fs.readFileSync(signaturesPagePath, "utf-8");

  const flashToastPath = path.join(process.cwd(), "src/components/common/FlashToast.tsx");
  const flashToastCode = fs.readFileSync(flashToastPath, "utf-8");

  const toastPath = path.join(process.cwd(), "src/lib/toast.ts");
  const toastCode = fs.readFileSync(toastPath, "utf-8");

  await t.test("FlashToast supports warning type with action button and loading type with spinner", () => {
    assert.ok(flashToastCode.includes('toast.type === "warning"'), "FlashToast must render a warning state");
    assert.ok(flashToastCode.includes('toast.type === "loading"'), "FlashToast must render a loading state");
    assert.ok(flashToastCode.includes("animate-spin"), "Loading toast must render a spinner");
    assert.ok(flashToastCode.includes("toast.action"), "Warning toast must support action link");
    assert.ok(toastCode.includes('"warning"'), "ToastType must include warning");
    assert.ok(toastCode.includes('"loading"'), "ToastType must include loading");
  });

  await t.test("handlePushToGmail and handlePushToZoho show warning toast with Go to Settings link when disconnected", () => {
    assert.ok(
      signaturesCode.includes('toast.warning("Connect Gmail in Settings first, then try again."'),
      "Gmail disconnect must trigger toast.warning"
    );
    assert.ok(
      signaturesCode.includes('toast.warning("Connect Zoho Mail in Settings first, then try again."'),
      "Zoho disconnect must trigger toast.warning"
    );
    assert.ok(
      signaturesCode.includes('label: "Go to Settings"') && signaturesCode.includes('href: "/settings"'),
      "Toast must include direct link to /settings"
    );
  });

  await t.test("handlePushToGmail and handlePushToZoho show in-flight loading toast and update to success toast", () => {
    assert.ok(
      signaturesCode.includes('toast.loading("Syncing signature with Gmail..."'),
      "Pushing to Gmail must show immediate loading toast"
    );
    assert.ok(
      signaturesCode.includes('toast.loading("Syncing signature with Zoho Mail..."'),
      "Pushing to Zoho Mail must show immediate loading toast"
    );
    assert.ok(
      signaturesCode.includes('type: "success"'),
      "Successful push must smoothly update to success toast"
    );
  });
});
