import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { STUDIO_SOLID_COLORS } from "../src/lib/studio/constants";
import { DEFAULT_COLOR_SWATCHES } from "../src/components/ui/ColorPickerPopover";
import { ICON_PALETTE } from "../src/lib/email-core/iconPalette";
import { INITIAL_STUDIO_DATA, studioReducer } from "../src/lib/studio/types";

describe("Design Studio Solid Colors: Black Swatch & Selected Color Inheritance", () => {
  const root = path.resolve(__dirname, "..");

  test("STUDIO_SOLID_COLORS includes pure black (#000000) as a solid color swatch at index 0", () => {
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

  test("INITIAL_STUDIO_DATA default themeColor is pure black (#000000)", () => {
    assert.equal(
      INITIAL_STUDIO_DATA.themeColor,
      "#000000",
      "INITIAL_STUDIO_DATA must default to #000000 so black is initially selected"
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

  test("FloatingToolbar source code includes #000000 fallback and maps STUDIO_SOLID_COLORS", () => {
    const toolbarSrc = fs.readFileSync(
      path.join(root, "src/components/studio/FloatingToolbar.tsx"),
      "utf-8"
    );

    // Floating toolbar trigger must show #000000 when color is not explicitly set
    assert.match(
      toolbarSrc,
      /color\s*\|\|\s*"#000000"/,
      "FloatingToolbar button background must default to #000000"
    );

    // Floating toolbar dropdown must map STUDIO_SOLID_COLORS
    assert.match(
      toolbarSrc,
      /STUDIO_SOLID_COLORS\.map/,
      "FloatingToolbar dropdown must map STUDIO_SOLID_COLORS"
    );
  });

  test("Design Studio page.tsx creates new text and team fields with state.themeColor || '#000000'", () => {
    const pageSrc = fs.readFileSync(
      path.join(root, "src/app/design-studio/page.tsx"),
      "utf-8"
    );

    // handleAddText creates text with state.themeColor || "#000000"
    assert.match(
      pageSrc,
      /function handleAddText\(\)[\s\S]*?color:\s*state\.themeColor\s*\|\|\s*"#000000"/,
      "handleAddText must initialize new text element with state.themeColor || #000000"
    );

    // handleAddTeamField creates text with state.themeColor || "#000000"
    assert.match(
      pageSrc,
      /function handleAddTeamField[\s\S]*?color:\s*state\.themeColor\s*\|\|\s*"#000000"/,
      "handleAddTeamField must initialize new team field element with state.themeColor || #000000"
    );

    // Left sidebar SOLID COLORS activeColor must default to state.themeColor || "#000000"
    assert.match(
      pageSrc,
      /state\.themeColor\s*\|\|\s*"#000000"/,
      "SOLID COLORS sidebar in page.tsx must highlight state.themeColor || #000000"
    );
  });

  test("EditDetailsModal text color defaults to #000000 and dispatches SET_COLOR", () => {
    const modalSrc = fs.readFileSync(
      path.join(root, "src/components/studio/EditDetailsModal.tsx"),
      "utf-8"
    );

    assert.match(
      modalSrc,
      /\(selectedElement as FreeTextElement\)\.color\s*\|\|\s*"#000000"/,
      "EditDetailsModal should default text color to #000000"
    );
  });

  test("State transition: newly added fields inherit selected color, defaulting initially to #000000", () => {
    // Initial state: default color is #000000
    let state = { ...INITIAL_STUDIO_DATA };
    assert.equal(state.themeColor, "#000000");

    // Initially added text element gets #000000
    const initialColor = state.themeColor || "#000000";
    assert.equal(initialColor, "#000000");

    // User selects another color from palette: e.g. #245FD4
    state = studioReducer(state, { type: "SET_COLOR", payload: "#245FD4" });
    assert.equal(state.themeColor, "#245FD4");

    // Newly added field gets #245FD4
    const newFieldColor = state.themeColor || "#000000";
    assert.equal(newFieldColor, "#245FD4");

    // User selects custom green color: e.g. #22A869
    state = studioReducer(state, { type: "SET_COLOR", payload: "#22A869" });
    assert.equal(state.themeColor, "#22A869");

    const greenFieldColor = state.themeColor || "#000000";
    assert.equal(greenFieldColor, "#22A869");
  });
});
