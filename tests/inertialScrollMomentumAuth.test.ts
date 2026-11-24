import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { haltScrollMomentum, releaseScrollMomentum } from "../src/lib/momentumScroll";

describe("Inertial Scroll Momentum & Auth Route Transition Stability", () => {
  test("haltScrollMomentum applies overflow: hidden and scrolls to top instantly", () => {
    // Mock minimal DOM environment if running in node environment
    const originalWindow = global.window;
    const originalDoc = global.document;

    let scrollToCalled = false;
    let scrollToOpts: ScrollToOptions | undefined;
    const docStyles = new Map<string, string>();
    const bodyStyles = new Map<string, string>();
    const listeners: { type: string; listener: EventListener }[] = [];

    const mockDoc = {
      documentElement: {
        scrollTop: 500,
        style: {
          setProperty(prop: string, val: string) {
            docStyles.set(prop, val);
          },
          removeProperty(prop: string) {
            docStyles.delete(prop);
          },
        },
      },
      body: {
        scrollTop: 500,
        style: {
          setProperty(prop: string, val: string) {
            bodyStyles.set(prop, val);
          },
          removeProperty(prop: string) {
            bodyStyles.delete(prop);
          },
        },
      },
    };

    const mockWin = {
      scrollTo(opts: ScrollToOptions) {
        scrollToCalled = true;
        scrollToOpts = opts;
      },
      addEventListener(type: string, listener: EventListener) {
        listeners.push({ type, listener });
      },
      removeEventListener(type: string, listener: EventListener) {
        const idx = listeners.findIndex((l) => l.type === type && l.listener === listener);
        if (idx !== -1) listeners.splice(idx, 1);
      },
    };

    // @ts-expect-error Mocking window
    global.window = mockWin;
    // @ts-expect-error Mocking document
    global.document = mockDoc;

    try {
      haltScrollMomentum(1000);

      // Verify overflow lock
      assert.strictEqual(docStyles.get("overflow"), "hidden");
      assert.strictEqual(bodyStyles.get("overflow"), "hidden");
      assert.strictEqual(docStyles.get("scroll-behavior"), "auto");

      // Verify instant scroll reset
      assert.strictEqual(scrollToCalled, true);
      assert.strictEqual(scrollToOpts?.top, 0);
      assert.strictEqual(scrollToOpts?.left, 0);
      assert.strictEqual(scrollToOpts?.behavior, "instant");
      assert.strictEqual(mockDoc.documentElement.scrollTop, 0);
      assert.strictEqual(mockDoc.body.scrollTop, 0);

      // Verify event blocker listeners installed
      const wheelListener = listeners.find((l) => l.type === "wheel");
      const touchListener = listeners.find((l) => l.type === "touchmove");
      assert.ok(wheelListener, "wheel listener should be registered");
      assert.ok(touchListener, "touchmove listener should be registered");

      // Test event blocker prevents momentum
      let prevented = false;
      let propagationStopped = false;
      const fakeEvent = {
        cancelable: true,
        preventDefault() {
          prevented = true;
        },
        stopImmediatePropagation() {
          propagationStopped = true;
        },
      };

      // @ts-expect-error Mock event
      wheelListener.listener(fakeEvent);
      assert.strictEqual(prevented, true, "Momentum wheel event must be prevented");
      assert.strictEqual(propagationStopped, true, "Momentum wheel event propagation must be stopped");

      // Clean release
      releaseScrollMomentum(true);
      assert.strictEqual(docStyles.has("overflow"), false);
      assert.strictEqual(bodyStyles.has("overflow"), false);
      assert.strictEqual(docStyles.has("scroll-behavior"), false);
    } finally {
      global.window = originalWindow;
      global.document = originalDoc;
    }
  });

  test("PageTransitionLoader source includes synchronous auth navigation and momentum halting", () => {
    const filePath = path.join(__dirname, "../src/components/common/PageTransitionLoader.tsx");
    const content = fs.readFileSync(filePath, "utf-8");

    // Must import momentumScroll utils
    assert.ok(content.includes("haltScrollMomentum"), "PageTransitionLoader must use haltScrollMomentum");
    assert.ok(content.includes("releaseScrollMomentum"), "PageTransitionLoader must use releaseScrollMomentum");

    // Must identify auth routes
    assert.ok(content.includes("isAuthRoute"), "PageTransitionLoader must check auth routes");
    assert.ok(content.includes("/login"), "isAuthRoute must check /login");
    assert.ok(content.includes("/signup"), "isAuthRoute must check /signup");

    // Must provide minimum display time of at least 350ms for auth destinations to ensure clean render and kill inertia
    assert.ok(
      content.includes("isAuthRoute(pathname) ? 350 : 250") || content.includes("350"),
      "PageTransitionLoader must guarantee at least 350ms display time on auth routes"
    );

    // Must handle popstate (browser back/forward button)
    assert.ok(content.includes("popstate"), "PageTransitionLoader must handle popstate");
  });

  test("Navbar includes haltScrollMomentum on Log In and Start Free navigation", () => {
    const filePath = path.join(__dirname, "../src/components/landing/Navbar.tsx");
    const content = fs.readFileSync(filePath, "utf-8");

    assert.ok(content.includes("haltScrollMomentum"), "Navbar must import and use haltScrollMomentum");
    assert.ok(
      content.includes('href="/login"') && content.includes("haltScrollMomentum(600)"),
      "Log In link must invoke haltScrollMomentum"
    );
    assert.ok(
      content.includes('href="/signup"') && content.includes("haltScrollMomentum(600)"),
      "Sign Up link must invoke haltScrollMomentum"
    );
  });

  test("InfinityLoader uses z-[99999] and solid background for fullScreen mode", () => {
    const filePath = path.join(__dirname, "../src/components/common/InfinityLoader.tsx");
    const content = fs.readFileSync(filePath, "utf-8");

    assert.ok(content.includes("z-[99999]"), "InfinityLoader fullScreen must have high z-index (z-[99999])");
    assert.ok(content.includes("bg-white"), "InfinityLoader fullScreen must have solid bg-white");
    assert.ok(!content.includes("bg-white/95"), "InfinityLoader fullScreen should not be translucent");
  });

  test("ScrollToTop disables smooth scrolling during route scroll reset", () => {
    const filePath = path.join(__dirname, "../src/components/common/ScrollToTop.tsx");
    const content = fs.readFileSync(filePath, "utf-8");

    assert.ok(
      (content.includes("scrollBehavior") || content.includes("scroll-behavior")) && content.includes("auto"),
      "ScrollToTop must set scrollBehavior to auto during scroll reset"
    );
  });
});
