import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { STUDIO_SOLID_COLORS } from "../src/lib/studio/constants";
import { DEFAULT_COLOR_SWATCHES } from "../src/components/ui/ColorPickerPopover";
import { ICON_PALETTE } from "../src/lib/email-core/iconPalette";

describe("Design Studio Solid Colors: Black Swatch & Textual Default Color Consistency", () => {
  const root = path.resolve(__dirname, "..");

  test("STUDIO_SOLID_COLORS includes pure black (#000000) as a solid color swatch", () => {
    assert.ok(
      STUDIO_SOLID_COLORS.includes("#000000"),
      "STUDIO_SOLID_COLORS must contain #000000"
    );
    assert.equal(
      STUDIO_SOLID_COLORS[0],
      "#000000",
      "Pure black (#000000) should be the first solid color preset"
    );
  });

  test("ColorPickerPopover DEFAULT_COLOR_SWATCHES includes #000000", () => {
    assert.ok(
      DEFAULT_COLOR_SWATCHES.includes("#000000"),
      "DEFAULT_COLOR_SWATCHES must include #000000"
    );
  });

  test("ICON_PALETTE includes '000000' for email icon deliverability", () => {
    assert.ok(
      ICON_PALETTE.includes("000000"),
      "ICON_PALETTE must include 000000"
    );
  });

  test("FloatingToolbar source code includes black fallback for text elements and maps STUDIO_SOLID_COLORS", () => {
    const toolbarSrc = fs.readFileSync(
      path.join(root, "src/components/studio/FloatingToolbar.tsx"),
      "utf-8"
    );

    // Floating toolbar trigger must show #000000 for text elements when color is not explicitly set
    assert.match(
      toolbarSrc,
      /color \|\| \(elementType === "text" \? "#000000" : "#245FD4"\)/,
      "FloatingToolbar button background must default to #000000 for text elements"
    );

    // Floating toolbar dropdown must map STUDIO_SOLID_COLORS
    assert.match(
      toolbarSrc,
      /STUDIO_SOLID_COLORS\.map/,
      "FloatingToolbar dropdown must map STUDIO_SOLID_COLORS"
    );
  });

  test("Design Studio page.tsx initializes new text and team field elements with color: '#000000'", () => {
    const pageSrc = fs.readFileSync(
      path.join(root, "src/app/design-studio/page.tsx"),
      "utf-8"
    );

    // handleAddText creates text with color: "#000000"
    assert.match(
      pageSrc,
      /function handleAddText\(\)[\s\S]*?color:\s*"#000000"/,
      "handleAddText must initialize new text element with color: #000000"
    );

    // handleAddTeamField creates text with color: "#000000"
    assert.match(
      pageSrc,
      /function handleAddTeamField[\s\S]*?color:\s*"#000000"/,
      "handleAddTeamField must initialize new team field element with color: #000000"
    );

    // FloatingToolbar color prop in page.tsx must default text elements to #000000
    assert.match(
      pageSrc,
      /selectedElement\.type === "text"\s*\?\s*"#000000"/,
      "FloatingToolbar in page.tsx must pass #000000 for text elements"
    );

    // Left sidebar SOLID COLORS activeColor must default text elements to #000000
    assert.match(
      pageSrc,
      /\(selectedElement\.type === "text"\s*\?\s*"#000000"\s*:\s*state\.themeColor\)/,
      "SOLID COLORS sidebar in page.tsx must highlight #000000 for text elements"
    );
  });

  test("EditDetailsModal text color defaults to #000000", () => {
    const modalSrc = fs.readFileSync(
      path.join(root, "src/components/studio/EditDetailsModal.tsx"),
      "utf-8"
    );

    assert.match(
      modalSrc,
      /\(selectedElement as FreeTextElement\)\.color \|\| "#000000"/,
      "EditDetailsModal should default text color to #000000"
    );
  });
});
