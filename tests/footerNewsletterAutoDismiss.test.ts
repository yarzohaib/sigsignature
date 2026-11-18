import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

describe("[UI/UX Polish] [Footer Newsletter] Redesign Success State and Auto-Dismiss (z8tvbhy779)", () => {
  const stayPath = path.join(process.cwd(), "src/components/landing/StayInTheLoop.tsx");

  it("verifies StayInTheLoop has auto-dismiss timer between 4 to 5 seconds", () => {
    assert.ok(fs.existsSync(stayPath), "StayInTheLoop.tsx must exist");
    const content = fs.readFileSync(stayPath, "utf-8");

    // Check timer hooks
    assert.ok(content.includes("dismissTimerRef") || content.includes("resetTimerRef"), "Must manage auto-dismiss timer");
    assert.ok(content.includes("setTimeout"), "Must use setTimeout for auto-dismissal");
    assert.ok(content.includes("clearTimeout"), "Must clean up timers on unmount / state change");

    // Check 4 to 5 second duration range
    const timeoutMatches = content.match(/setTimeout\s*\(\s*[^,]+,\s*(\d+)\s*\)/g);
    assert.ok(timeoutMatches && timeoutMatches.length > 0, "Must have setTimeout calls for dismissal");

    const durations = timeoutMatches.map((m) => {
      const match = m.match(/(\d+)/);
      return match ? parseInt(match[1], 10) : 0;
    });

    const has4to5sTimer = durations.some((ms) => ms >= 4000 && ms <= 5000);
    assert.ok(has4to5sTimer, "Must have an auto-dismiss timer in the 4000ms - 5000ms range (4 to 5 seconds)");
  });

  it("verifies redesigned polished badge styling with accent badge icon and smooth transitions", () => {
    const content = fs.readFileSync(stayPath, "utf-8");

    // Check badge styling
    assert.ok(content.includes("rounded-full"), "Must maintain pill / rounded-full shape");
    assert.ok(content.includes("bg-gradient-to-br from-[#245FD4] to-[#022977]") || content.includes("bg-gradient-to-"), "Must have branded accent icon badge");
    assert.ok(content.includes("shadow-"), "Must have subtle elevation / shadow");
    assert.ok(content.includes("border-blue-200") || content.includes("border"), "Must have soft border");

    // Check smooth entrance and exit animations
    assert.ok(content.includes("isDismissing"), "Must handle dismissing transition state");
    assert.ok(content.includes("transition-all"), "Must include smooth transitions");
    assert.ok(content.includes("opacity-0") && content.includes("opacity-100"), "Must animate opacity");
    assert.ok(content.includes("scale-95") && content.includes("scale-100"), "Must animate scale");
    assert.ok(content.includes("animate-in fade-in"), "Must have smooth entrance animation");
  });
});
