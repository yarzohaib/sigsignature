import { test, describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

describe("Team Signatures Member Card Delete Trash Icon Verification", () => {
  const cardPath = path.resolve(
    __dirname,
    "../src/components/team/TeamMemberCard.tsx"
  );
  const content = fs.readFileSync(cardPath, "utf-8");

  it("verifies three dots menu is replaced with a clear SVG trash icon", () => {
    // Should NOT have three dots circles
    assert.doesNotMatch(content, /<circle cx="12" cy="5" r="1\.5"/);
    assert.doesNotMatch(content, /<circle cx="12" cy="12" r="1\.5"/);
    assert.doesNotMatch(content, /<circle cx="12" cy="19" r="1\.5"/);

    // Should have direct delete trash button
    assert.match(content, /aria-label="Delete signature"/);
    assert.match(content, /title="Delete signature"/);
    assert.match(content, /onClick=\{[()=>\s]*onDelete\(member\)\}/);

    // Should render SVG trash can path
    assert.match(content, /<path d="M3 6h18"/);
    assert.match(content, /<path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/);
  });
});
