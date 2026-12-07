"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import Image from "next/image";
import ColorPickerPopover from "@/components/ui/ColorPickerPopover";
import { toast } from "@/lib/toast";

interface PdfSignerWorkspaceProps {
  initialSignatureUrl?: string;
  initialSignatureName?: string;
}

interface PlacedAnnotation {
  id: string;
  type: "signature" | "initials" | "text" | "date" | "checkbox" | "stamp";
  x: number; // percentage of canvas width (0 to 100)
  y: number; // percentage of canvas height (0 to 100)
  content: string;
  page: number;
  color?: string; // hex color for text, ink, or stamp
  showBorder?: boolean; // whether to show box border
  scale?: number; // scale multiplier for sizing (e.g. 0.6 to 2.5)
  signatureSource?: "drawn" | "typed";
  signatureDataUrl?: string;
}

const DEFAULT_SIGNER_COLORS = [
  { label: "Midnight Blue", value: "#002B77" },
  { label: "Black", value: "#0F172A" },
  { label: "Royal Blue", value: "#2563EB" },
  { label: "Crimson Red", value: "#DC2626" },
  { label: "Emerald Green", value: "#16A34A" },
];

// Helper to convert hex to pdf-lib rgb components [0, 1]
function hexToRgbComponents(hex: string) {
  const clean = hex.replace("#", "");
  const num = parseInt(clean.length === 3 ? clean.split("").map(c => c + c).join("") : clean, 16);
  const r = ((num >> 16) & 255) / 255;
  const g = ((num >> 8) & 255) / 255;
  const b = (num & 255) / 255;
  return { r, g, b };
}

export default function PdfSignerWorkspace({
  initialSignatureUrl,
  initialSignatureName = "",
}: PdfSignerWorkspaceProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState<string>("Document.pdf");
  const [pdfDataUri, setPdfDataUri] = useState<string | null>(null);
  const [isDocumentLoaded, setIsDocumentLoaded] = useState(false);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [validationNotice, setValidationNotice] = useState<string | null>(null);
  const [isLoadingPdf, setIsLoadingPdf] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  // Maximum constraints & limits
  const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25 MB
  const MAX_ANNOTATIONS = 15;
  const MIN_SCALE = 0.5;
  const MAX_SCALE = 2.5;

  // Auto-dismiss validation notice after 6 seconds
  useEffect(() => {
    if (!validationNotice) return;
    const t = setTimeout(() => setValidationNotice(null), 6000);
    return () => clearTimeout(t);
  }, [validationNotice]);

  // Signer tools & placed annotations
  const [activeTool, setActiveTool] = useState<"signature" | "initials" | "text" | "date" | "checkbox" | "stamp">("signature");
  const [zoomLevel, setZoomLevel] = useState(100);
  const [currentPage, setCurrentPage] = useState(1);
  const [numPages, setNumPages] = useState(1);

  // Global defaults for new placements
  const [selectedColor, setSelectedColor] = useState<string>("#002B77");
  const [showBorderDefault, setShowBorderDefault] = useState<boolean>(false);

  // Configurable field values for placement
  const [signerName, setSignerName] = useState<string>(initialSignatureName);
  const [signatureSourceChoice, setSignatureSourceChoice] = useState<"drawn" | "typed" | null>(null);
  const [customText, setCustomText] = useState<string>("Sample Text");
  const [customStamp, setCustomStamp] = useState<string>("APPROVED");

  // Derive initials from signer name
  const derivedInitials = signerName
    .trim()
    .split(/\s+/)
    .map((w) => w[0]?.toUpperCase() || "")
    .slice(0, 3)
    .join("") || "AM";
  const signatureSource = signatureSourceChoice ?? (initialSignatureUrl ? "drawn" : "typed");

  const [annotations, setAnnotations] = useState<PlacedAnnotation[]>([]);
  const [selectedAnnotationId, setSelectedAnnotationId] = useState<string | null>(null);

  // Dragging / moving state
  const [draggingAnnotationId, setDraggingAnnotationId] = useState<string | null>(null);
  const dragStartRef = useRef<{
    mouseX: number;
    mouseY: number;
    annX: number;
    annY: number;
    halfW?: number;
    halfH?: number;
  } | null>(null);

  // Resizing state
  const [resizingAnnotationId, setResizingAnnotationId] = useState<string | null>(null);
  const resizeStartRef = useRef<{ mouseX: number; scale: number } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const changeFileInputRef = useRef<HTMLInputElement | null>(null);
  const canvasContainerRef = useRef<HTMLDivElement | null>(null);
  const pdfCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const pdfDocRef = useRef<any>(null);

  // Render a specific page from PDF.js to the canvas
  const renderPdfPage = useCallback(async (pageNum: number) => {
    if (!pdfDocRef.current || !pdfCanvasRef.current) return;
    try {
      const page = await pdfDocRef.current.getPage(pageNum);
      const canvas = pdfCanvasRef.current;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const baseViewport = page.getViewport({ scale: 1 });
      const targetWidth = 750;
      const scale = targetWidth / baseViewport.width;
      const viewport = page.getViewport({ scale: scale * 1.5 }); // 1.5 for sharpness

      canvas.width = viewport.width;
      canvas.height = viewport.height;
      canvas.style.width = "100%";
      canvas.style.height = "auto";

      const renderContext = {
        canvasContext: ctx,
        viewport,
      };
      await page.render(renderContext).promise;
    } catch (err) {
      console.error("Error rendering PDF page:", err);
    }
  }, []);

  // When pdfDataUri changes or a new document is loaded, initialize PDF.js
  useEffect(() => {
    if (!pdfDataUri) return;

    let isCancelled = false;
    setIsLoadingPdf(true);

    const loadPdfDoc = async () => {
      try {
        const pdfjs = await import("pdfjs-dist");
        if (typeof window !== "undefined") {
          pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
        }

        const loadingTask = pdfjs.getDocument({ url: pdfDataUri });
        const pdf = await loadingTask.promise;
        if (isCancelled) return;

        if (pdf.numPages < 1) {
          setIsLoadingPdf(false);
          setIsDocumentLoaded(false);
          setPdfDataUri(null);
          setSelectedFile(null);
          setFileError("This document has no readable pages. Please check the file.");
          return;
        }

        pdfDocRef.current = pdf;
        setNumPages(pdf.numPages);
        setCurrentPage(1);
        setIsLoadingPdf(false);
        renderPdfPage(1);
      } catch (err: any) {
        console.error("Failed to load PDF:", err);
        if (!isCancelled) {
          setIsLoadingPdf(false);
          setIsDocumentLoaded(false);
          setPdfDataUri(null);
          setSelectedFile(null);
          if (err?.name === "PasswordException" || err?.message?.toLowerCase().includes("password")) {
            setFileError("This PDF is password-protected. Please remove password protection before uploading.");
          } else if (err?.name === "InvalidPDFException" || err?.message?.toLowerCase().includes("invalid pdf")) {
            setFileError("The uploaded file is corrupted or not a valid PDF document.");
          } else {
            setFileError("Could not render the PDF file. Please ensure it is a valid, unencrypted PDF.");
          }
        }
      }
    };

    loadPdfDoc();

    return () => {
      isCancelled = true;
    };
  }, [pdfDataUri, renderPdfPage]);

  // When currentPage changes, re-render
  useEffect(() => {
    if (pdfDocRef.current) {
      renderPdfPage(currentPage);
    }
  }, [currentPage, renderPdfPage]);

  const handleFileUpload = (file: File) => {
    setFileError(null);
    setValidationNotice(null);

    // 1. Enforce strict PDF format & MIME check
    const isPdfExt = file.name.toLowerCase().endsWith(".pdf");
    const isPdfMime = file.type === "application/pdf" || file.type === "";
    if (!isPdfExt || !isPdfMime) {
      setFileError("Invalid file type. Please upload a PDF document (.pdf).");
      return;
    }

    // 2. Enforce file size ceiling & floor
    if (file.size <= 0) {
      setFileError("The selected file is empty (0 bytes). Please upload a valid PDF.");
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      const err = "File size exceeds 25 MB limit. Please upload a smaller PDF.";
      setFileError(err);
      toast.error("File size exceeds 25 MB limit. Please upload a smaller PDF.");
      return;
    }

    setSelectedFile(file);
    setFileName(file.name);

    // Read file as DataURL to pass to PDF renderer
    const reader = new FileReader();
    reader.onerror = () => {
      setFileError("Failed to read the file. Please try again.");
    };
    reader.onload = (ev) => {
      if (ev.target?.result) {
        setPdfDataUri(ev.target.result as string);
        setIsDocumentLoaded(true);
        setAnnotations([]);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingOver(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingOver(true);
  };

  const handleDragLeave = () => {
    setIsDraggingOver(false);
  };

  // Place field onto the exact canvas element
  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    // If we just finished dragging, skip placing a new annotation
    if (dragStartRef.current || resizeStartRef.current) return;

    // Annotation Limit Check
    if (annotations.length >= MAX_ANNOTATIONS) {
      setValidationNotice(`Maximum limit of ${MAX_ANNOTATIONS} placed fields reached for this document.`);
      return;
    }

    const targetElement = canvasContainerRef.current;
    if (!targetElement) return;

    const rect = targetElement.getBoundingClientRect();
    const rawX = ((e.clientX - rect.left) / rect.width) * 100;
    const rawY = ((e.clientY - rect.top) / rect.height) * 100;

    // Strict document boundary clamping: keep field within safe margins based on estimated container dimensions
    const estimatedHalfW = activeTool === "signature" ? 14 : activeTool === "checkbox" ? 4 : 10;
    const estimatedHalfH = 4;
    const clickX = Math.max(estimatedHalfW, Math.min(100 - estimatedHalfW, rawX));
    const clickY = Math.max(estimatedHalfH, Math.min(100 - estimatedHalfH, rawY));

    let content = "";
    let color = selectedColor;
    if (activeTool === "signature") {
      content = signerName.trim() || initialSignatureName || "Signature";
    } else if (activeTool === "initials") {
      content = derivedInitials;
    } else if (activeTool === "text") {
      content = customText.trim() || "Sample Text";
    } else if (activeTool === "date") {
      const today = new Date();
      content = today.toLocaleDateString("en-US", { day: "numeric", month: "long", year: "numeric" });
    } else if (activeTool === "checkbox") {
      content = "✓";
      color = selectedColor || "#2563EB";
    } else if (activeTool === "stamp") {
      content = customStamp.trim() || "APPROVED";
      color = selectedColor === "#002B77" ? "#DC2626" : selectedColor;
    }

    const newAnnotation: PlacedAnnotation = {
      id: `ann-${Date.now()}`,
      type: activeTool,
      x: clickX,
      y: clickY,
      content,
      page: currentPage,
      color,
      showBorder: showBorderDefault,
      scale: 1,
      ...(activeTool === "signature"
        ? {
            signatureSource,
            ...(signatureSource === "drawn" && initialSignatureUrl
              ? { signatureDataUrl: initialSignatureUrl }
              : {}),
          }
        : {}),
    };

    setAnnotations((prev) => [...prev, newAnnotation]);
    setSelectedAnnotationId(newAnnotation.id);
  };

  const removeAnnotation = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const annotation = annotations.find((item) => item.id === id);
    if (!annotation) return;

    if (annotation.type === "signature" && !window.confirm("Delete this signature from the PDF? This cannot be undone.")) {
      return;
    }

    setAnnotations((prev) => prev.filter((a) => a.id !== id));
    if (selectedAnnotationId === id) {
      setSelectedAnnotationId(null);
    }
  };

  const updateAnnotationContent = (id: string, newContent: string) => {
    setAnnotations((prev) =>
      prev.map((a) => {
        if (a.id !== id) return a;
        let maxLen = 100;
        if (a.type === "signature" || a.type === "initials") maxLen = 40;
        else if (a.type === "stamp") maxLen = 30;
        return { ...a, content: newContent.slice(0, maxLen) };
      })
    );
  };

  const updateAnnotationColor = (id: string, newColor: string) => {
    setAnnotations((prev) =>
      prev.map((a) => (a.id === id ? { ...a, color: newColor } : a))
    );
  };

  const updateAnnotationBorder = (id: string, show: boolean) => {
    setAnnotations((prev) =>
      prev.map((a) => (a.id === id ? { ...a, showBorder: show } : a))
    );
  };

  const updateAnnotationScale = (id: string, newScale: number) => {
    setAnnotations((prev) =>
      prev.map((a) => (a.id === id ? { ...a, scale: Math.max(MIN_SCALE, Math.min(MAX_SCALE, newScale)) } : a))
    );
  };

  // --- MOUSE MOVE / DRAGGING / RESIZING LISTENERS ---
  const handlePointerDownMove = (e: React.PointerEvent, ann: PlacedAnnotation) => {
    e.stopPropagation();
    setSelectedAnnotationId(ann.id);
    setDraggingAnnotationId(ann.id);

    let halfW = 8;
    let halfH = 3;
    const canvasEl = canvasContainerRef.current;
    const annEl = e.currentTarget as HTMLElement;
    if (canvasEl && annEl) {
      const cRect = canvasEl.getBoundingClientRect();
      const aRect = annEl.getBoundingClientRect();
      if (cRect.width > 0 && cRect.height > 0) {
        // Measure real container width and height as percentages of canvas
        halfW = Math.max(3, Math.min(30, ((aRect.width / 2) / cRect.width) * 100));
        halfH = Math.max(1.5, Math.min(20, ((aRect.height / 2) / cRect.height) * 100));
      }
    }

    dragStartRef.current = {
      mouseX: e.clientX,
      mouseY: e.clientY,
      annX: ann.x,
      annY: ann.y,
      halfW,
      halfH,
    };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMoveMove = (e: React.PointerEvent) => {
    if (!draggingAnnotationId || !dragStartRef.current || !canvasContainerRef.current) return;
    const rect = canvasContainerRef.current.getBoundingClientRect();
    const deltaX = ((e.clientX - dragStartRef.current.mouseX) / rect.width) * 100;
    const deltaY = ((e.clientY - dragStartRef.current.mouseY) / rect.height) * 100;

    const halfW = dragStartRef.current.halfW || 8;
    const halfH = dragStartRef.current.halfH || 3;

    // Strict page containment: Container edges must strictly remain within the page ([0%, 100%])
    const minX = Math.max(0.5, halfW);
    const maxX = Math.min(99.5, 100 - halfW);
    const minY = Math.max(0.5, halfH);
    const maxY = Math.min(99.5, 100 - halfH);

    const rawTargetX = dragStartRef.current.annX + deltaX;
    const rawTargetY = dragStartRef.current.annY + deltaY;

    const newX = Math.max(minX, Math.min(maxX, rawTargetX));
    const newY = Math.max(minY, Math.min(maxY, rawTargetY));

    setAnnotations((prev) =>
      prev.map((a) => (a.id === draggingAnnotationId ? { ...a, x: newX, y: newY } : a))
    );
  };

  const handlePointerUpMove = (e: React.PointerEvent) => {
    if (draggingAnnotationId) {
      setDraggingAnnotationId(null);
      setTimeout(() => {
        dragStartRef.current = null;
      }, 50);
      try {
        (e.target as HTMLElement).releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
  };

  // Resize handler
  const handlePointerDownResize = (e: React.PointerEvent, ann: PlacedAnnotation) => {
    e.stopPropagation();
    setSelectedAnnotationId(ann.id);
    setResizingAnnotationId(ann.id);
    resizeStartRef.current = {
      mouseX: e.clientX,
      scale: ann.scale || 1,
    };
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMoveResize = (e: React.PointerEvent) => {
    if (!resizingAnnotationId || !resizeStartRef.current || !canvasContainerRef.current) return;
    const deltaX = e.clientX - resizeStartRef.current.mouseX;
    // Every 80px horizontal move adjusts scale by 0.5 within [MIN_SCALE, MAX_SCALE]
    const newScale = Math.max(MIN_SCALE, Math.min(MAX_SCALE, resizeStartRef.current.scale + deltaX / 80));
    setAnnotations((prev) =>
      prev.map((a) => {
        if (a.id !== resizingAnnotationId) return a;
        // Keep container strictly within page as scale expands
        const annHalfW = (a.type === "signature" ? 14 : a.type === "checkbox" ? 4 : 10) * newScale;
        const annHalfH = 4 * newScale;
        const clampedX = Math.max(annHalfW, Math.min(100 - annHalfW, a.x));
        const clampedY = Math.max(annHalfH, Math.min(100 - annHalfH, a.y));
        return { ...a, scale: newScale, x: clampedX, y: clampedY };
      })
    );
  };

  const handlePointerUpResize = (e: React.PointerEvent) => {
    if (resizingAnnotationId) {
      setResizingAnnotationId(null);
      setTimeout(() => {
        resizeStartRef.current = null;
      }, 50);
      try {
        (e.target as HTMLElement).releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
  };

  // Sign & Download the actual PDF using pdf-lib
  const handleDownloadSignedPdf = async () => {
    if (isExporting) return;

    // Pre-flight Validation 1: At least one placed field
    if (annotations.length === 0) {
      setValidationNotice("Please place at least one signature, date, initials, or text field on your document before downloading.");
      return;
    }

    // Pre-flight Validation 2: Check for empty text in placed fields
    const emptyFields = annotations.filter(
      (a) => a.type !== "checkbox" && (!a.content || a.content.trim() === "")
    );
    if (emptyFields.length > 0) {
      setValidationNotice("One or more placed fields are empty. Please enter text or delete the empty fields before downloading.");
      return;
    }

    setIsExporting(true);
    setValidationNotice(null);

    try {
      const { PDFDocument, rgb, StandardFonts } = await import("pdf-lib");

      let pdfDoc: any;
      if (selectedFile) {
        const fileBuffer = await selectedFile.arrayBuffer();
        pdfDoc = await PDFDocument.load(fileBuffer, { ignoreEncryption: true });
      } else if (pdfDataUri) {
        const res = await fetch(pdfDataUri);
        const buffer = await res.arrayBuffer();
        pdfDoc = await PDFDocument.load(buffer, { ignoreEncryption: true });
      } else {
        setValidationNotice("Please upload a PDF document first.");
        setIsExporting(false);
        return;
      }

      const helveticaFont = await pdfDoc.embedFont(StandardFonts.Helvetica);
      const timesRomanItalic = await pdfDoc.embedFont(StandardFonts.TimesRomanItalic);

      // Safe WinAnsi character sanitizer for standard PDF fonts
      const sanitizeForPdf = (str: string) => {
        return (str || "")
          .replace(/[\u2018\u2019]/g, "'")
          .replace(/[\u201C\u201D]/g, '"')
          .replace(/[\u2013\u2014]/g, "-")
          .replace(/\u2026/g, "...")
          .replace(/[✓✔]/g, "")
          .replace(/[^\x20-\x7E\xA0-\xFF]/g, "");
      };

      const pages = pdfDoc.getPages();
      const itemsToStamp = annotations;

      // Stamp each annotation
      for (const ann of itemsToStamp) {
        const targetPage = pages[ann.page - 1] || pages[0];
        if (!targetPage) continue;

        const { width, height } = targetPage.getSize();
        const pdfX = (ann.x / 100) * width;
        const pdfY = height - (ann.y / 100) * height; // Invert Y for PDF bottom-left origin

        const annScale = ann.scale || 1;
        const colorComponents = hexToRgbComponents(ann.color || selectedColor || "#002B77");
        const pdfRgb = rgb(colorComponents.r, colorComponents.g, colorComponents.b);

        if (ann.type === "signature") {
          const signatureDataUrl = ann.signatureSource === "drawn"
            ? ann.signatureDataUrl || initialSignatureUrl
            : undefined;
          let signatureImage: any = null;
          if (signatureDataUrl?.startsWith("data:image/")) {
            try {
              if (signatureDataUrl.startsWith("data:image/png")) {
                signatureImage = await pdfDoc.embedPng(signatureDataUrl);
              } else if (signatureDataUrl.startsWith("data:image/jpeg") || signatureDataUrl.startsWith("data:image/jpg")) {
                signatureImage = await pdfDoc.embedJpg(signatureDataUrl);
              }
            } catch (embedErr) {
              console.warn("Could not embed image directly, falling back to vector text:", embedErr);
            }
          }

          if (signatureImage) {
            const sigW = 140 * annScale;
            const sigH = 48 * annScale;
            targetPage.drawImage(signatureImage, {
              x: Math.max(10, Math.min(width - sigW - 10, pdfX - sigW / 2)),
              y: Math.max(10, Math.min(height - sigH - 10, pdfY - sigH / 2)),
              width: sigW,
              height: sigH,
            });
          } else {
            const rawSig = ann.content || signerName || initialSignatureName || "Signature";
            const safeSig = sanitizeForPdf(rawSig) || "Signature";
            let baseSize = 22;
            if (safeSig.length > 28) baseSize = 13;
            else if (safeSig.length > 18) baseSize = 16;
            else if (safeSig.length > 12) baseSize = 19;
            const fontSize = Math.round(baseSize * annScale);
            const textWidth = timesRomanItalic.widthOfTextAtSize(safeSig, fontSize);
            targetPage.drawText(safeSig, {
              x: Math.max(10, Math.min(width - textWidth - 10, pdfX - (textWidth / 2))),
              y: Math.max(10, Math.min(height - fontSize - 10, pdfY - (fontSize / 3))),
              size: fontSize,
              font: timesRomanItalic,
              color: pdfRgb,
            });
          }
        } else if (ann.type === "initials") {
          const rawInitials = ann.content || derivedInitials || "AM";
          const safeInitials = sanitizeForPdf(rawInitials) || "AM";
          const fontSize = Math.round(16 * annScale);
          const textWidth = timesRomanItalic.widthOfTextAtSize(safeInitials, fontSize);
          targetPage.drawText(safeInitials, {
            x: Math.max(10, Math.min(width - textWidth - 10, pdfX - (textWidth / 2))),
            y: Math.max(10, Math.min(height - fontSize - 10, pdfY - (fontSize / 3))),
            size: fontSize,
            font: timesRomanItalic,
            color: pdfRgb,
          });
        } else if (ann.type === "stamp") {
          const rawStamp = ann.content || "APPROVED";
          const safeStamp = sanitizeForPdf(rawStamp) || "APPROVED";
          const stampText = `[ ${safeStamp} ]`;
          const fontSize = Math.round(14 * annScale);
          const textWidth = helveticaFont.widthOfTextAtSize(stampText, fontSize);
          targetPage.drawText(stampText, {
            x: Math.max(10, Math.min(width - textWidth - 10, pdfX - (textWidth / 2))),
            y: Math.max(10, Math.min(height - fontSize - 10, pdfY - (fontSize / 3))),
            size: fontSize,
            font: helveticaFont,
            color: pdfRgb,
          });
        } else if (ann.type === "checkbox") {
          const cx = Math.max(10, Math.min(width - 20, pdfX - 7 * annScale));
          const cy = Math.max(10, Math.min(height - 20, pdfY - 7 * annScale));
          const thick = 2.2 * annScale;
          targetPage.drawLine({
            start: { x: cx, y: cy + (4 * annScale) },
            end: { x: cx + (4 * annScale), y: cy },
            thickness: thick,
            color: pdfRgb,
          });
          targetPage.drawLine({
            start: { x: cx + (4 * annScale), y: cy },
            end: { x: cx + (12 * annScale), y: cy + (10 * annScale) },
            thickness: thick,
            color: pdfRgb,
          });
        } else {
          // Clean non-WinAnsi characters to prevent encoding crashes
          const safeContent = sanitizeForPdf(ann.content || "");
          const fontSize = Math.round(12 * annScale);
          const textWidth = helveticaFont.widthOfTextAtSize(safeContent || " ", fontSize);
          targetPage.drawText(safeContent, {
            x: Math.max(10, Math.min(width - textWidth - 10, pdfX - (textWidth / 2))),
            y: Math.max(10, Math.min(height - fontSize - 10, pdfY - (fontSize / 3))),
            size: fontSize,
            font: helveticaFont,
            color: pdfRgb,
          });
        }

        // If border box is enabled on this annotation, draw a solid vector bounding box
        if (ann.showBorder) {
          let rectWidth = 90 * annScale;
          let rectHeight = 26 * annScale;
          if (ann.type === "signature") {
            const rawSig = ann.content || signerName || "Signature";
            rectWidth = Math.max(100, Math.min(320, rawSig.length * 8.5 + 24)) * annScale;
            rectHeight = 38 * annScale;
          } else if (ann.type === "checkbox") {
            rectWidth = 32 * annScale;
            rectHeight = 32 * annScale;
          } else if (ann.type === "stamp") {
            const rawStamp = ann.content || "APPROVED";
            rectWidth = Math.max(80, Math.min(260, rawStamp.length * 8 + 24)) * annScale;
            rectHeight = 28 * annScale;
          } else {
            const rawText = ann.content || "Text";
            rectWidth = Math.max(70, Math.min(280, rawText.length * 7 + 20)) * annScale;
            rectHeight = 26 * annScale;
          }

          try {
            targetPage.drawRectangle({
              x: Math.max(5, Math.min(width - rectWidth - 5, pdfX - rectWidth / 2)),
              y: Math.max(5, Math.min(height - rectHeight - 5, pdfY - rectHeight / 2)),
              width: rectWidth,
              height: rectHeight,
              borderColor: pdfRgb,
              borderWidth: 1.5,
            });
          } catch {
            // ignore
          }
        }
      }

      const pdfBytes = await pdfDoc.save({ useObjectStreams: false });
      const blob = new Blob([pdfBytes], { type: "application/pdf" });
      const downloadUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = downloadUrl;
      a.download = `signed-${fileName.replace(/\.pdf$/i, "")}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(downloadUrl);
    } catch (err: any) {
      console.error("Failed to export signed PDF:", err);
      const errMessage = (err?.message || "").toLowerCase();
      if (errMessage.includes("password") || errMessage.includes("encrypted")) {
        setValidationNotice("This document is password protected. Please upload an unprotected PDF.");
      } else {
        setValidationNotice("Error generating signed PDF. Please check the document format or re-upload.");
      }
    } finally {
      setIsExporting(false);
    }
  };

  const selectedAnnotation = annotations.find((a) => a.id === selectedAnnotationId);
  const stampFieldValue = selectedAnnotation?.type === "stamp"
    ? selectedAnnotation.content
    : customStamp;

  return (
    <div className="w-full flex flex-col items-center">
      {/* Title */}
      <h2
        className="font-heading text-3xl sm:text-4xl lg:text-[40px] font-semibold text-slate-900 text-center tracking-tight"
        style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
      >
        Free Online{" "}
        <span className="text-cta-gradient bg-gradient-to-r from-[#245FD4] to-[#022977] bg-clip-text text-transparent">
          PDF Signer
        </span>
      </h2>
      <p
        className="mt-2 text-sm text-slate-500 text-center max-w-2xl"
        style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
      >
        Upload your PDF, draw or type your signature, and download your signed document in seconds. No downloads or printing required.
      </p>

      {/* STATE A: DRAG & DROP UPLOAD BOX */}
      {!isDocumentLoaded ? (
        <div className="w-full mt-8 flex flex-col items-center">
          <div
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onClick={() => fileInputRef.current?.click()}
            className={`w-full max-w-4xl min-h-[260px] sm:min-h-[290px] flex flex-col items-center justify-center rounded-2xl border-2 border-dashed py-18 sm:py-20 px-8 text-center cursor-pointer transition-all shadow-xs ${
              isDraggingOver
                ? "border-[#245FD4] bg-[#F0F5FD] scale-[1.01]"
                : "border-[#245FD4]/60 bg-[#F4F8FE]/80 hover:border-[#245FD4] hover:bg-[#EDF4FD]"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,application/pdf"
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  handleFileUpload(e.target.files[0]);
                }
              }}
              className="hidden"
            />

            {/* Upload Icon & Drop Text Inline */}
            <div className="flex items-center justify-center gap-3 text-slate-800">
              <svg
                className="h-6 w-6 text-slate-700"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="2"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5"
                />
              </svg>
              <span
                className="font-heading text-lg sm:text-xl font-medium text-slate-800 tracking-tight"
                style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
              >
                Drop your PDF here
              </span>
            </div>

            <div className="mt-6">
              <button
                type="button"
                className="inline-flex items-center justify-center rounded-xl bg-cta-gradient bg-gradient-to-r from-[#245FD4] to-[#022977] px-8 py-3 text-sm font-semibold text-white shadow-xs transition hover:opacity-95 active:scale-[0.98] cursor-pointer"
                style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
              >
                <span>Browse documents</span>
              </button>
            </div>
          </div>

          <p className="mt-3 text-xs text-slate-400 text-left w-full max-w-4xl">
            PDF only · Up to 10 MB · One document at a time
          </p>

          {fileError && (
            <p className="mt-2 text-xs text-red-600 font-medium w-full max-w-4xl text-left">
              {fileError}
            </p>
          )}

          {/* Blue Value Props Banner */}
          <div className="mt-8 w-full max-w-4xl rounded-2xl bg-gradient-to-r from-[#245FD4] to-[#022977] text-white p-7 sm:p-8 shadow-md">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 pb-6 border-b border-white/15">
              <div>
                <h4 className="font-heading text-xl sm:text-2xl font-bold tracking-tight">
                  Less admin. More momentum.
                </h4>
              </div>
              <p className="text-xs sm:text-sm text-blue-100 max-w-sm">
                Everything you need to finish a document, without the busywork.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 pt-6">
              <div>
                <div className="text-sm font-bold text-blue-200">01</div>
                <h5 className="font-semibold text-sm mt-1">Add the essentials</h5>
                <p className="text-xs text-blue-100/80 mt-1">
                  Place a signature, initials, text, or a date.
                </p>
              </div>

              <div>
                <div className="text-sm font-bold text-blue-200">02</div>
                <h5 className="font-semibold text-sm mt-1">Check every detail</h5>
                <p className="text-xs text-blue-100/80 mt-1">
                  Review your document before you export.
                </p>
              </div>

              <div>
                <div className="text-sm font-bold text-blue-200">03</div>
                <h5 className="font-semibold text-sm mt-1">Keep a copy</h5>
                <p className="text-xs text-blue-100/80 mt-1">
                  Download your completed PDF.
                </p>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* STATE B: DOCUMENT EDITOR (LEFT PANEL) & PREVIEW (RIGHT PANE) */
        <div className="w-full mt-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Tool & Edit Controls Sidebar */}
            <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-sm space-y-6">
              {/* Document Header */}
              <div className="pb-4 border-b border-slate-100">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <h4 className="font-heading text-sm sm:text-[15px] font-bold text-slate-900 truncate" title={fileName}>
                      {fileName}
                    </h4>
                  </div>
                  <div className="flex items-center gap-2.5 shrink-0 pt-0.5">
                    <input
                      ref={changeFileInputRef}
                      type="file"
                      accept=".pdf,application/pdf"
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          handleFileUpload(e.target.files[0]);
                        }
                        e.target.value = "";
                      }}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => changeFileInputRef.current?.click()}
                      className="text-xs text-[#245FD4] hover:text-[#022977] hover:underline font-semibold cursor-pointer"
                    >
                      Change file
                    </button>
                    <span className="text-slate-300">|</span>
                    <button
                      type="button"
                      onClick={() => {
                        setIsDocumentLoaded(false);
                        setSelectedFile(null);
                        setPdfDataUri(null);
                        setAnnotations([]);
                        setFileError(null);
                      }}
                      className="text-xs text-rose-600 hover:text-rose-700 hover:underline font-semibold cursor-pointer flex items-center gap-1"
                      title="Delete document and reset"
                    >
                      <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
                <p className="text-xs text-slate-500 mt-1.5 leading-relaxed break-words">
                  Select tool, place on PDF, drag to move, and resize handles.
                </p>
              </div>

              {/* Tools 2-column Grid */}
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-2.5">
                  Field to Place
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  {/* Signature Tool */}
                  <button
                    type="button"
                    onClick={() => setActiveTool("signature")}
                    className={`p-3 rounded-xl border text-center transition flex flex-col items-center justify-center gap-1.5 cursor-pointer ${
                      activeTool === "signature"
                        ? "border-[#245FD4] bg-blue-50/80 ring-2 ring-[#245FD4]/20 shadow-2xs"
                        : "border-slate-200 hover:border-slate-300 hover:bg-slate-50/50 bg-white"
                    }`}
                  >
                    <span className="text-xl font-serif italic text-[#022977]">Ag</span>
                    <span className="text-xs font-semibold text-slate-800">Signature</span>
                  </button>

                  {/* Initials Tool */}
                  <button
                    type="button"
                    onClick={() => setActiveTool("initials")}
                    className={`p-3 rounded-xl border text-center transition flex flex-col items-center justify-center gap-1.5 cursor-pointer ${
                      activeTool === "initials"
                        ? "border-[#245FD4] bg-blue-50/80 ring-2 ring-[#245FD4]/20 shadow-2xs"
                        : "border-slate-200 hover:border-slate-300 hover:bg-slate-50/50 bg-white"
                    }`}
                  >
                    <span className="text-sm font-bold text-slate-800">{derivedInitials}</span>
                    <span className="text-xs font-semibold text-slate-800">Initials</span>
                  </button>

                  {/* Text Tool */}
                  <button
                    type="button"
                    onClick={() => setActiveTool("text")}
                    className={`p-3 rounded-xl border text-center transition flex flex-col items-center justify-center gap-1.5 cursor-pointer ${
                      activeTool === "text"
                        ? "border-[#245FD4] bg-blue-50/80 ring-2 ring-[#245FD4]/20 shadow-2xs"
                        : "border-slate-200 hover:border-slate-300 hover:bg-slate-50/50 bg-white"
                    }`}
                  >
                    <span className="text-sm font-bold text-slate-800">Aa</span>
                    <span className="text-xs font-semibold text-slate-800">Text</span>
                  </button>

                  {/* Date Tool */}
                  <button
                    type="button"
                    onClick={() => setActiveTool("date")}
                    className={`p-3 rounded-xl border text-center transition flex flex-col items-center justify-center gap-1.5 cursor-pointer ${
                      activeTool === "date"
                        ? "border-[#245FD4] bg-blue-50/80 ring-2 ring-[#245FD4]/20 shadow-2xs"
                        : "border-slate-200 hover:border-slate-300 hover:bg-slate-50/50 bg-white"
                    }`}
                  >
                    <span className="text-sm font-bold text-slate-800">19</span>
                    <span className="text-xs font-semibold text-slate-800">Date</span>
                  </button>

                  {/* Checkbox Tool */}
                  <button
                    type="button"
                    onClick={() => setActiveTool("checkbox")}
                    className={`p-3 rounded-xl border text-center transition flex flex-col items-center justify-center gap-1.5 cursor-pointer ${
                      activeTool === "checkbox"
                        ? "border-[#245FD4] bg-blue-50/80 ring-2 ring-[#245FD4]/20 shadow-2xs"
                        : "border-slate-200 hover:border-slate-300 hover:bg-slate-50/50 bg-white"
                    }`}
                  >
                    <span className="text-sm text-[#245FD4] font-bold">✓</span>
                    <span className="text-xs font-semibold text-slate-800">Checkbox</span>
                  </button>

                  {/* Stamp Tool */}
                  <button
                    type="button"
                    onClick={() => setActiveTool("stamp")}
                    className={`p-3 rounded-xl border text-center transition flex flex-col items-center justify-center gap-1.5 cursor-pointer ${
                      activeTool === "stamp"
                        ? "border-[#245FD4] bg-blue-50/80 ring-2 ring-[#245FD4]/20 shadow-2xs"
                        : "border-slate-200 hover:border-slate-300 hover:bg-slate-50/50 bg-white"
                    }`}
                  >
                    <span className="text-sm text-slate-700">♟</span>
                    <span className="text-xs font-semibold text-slate-800">Stamp</span>
                  </button>
                </div>
              </div>

              {/* Color & Border Options */}
              <div className="rounded-xl border border-slate-200/90 bg-slate-50/60 p-4 sm:p-4.5 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                    Style &amp; Appearance
                  </span>
                </div>

                {/* Color Swatches */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-2">
                    Field Ink / Text Color
                  </label>
                  <div className="flex items-center gap-2.5">
                    {DEFAULT_SIGNER_COLORS.map((c) => (
                      <button
                        key={c.value}
                        type="button"
                        onClick={() => {
                          setSelectedColor(c.value);
                          if (selectedAnnotation) {
                            updateAnnotationColor(selectedAnnotation.id, c.value);
                          }
                        }}
                        className={`h-6.5 w-6.5 rounded-full transition-transform cursor-pointer ${
                          (selectedAnnotation ? selectedAnnotation.color : selectedColor) === c.value
                            ? "ring-2 ring-offset-2 ring-[#022977] scale-110"
                            : "hover:scale-105"
                        }`}
                        style={{ backgroundColor: c.value }}
                        title={c.label}
                      />
                    ))}

                    {/* Custom Color Picker */}
                    <ColorPickerPopover
                      value={selectedAnnotation?.color || selectedColor}
                      onChange={(newHex) => {
                        setSelectedColor(newHex);
                        if (selectedAnnotation) {
                          updateAnnotationColor(selectedAnnotation.id, newHex);
                        }
                      }}
                      triggerClassName="group flex items-center gap-1 focus:outline-none"
                    >
                      <span
                        className="relative h-6.5 w-6.5 rounded-full overflow-hidden transition-transform group-hover:scale-105 ring-1 ring-slate-300 block"
                        style={{
                          background: "conic-gradient(from 0deg, red, yellow, lime, aqua, blue, magenta, red)",
                        }}
                        title="Custom Color"
                      />
                    </ColorPickerPopover>
                  </div>
                </div>

                {/* Border Toggle (Border remains fully transparent background!) */}
                <div className="pt-3 border-t border-slate-200/80 flex items-center justify-between gap-3">
                  <div>
                    <span className="text-xs font-semibold text-slate-800 block">
                      Field Border Box
                    </span>
                    <span className="text-[11px] text-slate-500 block mt-0.5">
                      {selectedAnnotation ? "Border for selected field (Transparent BG)" : "Border for placed fields (Transparent BG)"}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (selectedAnnotation) {
                        updateAnnotationBorder(selectedAnnotation.id, !selectedAnnotation.showBorder);
                      } else {
                        setShowBorderDefault((prev) => !prev);
                      }
                    }}
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                      (selectedAnnotation ? Boolean(selectedAnnotation.showBorder) : showBorderDefault)
                        ? "bg-gradient-to-r from-[#245FD4] to-[#022977]"
                        : "bg-slate-300"
                    }`}
                  >
                    <span
                      className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                        (selectedAnnotation ? Boolean(selectedAnnotation.showBorder) : showBorderDefault)
                          ? "translate-x-4"
                          : "translate-x-0"
                      }`}
                    />
                  </button>
                </div>

                {/* Selected Field Size / Scaling Slider */}
                {selectedAnnotation && (
                  <div className="pt-3 border-t border-slate-200/80">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-semibold text-slate-800">Size / Scale</span>
                      <span className="text-xs font-bold text-[#022977]">
                        {Math.round((selectedAnnotation.scale || 1) * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0.5"
                      max="2.5"
                      step="0.05"
                      value={selectedAnnotation.scale || 1}
                      onChange={(e) => updateAnnotationScale(selectedAnnotation.id, parseFloat(e.target.value))}
                      className="w-full accent-[#022977] cursor-pointer"
                    />
                  </div>
                )}
              </div>

              {/* Editable Tool Values */}
              <div className="rounded-xl border border-slate-200/90 bg-slate-50/60 p-4 sm:p-4.5 space-y-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                    Edit Field Values
                  </span>
                  <span className="text-[11px] text-slate-400 font-medium">Updates live</span>
                </div>

                {/* Signer Name Input */}
                <div>
                  <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1.5">
                    <label>Signature / Signer Name</label>
                    <span className="text-[10px] text-slate-400 font-mono">{signerName.length}/40</span>
                  </div>
                  <input
                    type="text"
                    maxLength={40}
                    value={signerName}
                    onChange={(e) => {
                      const val = e.target.value.slice(0, 40);
                      setSignerName(val);
                      setAnnotations((prev) => prev.map((a) =>
                        a.type === "signature" && a.signatureSource !== "drawn"
                          ? { ...a, content: val || "Signature" }
                          : a
                      ));
                    }}
                    placeholder="Alex Morgan"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#245FD4] focus:ring-2 focus:ring-[#245FD4]/20 outline-hidden shadow-2xs transition"
                  />
                </div>

                {/* Choose whether new signature fields use drawn ink or typed text. */}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setSignatureSourceChoice("typed")}
                    aria-pressed={signatureSource === "typed"}
                    className={`rounded-lg border px-3 py-2 text-xs font-medium transition ${signatureSource === "typed" ? "border-[#245FD4] bg-[#245FD4]/5 text-[#245FD4] ring-1 ring-[#245FD4]/30" : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"}`}
                  >
                    Typed text
                  </button>
                  <button
                    type="button"
                    onClick={() => setSignatureSourceChoice("drawn")}
                    disabled={!initialSignatureUrl}
                    aria-pressed={signatureSource === "drawn"}
                    className={`rounded-lg border px-3 py-2 text-xs font-medium transition disabled:cursor-not-allowed disabled:opacity-40 ${signatureSource === "drawn" ? "border-[#245FD4] bg-[#245FD4]/5 text-[#245FD4] ring-1 ring-[#245FD4]/30" : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"}`}
                  >
                    Drawn signature
                  </button>
                </div>

                {/* Custom Text Field */}
                <div>
                  <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1.5">
                    <label>Custom Text Value</label>
                    <span className="text-[10px] text-slate-400 font-mono">{customText.length}/100</span>
                  </div>
                  <input
                    type="text"
                    maxLength={100}
                    value={customText}
                    onChange={(e) => {
                      const val = e.target.value.slice(0, 100);
                      setCustomText(val);
                      if (selectedAnnotation && selectedAnnotation.type === "text") {
                        updateAnnotationContent(selectedAnnotation.id, val);
                      }
                    }}
                    placeholder="Enter custom text..."
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#245FD4] focus:ring-2 focus:ring-[#245FD4]/20 outline-hidden shadow-2xs transition"
                  />
                </div>

                {/* Stamp Text Field */}
                <div>
                  <div className="flex items-center justify-between text-xs font-medium text-slate-700 mb-1.5">
                    <label>Stamp Text</label>
                    <span className="text-[10px] text-slate-400 font-mono">{stampFieldValue.length}/30</span>
                  </div>
                  <input
                    type="text"
                    maxLength={30}
                    value={stampFieldValue}
                    onChange={(e) => {
                      const val = e.target.value.slice(0, 30);
                      setCustomStamp(val);
                      if (selectedAnnotation && selectedAnnotation.type === "stamp") {
                        updateAnnotationContent(selectedAnnotation.id, val);
                      }
                    }}
                    placeholder="e.g. APPROVED"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#245FD4] focus:ring-2 focus:ring-[#245FD4]/20 outline-hidden shadow-2xs uppercase transition"
                  />
                </div>
              </div>

              {/* Selected Annotation Quick Details */}
              {selectedAnnotation && selectedAnnotation.type !== "stamp" && (
                <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-3.5 sm:p-4 animate-in fade-in duration-150">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-blue-950 capitalize">
                      Editing: {selectedAnnotation.type}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeAnnotation(selectedAnnotation.id)}
                      className="text-xs text-red-600 hover:text-red-700 hover:underline font-semibold cursor-pointer"
                    >
                      {selectedAnnotation.type === "signature" ? "Delete signature" : "Delete"}
                    </button>
                  </div>
                  <input
                    type="text"
                    maxLength={selectedAnnotation.type === "signature" || selectedAnnotation.type === "initials" ? 40 : 100}
                    value={selectedAnnotation.content}
                    onChange={(e) => updateAnnotationContent(selectedAnnotation.id, e.target.value)}
                    className="w-full rounded-lg border border-blue-300 bg-white px-3 py-1.5 text-xs sm:text-sm text-slate-900 outline-hidden focus:border-[#245FD4] focus:ring-2 focus:ring-[#245FD4]/20"
                  />
                  <p className="mt-2 text-[11px] text-blue-800 leading-relaxed">
                    💡 Tip: Drag the box on the document to move it anywhere. Use the bottom-right corner handle to resize!
                  </p>
                </div>
              )}

              {/* Status notice */}
              <div className="p-3.5 sm:p-4 rounded-xl bg-blue-50/60 border border-blue-100/90 space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold text-blue-950">
                  <span>Placed Fields</span>
                  <span>{annotations.length} / {MAX_ANNOTATIONS} max</span>
                </div>
                {numPages > 1 && (
                  <div className="flex items-center justify-between text-[11px] font-medium text-blue-900 pt-1.5 border-t border-blue-200/60">
                    <span>Pages signed</span>
                    <span>{new Set(annotations.map((a) => a.page)).size} of {numPages}</span>
                  </div>
                )}
                <span className="text-[11px] text-blue-700 block leading-relaxed pt-0.5">
                  Click on PDF to place field. Drag any field to move it. Drag bottom-right handle or use slider to resize.
                </span>
              </div>

              {/* Validation Warning Alert Notice */}
              {validationNotice && (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start justify-between gap-2 animate-in fade-in">
                  <div className="flex items-start gap-1.5">
                    <span className="text-amber-600 font-bold">⚠</span>
                    <span>{validationNotice}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setValidationNotice(null)}
                    className="text-amber-700 hover:text-amber-950 font-bold ml-1 text-sm leading-none cursor-pointer"
                    title="Dismiss"
                  >
                    ×
                  </button>
                </div>
              )}

              {/* Download CTA Button */}
              <div className="pt-2">
                <button
                  type="button"
                  onClick={handleDownloadSignedPdf}
                  disabled={isExporting}
                  className="w-full py-3.5 rounded-xl bg-cta-gradient bg-gradient-to-r from-[#245FD4] to-[#022977] hover:opacity-95 text-white text-xs sm:text-sm font-semibold tracking-wide transition shadow-sm flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99] disabled:opacity-50"
                >
                  <span>{isExporting ? "Signing & Downloading..." : "Download PDF"}</span>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                  </svg>
                </button>
                {annotations.length === 0 && (
                  <p className="mt-2 text-center text-[11px] text-slate-400">
                    Click anywhere on your document to place a field before exporting
                  </p>
                )}
              </div>
            </div>

            {/* Right Pane: Document Viewer with annotations */}
            <div className="lg:col-span-8 flex flex-col items-center w-full min-w-0">
              {/* Scrollable Viewport Container to isolate zoom overflow */}
              <div className="w-full overflow-auto rounded-2xl border border-slate-200 bg-slate-100/60 p-4 shadow-md max-h-[750px] min-h-[580px]">
                <div
                  style={{
                    transform: `scale(${zoomLevel / 100})`,
                    transformOrigin: "top center",
                    width: `${zoomLevel}%`,
                    minWidth: "100%",
                  }}
                  className="relative mx-auto transition-transform flex justify-center"
                >
                {isLoadingPdf && (
                  <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-white/80 backdrop-blur-2xs">
                    <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-[#002B77]" />
                    <span className="mt-3 text-xs text-slate-600 font-medium">Loading document...</span>
                  </div>
                )}

                {/* The Canvas Container for the PDF page */}
                <div
                  ref={canvasContainerRef}
                  onClick={handleCanvasClick}
                  className="relative max-w-full bg-white rounded shadow-sm overflow-hidden cursor-crosshair select-none"
                >
                  <canvas ref={pdfCanvasRef} className="block max-w-full h-auto" />

                  {/* Placed Interactive Annotations on top of canvas */}
                  {annotations
                    .filter((a) => a.page === currentPage)
                    .map((ann) => {
                      const isSelected = selectedAnnotationId === ann.id;
                      const fieldColor = ann.color || selectedColor || "#002B77";
                      const hasBorder = Boolean(ann.showBorder);
                      const annScale = ann.scale || 1;
                      const signatureDataUrl = ann.signatureSource === "drawn"
                        ? ann.signatureDataUrl || initialSignatureUrl
                        : undefined;

                      return (
                        <div
                          key={ann.id}
                          onPointerDown={(e) => handlePointerDownMove(e, ann)}
                          onPointerMove={handlePointerMoveMove}
                          onPointerUp={handlePointerUpMove}
                          style={{
                            top: `${ann.y}%`,
                            left: `${ann.x}%`,
                            transform: `translate(-50%, -50%) scale(${annScale})`,
                            transformOrigin: "center center",
                          }}
                          className={`absolute z-10 group cursor-move select-none touch-none ${
                            isSelected ? "ring-2 ring-[#002B77] ring-offset-2 rounded-lg" : ""
                          }`}
                          title="Drag to reposition, click to select"
                        >
                          <div
                            className={`relative px-2.5 py-1 transition-colors ${
                              hasBorder
                                ? "rounded-lg border-2 border-solid bg-transparent"
                                : "rounded bg-transparent hover:bg-black/5"
                            }`}
                            style={{
                              borderColor: hasBorder ? fieldColor : undefined,
                            }}
                          >
                            {ann.type === "signature" ? (
                              signatureDataUrl ? (
                                <Image
                                  src={signatureDataUrl}
                                  alt="Placed Signature"
                                  width={140}
                                  height={44}
                                  className="h-9 w-auto object-contain pointer-events-none"
                                  unoptimized
                                />
                              ) : (
                                <span
                                  className={`font-serif italic whitespace-nowrap pointer-events-none max-w-[280px] sm:max-w-[340px] truncate block ${
                                    (ann.content || "").length > 28
                                      ? "text-xs sm:text-sm"
                                      : (ann.content || "").length > 18
                                      ? "text-sm sm:text-base"
                                      : (ann.content || "").length > 12
                                      ? "text-base sm:text-lg"
                                      : "text-lg sm:text-xl"
                                  }`}
                                  style={{ color: fieldColor }}
                                  title={ann.content}
                                >
                                  {ann.content}
                                </span>
                              )
                            ) : ann.type === "stamp" ? (
                              <span
                                className="text-xs font-bold tracking-wider whitespace-nowrap pointer-events-none max-w-[220px] truncate block"
                                style={{ color: fieldColor }}
                                title={ann.content}
                              >
                                [ {ann.content} ]
                              </span>
                            ) : ann.type === "checkbox" ? (
                              <span
                                className="text-sm font-bold pointer-events-none"
                                style={{ color: fieldColor }}
                              >
                                ✓
                              </span>
                            ) : (
                              <span
                                className="text-xs font-medium whitespace-nowrap pointer-events-none max-w-[260px] truncate block"
                                style={{ color: fieldColor }}
                                title={ann.content}
                              >
                                {ann.content}
                              </span>
                            )}

                            {/* Remove button badge (top-right) */}
                            <button
                              type="button"
                              onClick={(e) => removeAnnotation(ann.id, e)}
                              aria-label={`Delete ${ann.type === "signature" ? "signature" : `${ann.type} field`}`}
                              className={`absolute -top-3 -right-3 ${isSelected ? "flex h-7 w-7 text-xs" : "hidden group-hover:flex h-5 w-5 text-[9px]"} rounded-full bg-red-600 text-white items-center justify-center font-bold hover:bg-red-700 transition shadow-sm z-20 cursor-pointer`}
                              title={ann.type === "signature" ? "Delete signature" : "Delete field"}
                            >
                              ✕
                            </button>

                            {/* Resize Corner Handle (bottom-right) */}
                            <div
                              onPointerDown={(e) => handlePointerDownResize(e, ann)}
                              onPointerMove={handlePointerMoveResize}
                              onPointerUp={handlePointerUpResize}
                              className="absolute -bottom-1.5 -right-1.5 h-3.5 w-3.5 rounded-full bg-[#002B77] border-2 border-white shadow-sm cursor-se-resize opacity-0 group-hover:opacity-100 transition-opacity z-20"
                              title="Drag to resize"
                            />
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            </div>

              {/* Bottom Viewer Controls (Page & Zoom) */}
              <div className="w-full flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 mt-4 px-2">
                {/* Pagination Pill */}
                <div className="inline-flex items-center gap-2.5 rounded-full border border-slate-200/90 bg-white px-3 py-1.5 shadow-xs">
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    aria-label="Previous Page"
                    className="flex h-7 w-7 items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 active:scale-95 disabled:pointer-events-none disabled:opacity-35 cursor-pointer"
                  >
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth="2.5" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
                    </svg>
                  </button>
                  <span className="font-medium text-slate-800 text-xs sm:text-[13px] tracking-tight select-none">
                    Page <span className="font-semibold text-slate-900">{currentPage}</span> of{" "}
                    <span className="font-semibold text-slate-900">{numPages}</span>
                  </span>
                  <button
                    type="button"
                    disabled={currentPage >= numPages}
                    onClick={() => setCurrentPage((p) => Math.min(numPages, p + 1))}
                    aria-label="Next Page"
                    className="flex h-7 w-7 items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 active:scale-95 disabled:pointer-events-none disabled:opacity-35 cursor-pointer"
                  >
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth="2.5" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
                    </svg>
                  </button>
                </div>

                {/* Zoom Control Pill */}
                <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white px-2 py-1 shadow-xs">
                  <button
                    type="button"
                    onClick={() => setZoomLevel((z) => Math.max(75, z - 10))}
                    aria-label="Zoom Out"
                    disabled={zoomLevel <= 75}
                    className="flex h-7 w-7 items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 active:scale-95 disabled:pointer-events-none disabled:opacity-35 cursor-pointer"
                  >
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth="2.5" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 12h-15" />
                    </svg>
                  </button>
                  <span className="min-w-[44px] text-center font-semibold text-slate-800 text-xs sm:text-[13px] tracking-tight select-none">
                    {zoomLevel}%
                  </span>
                  <button
                    type="button"
                    onClick={() => setZoomLevel((z) => Math.min(125, z + 10))}
                    aria-label="Zoom In"
                    disabled={zoomLevel >= 125}
                    className="flex h-7 w-7 items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 active:scale-95 disabled:pointer-events-none disabled:opacity-35 cursor-pointer"
                  >
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth="2.5" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                    </svg>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
