import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

describe("[UI/UX Polish] [Settings Security] Remove Dummy Toggle Switch and Right-Align Coming Soon Badge for Two-Step Verification (z8tvbhya45)", () => {
  const securityCardPath = path.join(process.cwd(), "src/components/settings/SecurityCard.tsx");

  it("verifies SecurityCard has removed the disabled toggle switch", () => {
    assert.ok(fs.existsSync(securityCardPath), "SecurityCard.tsx must exist");
    const content = fs.readFileSync(securityCardPath, "utf-8");

    // Verify Two-step verification section exists
    assert.ok(content.includes("Two-step verification"), "Must include 'Two-step verification'");

    // Verify toggle switch role and switch styling are completely removed
    assert.ok(!content.includes('role="switch"'), "Disabled dummy toggle switch must be removed completely");
    assert.ok(!content.includes("translate-x-0"), "Toggle switch knob styling must be removed");
  });

  it("verifies Coming soon badge is positioned on the far right cleanly aligned with right-hand controls", () => {
    const content = fs.readFileSync(securityCardPath, "utf-8");

    const twoStepHeadingIdx = content.indexOf("Two-step verification Row");
    assert.ok(twoStepHeadingIdx !== -1, "Two-step verification Row comment must be in component");

    // The snippet for Two-step row
    const rowSnippet = content.slice(twoStepHeadingIdx, twoStepHeadingIdx + 700);

    // Parent container must be flex justify-between
    assert.ok(rowSnippet.includes("justify-between"), "Row must use justify-between layout");
    assert.ok(rowSnippet.includes("Coming soon"), "Coming soon badge must be present in the row");
  });
});
