import { afterEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { parseTrackingConsent } from "../src/lib/analytics/consent";
import { updateConsentMode, pushDataLayerEvent } from "../src/lib/analytics/events";

describe("Google Analytics 4 & Google Tag Integration", () => {
  const rootDir = path.resolve(__dirname, "..");
  const browser = global as unknown as { window?: Window };

  afterEach(() => {
    delete browser.window;
  });

  it("configures the active stream with advertising features disabled", () => {
    const source = fs.readFileSync(path.join(rootDir, "src/components/analytics/GoogleAnalytics.tsx"), "utf-8");
    assert.match(source, /gaId = process.env.NEXT_PUBLIC_GA_ID \|\| "G-MZM2JLRVWY"/);

    const tags = fs.readFileSync(path.join(rootDir, "src/components/analytics/DeferredGoogleTags.tsx"), "utf-8");
    assert.match(tags, /window\.gtag\("config", gaId/);
    assert.match(tags, /analytics_storage: "denied"/);
    assert.match(tags, /allow_ad_personalization_signals: false/);
  });

  it("preserves prior analytics choices and treats unknown values as undecided", () => {
    assert.equal(parseTrackingConsent("all"), "analytics");
    assert.equal(parseTrackingConsent("analytics"), "analytics");
    assert.equal(parseTrackingConsent("essential"), "essential");
    assert.equal(parseTrackingConsent('{"essential":true,"preferences":false,"analytics":true}'), "analytics");
    assert.equal(parseTrackingConsent('{"essential":true,"preferences":true,"analytics":false}'), "essential");
    assert.equal(parseTrackingConsent('{"essential":true,"analytics":"true"}'), null);
    assert.equal(parseTrackingConsent("invalid"), null);
    assert.equal(parseTrackingConsent(null), null);
  });

  it("queues custom events only after analytics opt-in", () => {
    let choice = "essential";
    const dataLayer: unknown[] = [];
    browser.window = {
      localStorage: { getItem: () => choice },
      dataLayer,
    } as unknown as Window;

    pushDataLayerEvent("test_event");
    assert.equal(dataLayer.length, 0);

    choice = "analytics";
    pushDataLayerEvent("test_event");
    assert.equal(dataLayer.length, 1);
  });

  it("updates analytics consent independently of advertising storage", () => {
    const calls: unknown[][] = [];
    browser.window = {
      dataLayer: [],
      gtag: (...args: unknown[]) => calls.push(args),
    } as unknown as Window;

    updateConsentMode(true);
    updateConsentMode(false);
    assert.deepEqual(calls, [
      ["consent", "update", {
        ad_storage: "denied",
        ad_user_data: "denied",
        ad_personalization: "denied",
        analytics_storage: "granted",
      }],
      ["consent", "update", {
        ad_storage: "denied",
        ad_user_data: "denied",
        ad_personalization: "denied",
        analytics_storage: "denied",
      }],
    ]);
  });
});
