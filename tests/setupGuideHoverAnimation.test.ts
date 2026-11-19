import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

test("Dashboard Setup Guide Step Card Hover Scale and Glow State", async (t) => {
  const componentPath = path.resolve(
    __dirname,
    "../src/components/dashboard/GettingStartedModal.tsx"
  );
  const content = fs.readFileSync(componentPath, "utf-8");

  await t.test("Step card <li> includes group class for coordinated hover interaction", () => {
    assert.match(
      content,
      /<li[^>]*className=\{`group\s+flex\s+flex-col/,
      "The step card <li> element must have the 'group' class applied for parent-hover effects"
    );
  });

  await t.test("Circular action icon includes hover/group-hover scale micro-interaction (scale-105)", () => {
    assert.match(
      content,
      /group-hover:scale-105/,
      "The circular icon must scale up subtly on step card hover"
    );
    assert.match(
      content,
      /duration-200/,
      "The transition duration must be 200ms"
    );
    assert.match(
      content,
      /ease-out/,
      "The transition timing function must be ease-out"
    );
  });

  await t.test("Circular action icon applies brand glow/tint and hardware acceleration", () => {
    assert.match(
      content,
      /transform-gpu|will-change-transform/,
      "Must include hardware acceleration flags to prevent layout shifts/reflow"
    );
    assert.match(
      content,
      /shadow-\[0_0_14px_rgba\(36,95,212/,
      "Must apply brand blue glow ring shadow on hover"
    );
  });
});
