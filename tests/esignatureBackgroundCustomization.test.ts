import { test, describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

describe("E-Signature Draw and Type Background Color Customization", () => {
  const drawPath = path.resolve(
    __dirname,
    "../src/components/esignature/DrawSignatureWorkspace.tsx"
  );
  const typePath = path.resolve(
    __dirname,
    "../src/components/esignature/TypeSignatureWorkspace.tsx"
  );
  const constantsPath = path.resolve(
    __dirname,
    "../src/components/esignature/esignatureBackgroundConstants.ts"
  );

  const drawContent = fs.readFileSync(drawPath, "utf-8");
  const typeContent = fs.readFileSync(typePath, "utf-8");
  const constantsContent = fs.readFileSync(constantsPath, "utf-8");

  it("verifies background presets constant contains diverse swatches and transparent option", () => {
    assert.ok(
      constantsContent.includes('id: "transparent"'),
      "Should include transparent preset"
    );
    assert.ok(
      constantsContent.includes('id: "white"'),
      "Should include white preset"
    );
    assert.ok(
      constantsContent.includes('SIGNATURE_BACKGROUND_PRESETS'),
      "Should export SIGNATURE_BACKGROUND_PRESETS"
    );
  });

  it("verifies DrawSignatureWorkspace provides color swatches and custom ColorPickerPopover", () => {
    assert.ok(
      drawContent.includes("SIGNATURE_BACKGROUND_PRESETS"),
      "Draw workspace should import SIGNATURE_BACKGROUND_PRESETS"
    );
    assert.ok(
      drawContent.includes("ColorPickerPopover"),
      "Draw workspace should provide ColorPickerPopover for custom background"
    );
    assert.ok(
      drawContent.includes("setCustomBgColor"),
      "Draw workspace should support customBgColor state"
    );
    // Canvas background updates in real time
    assert.ok(
      drawContent.includes("backgroundColor:"),
      "Draw canvas container should set background color inline dynamically"
    );
  });

  it("verifies TypeSignatureWorkspace provides color swatches and custom ColorPickerPopover", () => {
    assert.ok(
      typeContent.includes("SIGNATURE_BACKGROUND_PRESETS"),
      "Type workspace should import SIGNATURE_BACKGROUND_PRESETS"
    );
    assert.ok(
      typeContent.includes("ColorPickerPopover"),
      "Type workspace should provide ColorPickerPopover for custom background"
    );
    assert.ok(
      typeContent.includes("setCustomBgColor"),
      "Type workspace should support customBgColor state"
    );
    // Preview card background updates in real time
    assert.ok(
      typeContent.includes("backgroundColor:"),
      "Type live preview container should set background color inline dynamically"
    );
  });

  it("verifies redundant dropdown and redundant enter button are removed", () => {
    // Both workspaces must not render the redundant Select dropdown for background
    assert.strictEqual(
      drawContent.includes("Quick Dropdown Alternative"),
      false,
      "Draw workspace should not render redundant background dropdown"
    );
    assert.strictEqual(
      typeContent.includes("Quick Dropdown Alternative"),
      false,
      "Type workspace should not render redundant background dropdown"
    );

    // Type workspace must not have the redundant Enter button next to full name
    assert.strictEqual(
      typeContent.includes(">Enter</button>"),
      false,
      "Type workspace should not have redundant Enter button"
    );
    assert.ok(
      typeContent.includes("w-full rounded-lg border px-4 py-2.5"),
      "Type workspace input should span cleanly"
    );
  });
});
