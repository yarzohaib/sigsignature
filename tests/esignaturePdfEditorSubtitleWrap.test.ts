import { test, describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

describe("E-Signature PDF Editor Subtitle Text Wrapping Verification", () => {
  const workspacePath = path.resolve(
    __dirname,
    "../src/components/esignature/PdfSignerWorkspace.tsx"
  );
  const content = fs.readFileSync(workspacePath, "utf-8");

  it("verifies subtitle paragraph is not wrapped in a truncated container", () => {
    // Ensure the subtitle is not inside a container with 'truncate' class
    const headerSectionMatch = content.match(
      /Document Header[\s\S]*?Select tool, place on PDF[\s\S]*?Field to Place/
    );
    assert.ok(headerSectionMatch, "Header section should exist");
    const headerSnippet = headerSectionMatch[0];

    // Subtitle paragraph must have break-words or leading-relaxed and not be clipped
    assert.match(
      headerSnippet,
      /<p className="text-xs text-slate-500 mt-1\.5 leading-relaxed break-words">[\s\S]*?Select tool, place on PDF, drag to move, and resize handles\.[\s\S]*?<\/p>/
    );

    // Verify fileName has truncate, while the subtitle container allows full width wrapping
    assert.match(
      headerSnippet,
      /<h4[^>]*?truncate[^>]*?>[\s\S]*?\{fileName\}[\s\S]*?<\/h4>/
    );
  });
});
