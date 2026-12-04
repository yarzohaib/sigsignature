import test from "node:test";
import assert from "node:assert/strict";
import { emailIconUrl } from "../src/lib/email-core";

test("Deliverability: emailIconUrl S3 Primary and SigSignature Fallback", async (t) => {
  const originalAssetBase = process.env.NEXT_PUBLIC_ASSET_BASE_URL;

  t.afterEach(() => {
    process.env.NEXT_PUBLIC_ASSET_BASE_URL = originalAssetBase;
  });

  await t.test("Uses AWS S3 URL for standard palette colors to protect domain reputation", () => {
    process.env.NEXT_PUBLIC_ASSET_BASE_URL = "https://sigsignature-prod-assets-2026.s3.ap-southeast-2.amazonaws.com";

    const phoneUrl = emailIconUrl("minimal", "#245FD4", "phone");
    assert.equal(
      phoneUrl,
      "https://sigsignature-prod-assets-2026.s3.ap-southeast-2.amazonaws.com/static/v2/minimal-245fd4-phone.png",
      "Should route to aged S3 bucket directly for palette color"
    );

    const linkedinUrl = emailIconUrl("circle", "163ba4", "linkedin");
    assert.equal(
      linkedinUrl,
      "https://sigsignature-prod-assets-2026.s3.ap-southeast-2.amazonaws.com/static/v2/circle-163ba4-linkedin.png"
    );
  });

  await t.test("Falls back to sigsignature.com dynamic endpoint for custom non-palette hex colors", () => {
    process.env.NEXT_PUBLIC_ASSET_BASE_URL = "https://sigsignature-prod-assets-2026.s3.ap-southeast-2.amazonaws.com";

    const customUrl = emailIconUrl("minimal", "#A855F7", "phone");
    assert.equal(
      customUrl,
      "https://www.sigsignature.com/api/icons/minimal/a855f7/phone.png",
      "Should fallback to dynamic endpoint for custom hex"
    );
  });

  await t.test("Falls back cleanly if NEXT_PUBLIC_ASSET_BASE_URL is not set", () => {
    delete process.env.NEXT_PUBLIC_ASSET_BASE_URL;

    const fallbackUrl = emailIconUrl("minimal", "#245FD4", "phone");
    assert.equal(
      fallbackUrl,
      "https://www.sigsignature.com/api/icons/minimal/245fd4/phone.png"
    );
  });

  await t.test("Routes white outline and minimal icons to dynamic endpoint to ensure high contrast on dark themes", () => {
    process.env.NEXT_PUBLIC_ASSET_BASE_URL = "https://sigsignature-prod-assets-2026.s3.ap-southeast-2.amazonaws.com";

    const whiteOutlineUrl = emailIconUrl("outline", "#FFFFFF", "linkedin");
    assert.equal(
      whiteOutlineUrl,
      "https://www.sigsignature.com/api/icons/outline/ffffff/linkedin.png",
      "White outline icons should bypass legacy S3 assets to avoid dark stroke inversion"
    );

    const whiteMinimalUrl = emailIconUrl("minimal", "#FFFFFF", "twitter");
    assert.equal(
      whiteMinimalUrl,
      "https://www.sigsignature.com/api/icons/minimal/ffffff/twitter.png",
      "White minimal icons should bypass legacy S3 assets to avoid dark glyph inversion"
    );

    const whiteFilledUrl = emailIconUrl("filled", "#FFFFFF", "linkedin");
    assert.equal(
      whiteFilledUrl,
      "https://sigsignature-prod-assets-2026.s3.ap-southeast-2.amazonaws.com/static/v2/filled-ffffff-linkedin.png",
      "White filled icons should continue to use S3"
    );
  });
});

test("Retina: icon PNGs are rendered at 2x+ of display size", async () => {
  const sharp = (await import("sharp")).default;
  const { buildIconSvg } = await import("../src/lib/email-core/iconSvg");
  const { ICON_RENDER_SIZE, ICON_S3_PREFIX } = await import("../src/lib/email-core/iconPalette");

  // Signatures display icons at up to ~40px; Retina needs >= 2x that.
  assert.ok(ICON_RENDER_SIZE >= 80, `render size ${ICON_RENDER_SIZE} is below 2x`);
  // Legacy 1x assets lived at "static/"; the prefix must be versioned so caches are busted.
  assert.notEqual(ICON_S3_PREFIX, "static");

  for (const network of ["linkedin", "twitter", "facebook", "instagram", "github"] as const) {
    const png = await sharp(Buffer.from(buildIconSvg("filled", "245fd4", network)), { density: 300 })
      .resize(ICON_RENDER_SIZE, ICON_RENDER_SIZE)
      .png()
      .toBuffer();
    const meta = await sharp(png).metadata();
    assert.equal(meta.width, ICON_RENDER_SIZE, `${network} width`);
    assert.equal(meta.height, ICON_RENDER_SIZE, `${network} height`);
  }
});
