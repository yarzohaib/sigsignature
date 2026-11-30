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

  it("verifies both workspaces export with the selected background color", () => {
    // Draw workspace handleDownload
    assert.ok(
      drawContent.includes("expCtx.fillStyle = bgFill"),
      "Draw workspace export canvas should fill with chosen background color"
    );
    // Type workspace handleDownload
    assert.ok(
      typeContent.includes("backgroundColor: bgFill"),
      "Type workspace html-to-image export should use chosen background color"
    );
  });
});
