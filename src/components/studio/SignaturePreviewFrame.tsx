"use client";

import {
  useEffect,
  useRef,
  useState,
  useImperativeHandle,
  forwardRef,
  useCallback,
  useMemo,
  useDeferredValue,
} from "react";
import { SIGNATURE_FONTS_HREF } from "@/lib/signatures/previewDocument";
import { withWebpSampleImages } from "@/lib/signatures/previewImages";

export interface SignaturePreviewFrameProps {
  html: string;
  className?: string;
  minHeight?: number;
  /**
   * Fixed aspect ratio for thumbnail/preview panel.
   * Defaults to "16 / 9". Set to false to disable scaling and render full height.
   */
  aspectRatio?: string | false;
  /**
   * Optional inner padding percentage (default: 0.92 for 8% breathing room around edges)
   */
  fitPadding?: number;
  /** Allow aspect-ratio previews to scale up when their content is smaller than the panel. */
  allowUpscale?: boolean;
  /** Measure the outer signature table instead of overflowing descendants. */
  preferTableBounds?: boolean;
  /**
   * Target container width when aspectRatio is false, used to auto-scale content down if it exceeds the viewport.
   */
  targetWidth?: number;
  /** Target height when aspectRatio is false, used to scale tall content to fit its preview area. */
  targetHeight?: number;
  /** Called when the unscaled HTML content dimensions have been measured. */
  onContentSizeChange?: (size: { width: number; height: number }) => void;
}

export interface SignaturePreviewFrameHandle {
  getIframe: () => HTMLIFrameElement | null;
  getDocument: () => Document | null;
}

// Global module caches to ensure instantaneous render without measurement pop-in on warm navigations
const SIGNATURE_SIZE_CACHE = new Map<string, { width: number; height: number }>();
let cachedPanelDimensions: { width: number; height: number } | null = null;

export const SignaturePreviewFrame = forwardRef<
  SignaturePreviewFrameHandle,
  SignaturePreviewFrameProps
>(function SignaturePreviewFrame(
  {
    html: rawHtml,
    className = "",
    minHeight = 120,
    aspectRatio = "16 / 9",
    fitPadding = 0.92,
    allowUpscale = false,
    preferTableBounds = false,
    targetWidth,
    targetHeight,
    onContentSizeChange,
  },
  ref
) {
  const containerRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  // On-screen preview only: show lightweight .webp copies of built-in sample avatars.
  const html = useMemo(() => withWebpSampleImages(rawHtml), [rawHtml]);
  const deferredHtml = useDeferredValue(html);
  const initialHtmlRef = useRef(html);

  const cachedContentSize = useMemo(() => {
    return SIGNATURE_SIZE_CACHE.get(html) || null;
  }, [html]);

  // Measured panel size
  const [panelSize, setPanelSize] = useState<{ width: number; height: number }>(() => {
    return cachedPanelDimensions || { width: 0, height: 0 };
  });

  // Measured content size inside iframe
  const [contentSize, setContentSize] = useState<{ width: number; height: number }>(() => {
    return cachedContentSize || { width: 0, height: 0 };
  });
  const [measured, setMeasured] = useState(Boolean(cachedContentSize));
  const [canTransition, setCanTransition] = useState(false);

  useEffect(() => {
    if (measured) {
      const frame = requestAnimationFrame(() => {
        setCanTransition(true);
      });
      return () => cancelAnimationFrame(frame);
    } else {
      setCanTransition(false);
    }
  }, [measured]);

  // Fallback height for non-aspectRatio mode
  const [unscaledHeight, setUnscaledHeight] = useState(minHeight);

  useImperativeHandle(ref, () => ({
    getIframe: () => iframeRef.current,
    getDocument: () => iframeRef.current?.contentDocument || null,
  }));

  const srcDoc = useMemo(() => {
    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link href="${SIGNATURE_FONTS_HREF}" rel="stylesheet">
  <style>
    html, body {
      margin: 0;
      padding: 0;
      background: transparent;
      overflow: hidden;
      width: max-content;
      height: max-content;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      scrollbar-width: none;
      -ms-overflow-style: none;
      -webkit-user-select: none;
      -moz-user-select: none;
      -ms-user-select: none;
      user-select: none;
      cursor: default;
    }
    ::-webkit-scrollbar {
      display: none;
    }
    * {
      box-sizing: border-box;
      -webkit-user-select: none;
      -moz-user-select: none;
      -ms-user-select: none;
      user-select: none;
      cursor: default;
    }
    #sig-root {
      display: inline-block;
      margin: 0;
      padding: 0;
      width: max-content;
      min-width: max-content;
      -webkit-font-smoothing: antialiased;
      -moz-osx-font-smoothing: grayscale;
      text-rendering: optimizeLegibility;
      word-break: break-word;
      overflow-wrap: break-word;
    }
    #sig-root table,
    #sig-root td,
    #sig-root th,
    #sig-root p,
    #sig-root span,
    #sig-root a,
    #sig-root div {
      word-break: break-word;
      overflow-wrap: break-word;
      hyphens: auto;
    }
    /* Ensure small legal disclaimers maintain crisp typography and do not collapse into blurry micro-noise */
    #sig-root [style*="font-size:8px"],
    #sig-root [style*="font-size: 8px"],
    #sig-root [style*="font-size:9px"],
    #sig-root [style*="font-size: 9px"] {
      font-size: 10px !important;
      line-height: 1.35 !important;
    }
  </style>
</head>
<body>
  <div id="sig-root">${initialHtmlRef.current}</div>
</body>
</html>`;
  }, []);

  // Measure content size inside the iframe
  const measureContent = useCallback(() => {
    const iframe = iframeRef.current;
    if (!iframe || !iframe.contentDocument) return;

    try {
      const doc = iframe.contentDocument;
      const root = doc.getElementById("sig-root");
      if (!root) return;

      const table = root.querySelector("table");
      const rootRect = root.getBoundingClientRect();
      const tableRect = table ? table.getBoundingClientRect() : null;

      let w = preferTableBounds && tableRect
        ? tableRect.width
        : Math.max(
            rootRect.width,
            root.scrollWidth,
            tableRect ? tableRect.width : 0,
            table ? table.scrollWidth : 0
          );

      const h = preferTableBounds && tableRect
        ? tableRect.height
        : Math.max(
            rootRect.height,
            root.scrollHeight,
            tableRect ? tableRect.height : 0,
            table ? table.scrollHeight : 0
          );

      if (table) {
        const attrW = parseFloat(table.getAttribute("width") || "0");
        if (attrW > w) w = attrW;
      }

      if (w > 0 && h > 0) {
        const measuredSize = { width: Math.ceil(w), height: Math.ceil(h) };
        SIGNATURE_SIZE_CACHE.set(deferredHtml, measuredSize);
        setContentSize(measuredSize);
        setUnscaledHeight(Math.max(measuredSize.height + 4, minHeight));
        onContentSizeChange?.(measuredSize);
        setMeasured(true);
      }
    } catch {
      // Ignore cross-origin issues if any
    }
  }, [minHeight, onContentSizeChange, preferTableBounds]);

  // Update the document body in place. Changing iframe srcDoc on every edit
  // navigates the iframe, reloading images/fonts and causing visible flicker.
  const updateIframeHtml = useCallback(() => {
    const doc = iframeRef.current?.contentDocument;
    const root = doc?.getElementById("sig-root");
    if (!doc || !root) return;

    if (root.innerHTML !== deferredHtml) {
      root.innerHTML = deferredHtml;
    }

    Array.from(doc.images).forEach((img) => {
      if (!img.complete) {
        img.addEventListener("load", measureContent, { once: true });
        img.addEventListener("error", measureContent, { once: true });
      }
    });

    measureContent();
    requestAnimationFrame(measureContent);
    doc.fonts?.ready.then(measureContent).catch(() => {});
  }, [deferredHtml, measureContent]);

  // Monitor panel size changes with ResizeObserver
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    function updatePanel() {
      if (!container) return;
      const rect = container.getBoundingClientRect();
      if (rect.width > 0) {
        cachedPanelDimensions = { width: rect.width, height: rect.height };
        setPanelSize((prev) => {
          if (prev.width === rect.width && prev.height === rect.height) {
            return prev;
          }
          return { width: rect.width, height: rect.height };
        });
      }
    }

    updatePanel();
    const ro = new ResizeObserver(updatePanel);
    ro.observe(container);
    return () => ro.disconnect();
  }, []);

  // Hook up load listeners for iframe, images, fonts and inner ResizeObserver
  const setupIframeListeners = useCallback(() => {
    updateIframeHtml();

    const iframe = iframeRef.current;
    if (!iframe || !iframe.contentDocument) return;
    const doc = iframe.contentDocument;

    // Listen to all image load events
    const images = Array.from(doc.images);
    images.forEach((img) => {
      if (!img.complete) {
        img.addEventListener("load", measureContent);
        img.addEventListener("error", measureContent);
      }
    });

    // Listen to font loading if supported
    if (doc.fonts && doc.fonts.ready) {
      doc.fonts.ready.then(measureContent).catch(() => {});
    }

    // Inner ResizeObserver on sig-root
    const root = doc.getElementById("sig-root");
    const docWin = doc.defaultView || window;
    if (root && typeof docWin.ResizeObserver !== "undefined") {
      const innerRo = new docWin.ResizeObserver(() => {
        measureContent();
      });
      innerRo.observe(root);
    }
  }, [measureContent, updateIframeHtml]);

  useEffect(() => {
    updateIframeHtml();
  }, [updateIframeHtml]);

  // Re-measure after deferred content has had a chance to lay out, without
  // hiding the existing preview while the user types.
  useEffect(() => {
    const frame = requestAnimationFrame(measureContent);
    const timeout = window.setTimeout(measureContent, 120);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timeout);
    };
  }, [deferredHtml, measureContent]);

  // Compute scale and centering for aspect-ratio mode
  const { scale, left, top } = useMemo(() => {
    if (
      aspectRatio === false ||
      panelSize.width <= 0 ||
      panelSize.height <= 0 ||
      contentSize.width <= 0 ||
      contentSize.height <= 0
    ) {
      return { scale: 1, left: 0, top: 0 };
    }

    const availableWidth = panelSize.width * fitPadding;
    const availableHeight = panelSize.height * fitPadding;

    const s = Math.min(
      availableWidth / contentSize.width,
      availableHeight / contentSize.height,
      allowUpscale ? Number.POSITIVE_INFINITY : 1
    );

    const scaledWidth = contentSize.width * s;
    const scaledHeight = contentSize.height * s;
    const l = Math.max(0, (panelSize.width - scaledWidth) / 2);
    const t = Math.max(0, (panelSize.height - scaledHeight) / 2);

    return { scale: s, left: l, top: t };
  }, [aspectRatio, panelSize, contentSize, fitPadding, allowUpscale]);

  // Non-aspectRatio mode (e.g. PreviewSignatureModal, TemplateEditor)
  if (aspectRatio === false) {
    const rawContentWidth = contentSize.width > 0 ? contentSize.width : 600;
    const availableWidth =
      typeof targetWidth === "number" && targetWidth > 0
        ? targetWidth
        : panelSize.width > 0
        ? panelSize.width * fitPadding
        : 0;

    const shouldScale = availableWidth > 0 && rawContentWidth > availableWidth;
    const widthScale = shouldScale ? availableWidth / rawContentWidth : 1;
    const heightScale =
      typeof targetHeight === "number" && targetHeight > 0
        ? targetHeight / unscaledHeight
        : 1;
    const scale = Math.min(widthScale, heightScale, 1);
    const scaledHeight = Math.ceil(unscaledHeight * scale);
    const scaledWidth = Math.ceil(rawContentWidth * scale);

    return (
      <div
        ref={containerRef}
        className={`relative w-full select-none flex items-center justify-center cursor-default ${className}`}
        style={{
          minHeight: `${minHeight}px`,
        }}
      >
        <div
          style={{
            width: `${scaledWidth}px`,
            maxWidth: "100%",
            height: `${scaledHeight}px`,
            position: "relative",
            overflow: "hidden",
            margin: "0 auto",
            pointerEvents: "none",
            transition: canTransition
              ? "width 300ms cubic-bezier(0.16, 1, 0.3, 1), height 300ms cubic-bezier(0.16, 1, 0.3, 1)"
              : "none",
            willChange: canTransition ? "width, height" : undefined,
          }}
        >
          <iframe
            ref={iframeRef}
            sandbox="allow-same-origin"
            srcDoc={srcDoc}
            onLoad={setupIframeListeners}
            className="border-0 select-none"
            style={{
              width: `${rawContentWidth}px`,
              height: `${unscaledHeight}px`,
              transform: `scale(${scale})`,
              transformOrigin: "top left",
              display: "block",
              overflow: "hidden",
              pointerEvents: "none",
              userSelect: "none",
              transition: canTransition
                ? "transform 300ms cubic-bezier(0.16, 1, 0.3, 1)"
                : "none",
              willChange: canTransition ? "transform" : undefined,
            }}
            title="Email Signature Preview"
          />
        </div>
      </div>
    );
  }

  // Fixed 16:9 Aspect Ratio Scaled Panel
  return (
    <div
      ref={containerRef}
      className={`relative w-full overflow-hidden select-none ${className}`}
      style={{
        aspectRatio: typeof aspectRatio === "string" ? aspectRatio : "16 / 9",
        pointerEvents: "none",
        scrollbarWidth: "none",
        msOverflowStyle: "none",
      }}
    >
      {/* Clean canvas placeholder while measuring */}
      {!measured && (
        <div className="absolute inset-0 bg-[#F8FAFC]" />
      )}

      {/* Scaled & Centered iframe */}
      <iframe
        ref={iframeRef}
        sandbox="allow-same-origin"
        srcDoc={srcDoc}
        onLoad={setupIframeListeners}
        className={`border-0 ${measured ? "opacity-100" : "opacity-0 transition-opacity duration-150"}`}
        style={{
          position: "absolute",
          width: contentSize.width > 0 ? `${contentSize.width}px` : "100%",
          height: contentSize.height > 0 ? `${contentSize.height}px` : "100%",
          left: `${left}px`,
          top: `${top}px`,
          transform: `scale(${scale})`,
          transformOrigin: "top left",
          display: "block",
          overflow: "hidden",
          pointerEvents: "none",
        }}
        title="Email Signature Preview"
      />
    </div>
  );
});

export default SignaturePreviewFrame;
