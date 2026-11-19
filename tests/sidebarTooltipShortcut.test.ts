import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

test("Navigation Sidebar Expand/Collapse Tooltip Shortcut Consistency", async (t) => {
  const sidebarPath = path.resolve(
    __dirname,
    "../src/components/dashboard/DashboardSidebar.tsx"
  );
  const content = fs.readFileSync(sidebarPath, "utf-8");

  await t.test("Expand sidebar tooltip title includes keyboard shortcut", () => {
    assert.match(
      content,
      /title=\{\s*isCollapsed\s*\?\s*"Expand sidebar \(Cmd \+ B \/ Ctrl \+ B\)"\s*:\s*"Sig Signature Dashboard"\s*\}/,
      "Expand sidebar title tooltip must show 'Expand sidebar (Cmd + B / Ctrl + B)'"
    );
  });

  await t.test("Expand sidebar aria-label includes keyboard shortcut", () => {
    assert.match(
      content,
      /aria-label=\{\s*isCollapsed\s*\?\s*"Expand sidebar \(Cmd \+ B\)"\s*:\s*"Sig Signature Dashboard"\s*\}/,
      "Expand sidebar aria-label must include '(Cmd + B)' matching Collapse sidebar format"
    );
  });

  await t.test("Collapse sidebar tooltip maintains matching shortcut text", () => {
    assert.match(
      content,
      /title="Collapse sidebar \(Cmd \+ B \/ Ctrl \+ B\)"/,
      "Collapse sidebar must maintain 'Collapse sidebar (Cmd + B / Ctrl + B)'"
    );
    assert.match(
      content,
      /aria-label="Collapse sidebar \(Cmd \+ B\)"/,
      "Collapse sidebar must maintain 'Collapse sidebar (Cmd + B)'"
    );
  });
});
