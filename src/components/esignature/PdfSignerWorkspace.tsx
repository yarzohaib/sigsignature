"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import Image from "next/image";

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
}

export default function PdfSignerWorkspace({
  initialSignatureUrl,
  initialSignatureName = "Alex Morgan",
}: PdfSignerWorkspaceProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState<string>("Document.pdf");
  const [pdfDataUri, setPdfDataUri] = useState<string | null>(null);
  const [isDocumentLoaded, setIsDocumentLoaded] = useState(false);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isLoadingPdf, setIsLoadingPdf] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  // Signer tools & placed annotations
  const [activeTool, setActiveTool] = useState<"signature" | "initials" | "text" | "date" | "checkbox" | "stamp">("signature");
  const [zoomLevel, setZoomLevel] = useState(100);
  const [currentPage, setCurrentPage] = useState(1);
  const [numPages, setNumPages] = useState(1);

  const [annotations, setAnnotations] = useState<PlacedAnnotation[]>([]);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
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

        pdfDocRef.current = pdf;
        setNumPages(pdf.numPages);
        setCurrentPage(1);
        setIsLoadingPdf(false);
        renderPdfPage(1);
      } catch (err) {
        console.error("Failed to load PDF:", err);
        if (!isCancelled) {
          setIsLoadingPdf(false);
          setFileError("Could not render the PDF file.");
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
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setFileError("Please upload a valid PDF document.");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setFileError("File size exceeds 10MB limit.");
      return;
    }

    setSelectedFile(file);
    setFileName(file.name);

    // Read file as DataURL to pass to PDF renderer
    const reader = new FileReader();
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
    const targetElement = canvasContainerRef.current;
    if (!targetElement) return;

    const rect = targetElement.getBoundingClientRect();
    const clickX = ((e.clientX - rect.left) / rect.width) * 100;
    const clickY = ((e.clientY - rect.top) / rect.height) * 100;

    let content = "";
    if (activeTool === "signature") content = initialSignatureName;
    else if (activeTool === "initials") content = "AM";
    else if (activeTool === "text") content = "Sample Text";
    else if (activeTool === "date") {
      const today = new Date();
      content = today.toLocaleDateString("en-US", { day: "numeric", month: "long", year: "numeric" });
    } else if (activeTool === "checkbox") content = "✓";
    else if (activeTool === "stamp") content = "APPROVED";

    const newAnnotation: PlacedAnnotation = {
      id: `ann-${Date.now()}`,
      type: activeTool,
      x: Math.max(3, Math.min(92, clickX)),
      y: Math.max(3, Math.min(94, clickY)),
      content,
      page: currentPage,
    };

    setAnnotations((prev) => [...prev, newAnnotation]);
  };

  const removeAnnotation = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setAnnotations((prev) => prev.filter((a) => a.id !== id));
  };

  // Sign & Download the actual PDF using pdf-lib
  const handleDownloadSignedPdf = async () => {
    if (isExporting) return;
    setIsExporting(true);

    try {
      const { PDFDocument, rgb, StandardFonts } = await import("pdf-lib");

      let pdfDoc: any;
      if (selectedFile) {
        const fileBuffer = await selectedFile.arrayBuffer();
        pdfDoc = await PDFDocument.load(fileBuffer);
      } else if (pdfDataUri) {
        // If loaded via data uri
        const res = await fetch(pdfDataUri);
        const buffer = await res.arrayBuffer();
        pdfDoc = await PDFDocument.load(buffer);
      } else {
        alert("Please upload a PDF document first.");
        setIsExporting(false);
        return;
      }

      const helveticaFont = await pdfDoc.embedFont(StandardFonts.Helvetica);
      const timesRomanItalic = await pdfDoc.embedFont(StandardFonts.TimesRomanItalic);

      let signatureImage: any = null;
      if (initialSignatureUrl && initialSignatureUrl.startsWith("data:image/png")) {
        try {
          signatureImage = await pdfDoc.embedPng(initialSignatureUrl);
        } catch (embedErr) {
          console.warn("Could not embed PNG directly, falling back to vector text:", embedErr);
        }
      }

      const pages = pdfDoc.getPages();

      // If user hasn't placed any manual annotation yet, auto-place the signature on current page at bottom
      const itemsToStamp = annotations.length > 0
        ? annotations
        : [
            {
              id: "auto-sig",
              type: "signature" as const,
              x: 50,
              y: 85,
              content: initialSignatureName,
              page: currentPage,
            },
          ];

      // Stamp each annotation
      for (const ann of itemsToStamp) {
        const targetPage = pages[ann.page - 1] || pages[0];
        if (!targetPage) continue;

        const { width, height } = targetPage.getSize();
        const pdfX = (ann.x / 100) * width;
        const pdfY = height - (ann.y / 100) * height; // Invert Y for PDF bottom-left origin

        if (ann.type === "signature") {
          if (signatureImage) {
            targetPage.drawImage(signatureImage, {
              x: Math.max(10, pdfX - 70),
              y: Math.max(10, pdfY - 25),
              width: 140,
              height: 48,
            });
          } else {
            targetPage.drawText(ann.content || initialSignatureName, {
              x: Math.max(10, pdfX - 50),
              y: Math.max(10, pdfY - 10),
              size: 24,
              font: timesRomanItalic,
              color: rgb(0, 0.17, 0.47), // #002B77
            });
          }
        } else if (ann.type === "initials") {
          targetPage.drawText(ann.content || "AM", {
            x: Math.max(10, pdfX - 15),
            y: Math.max(10, pdfY - 8),
            size: 16,
            font: timesRomanItalic,
            color: rgb(0, 0.17, 0.47),
          });
        } else if (ann.type === "stamp") {
          targetPage.drawText(`[ ${ann.content} ]`, {
            x: Math.max(10, pdfX - 35),
            y: Math.max(10, pdfY - 8),
            size: 14,
            font: helveticaFont,
            color: rgb(0.8, 0.1, 0.1),
          });
        } else {
          targetPage.drawText(ann.content, {
            x: Math.max(10, pdfX - 30),
            y: Math.max(10, pdfY - 6),
            size: 12,
            font: helveticaFont,
            color: rgb(0.1, 0.1, 0.1),
          });
        }
      }

      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes], { type: "application/pdf" });
      const downloadUrl = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = downloadUrl;
      a.download = `signed-${fileName.replace(/\.pdf$/i, "")}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(downloadUrl);
    } catch (err) {
      console.error("Failed to export signed PDF:", err);
      alert("Error generating signed PDF. Please check the document format.");
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto flex flex-col items-center">
      {/* Title */}
      <h2
        className="font-heading text-3xl sm:text-4xl lg:text-[40px] font-semibold text-slate-900 text-center tracking-tight"
        style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
      >
        Free Online <span className="text-[#002B77]">PDF Signer</span>
      </h2>
      <p
        className="mt-2 text-sm text-slate-500 text-center max-w-xl"
        style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
      >
        Upload your PDF, draw or type your signature, and download your signed document in seconds. No downloads or printing required.
      </p>

      {/* STATE A: EMPTY DROPZONE STATE */}
      {!isDocumentLoaded ? (
        <div className="w-full mt-8 flex flex-col items-center">
          <div
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onClick={() => fileInputRef.current?.click()}
            className={`w-full max-w-3xl rounded-2xl border-2 border-dashed p-10 sm:p-14 text-center cursor-pointer transition-all flex flex-col items-center justify-center ${
              isDraggingOver
                ? "border-[#002B77] bg-blue-50/50 scale-[1.01]"
                : "border-blue-400/80 bg-white hover:border-[#002B77] hover:bg-slate-50/50"
            }`}
          >
            <input
              type="file"
              ref={fileInputRef}
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  handleFileUpload(e.target.files[0]);
                }
              }}
              accept=".pdf"
              className="hidden"
            />

            <div className="flex h-14 w-14 items-center justify-center mb-4 text-[#002B77]">
              <svg className="h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
              </svg>
            </div>

            <h3 className="font-heading text-lg sm:text-xl font-semibold text-slate-800">
              Drop your PDF here
            </h3>

            <div className="mt-4">
              <button
                type="button"
                className="px-6 py-2.5 rounded-lg bg-[#002B77] text-white text-sm font-semibold hover:bg-[#00205b] shadow-sm transition"
              >
                Browse documents
              </button>
            </div>

            <p className="mt-4 text-xs text-slate-400">
              PDF only · Up to 10 MB · One document at a time
            </p>

            {fileError && (
              <p className="mt-3 text-xs text-red-600 font-medium">
                {fileError}
              </p>
            )}
          </div>

          {/* Blue Value Props Banner */}
          <div className="mt-10 w-full max-w-4xl rounded-2xl bg-gradient-to-r from-[#002B77] to-[#1E4EAA] text-white p-7 sm:p-8 shadow-md">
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
        /* STATE B: DOCUMENT EDITOR & PREVIEW */
        <div className="w-full mt-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Tool Sidebar */}
            <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-5 shadow-xs">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="truncate mr-2">
                  <h4 className="font-heading text-sm font-bold text-slate-900 truncate">
                    {fileName}
                  </h4>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Click any tool, then click anywhere on your PDF.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setIsDocumentLoaded(false);
                    setSelectedFile(null);
                    setPdfDataUri(null);
                  }}
                  className="shrink-0 text-xs text-[#002B77] hover:underline font-medium"
                >
                  Change file
                </button>
              </div>

              {/* Tools 2-column Grid */}
              <div className="grid grid-cols-2 gap-2.5 mt-4">
                {/* Signature Tool */}
                <button
                  type="button"
                  onClick={() => setActiveTool("signature")}
                  className={`p-3 rounded-xl border text-center transition flex flex-col items-center justify-center gap-1 ${
                    activeTool === "signature"
                      ? "border-[#002B77] bg-blue-50/60 ring-1 ring-[#002B77]"
                      : "border-slate-200 hover:border-slate-300 bg-white"
                  }`}
                >
                  <span className="text-xl font-serif italic text-[#002B77]">Ag</span>
                  <span className="text-xs font-medium text-slate-700">Signature</span>
                </button>

                {/* Initials Tool */}
                <button
                  type="button"
                  onClick={() => setActiveTool("initials")}
                  className={`p-3 rounded-xl border text-center transition flex flex-col items-center justify-center gap-1 ${
                    activeTool === "initials"
                      ? "border-[#002B77] bg-blue-50/60 ring-1 ring-[#002B77]"
                      : "border-slate-200 hover:border-slate-300 bg-white"
                  }`}
                >
                  <span className="text-base font-bold text-slate-800">AM</span>
                  <span className="text-xs font-medium text-slate-700">Initials</span>
                </button>

                {/* Text Tool */}
                <button
                  type="button"
                  onClick={() => setActiveTool("text")}
                  className={`p-3 rounded-xl border text-center transition flex flex-col items-center justify-center gap-1 ${
                    activeTool === "text"
                      ? "border-[#002B77] bg-blue-50/60 ring-1 ring-[#002B77]"
                      : "border-slate-200 hover:border-slate-300 bg-white"
                  }`}
                >
                  <span className="text-base font-bold text-slate-800">Aa</span>
                  <span className="text-xs font-medium text-slate-700">Text</span>
                </button>

                {/* Date Tool */}
                <button
                  type="button"
                  onClick={() => setActiveTool("date")}
                  className={`p-3 rounded-xl border text-center transition flex flex-col items-center justify-center gap-1 ${
                    activeTool === "date"
                      ? "border-[#002B77] bg-blue-50/60 ring-1 ring-[#002B77]"
                      : "border-slate-200 hover:border-slate-300 bg-white"
                  }`}
                >
                  <span className="text-base font-bold text-slate-800">19</span>
                  <span className="text-xs font-medium text-slate-700">Date</span>
                </button>

                {/* Checkbox Tool */}
                <button
                  type="button"
                  onClick={() => setActiveTool("checkbox")}
                  className={`p-3 rounded-xl border text-center transition flex flex-col items-center justify-center gap-1 ${
                    activeTool === "checkbox"
                      ? "border-[#002B77] bg-blue-50/60 ring-1 ring-[#002B77]"
                      : "border-slate-200 hover:border-slate-300 bg-white"
                  }`}
                >
                  <span className="text-base text-blue-600 font-bold">✓</span>
                  <span className="text-xs font-medium text-slate-700">Checkbox</span>
                </button>

                {/* Stamp Tool */}
                <button
                  type="button"
                  onClick={() => setActiveTool("stamp")}
                  className={`p-3 rounded-xl border text-center transition flex flex-col items-center justify-center gap-1 ${
                    activeTool === "stamp"
                      ? "border-[#002B77] bg-blue-50/60 ring-1 ring-[#002B77]"
                      : "border-slate-200 hover:border-slate-300 bg-white"
                  }`}
                >
                  <span className="text-base text-slate-700">♟</span>
                  <span className="text-xs font-medium text-slate-700">Stamp</span>
                </button>
              </div>

              {/* Status & count notice */}
              <div className="mt-4 p-3 rounded-lg bg-blue-50/60 border border-blue-100">
                <span className="text-[11px] font-semibold text-blue-900 block">
                  {annotations.length > 0
                    ? `${annotations.length} field${annotations.length > 1 ? "s" : ""} placed on page`
                    : "No fields placed yet"}
                </span>
                <span className="text-[11px] text-blue-700 block mt-0.5">
                  Click anywhere on your document to place your signature. Click any placed field to remove it.
                </span>
              </div>

              {/* Download CTA Button */}
              <div className="mt-5">
                <button
                  type="button"
                  onClick={handleDownloadSignedPdf}
                  disabled={isExporting}
                  className="w-full py-3 rounded-xl bg-[#002B77] hover:bg-[#00205b] text-white text-xs sm:text-sm font-semibold tracking-wide transition shadow-sm flex items-center justify-center gap-2 cursor-pointer active:scale-[0.99] disabled:opacity-50"
                >
                  <span>{isExporting ? "Signing & Downloading..." : "Download PDF"}</span>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
            </div>

            {/* Right Pane: Document Viewer with annotations */}
            <div className="lg:col-span-8 flex flex-col items-center w-full">
              <div
                style={{ transform: `scale(${zoomLevel / 100})`, transformOrigin: "top center" }}
                className="relative w-full rounded-2xl border border-slate-200 bg-slate-100/60 p-4 shadow-md transition-transform min-h-[580px] flex justify-center"
              >
                {isLoadingPdf && (
                  <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-white/80 backdrop-blur-2xs">
                    <div className="h-8 w-8 animate-spin rounded-full border-2 border-slate-200 border-t-[#002B77]" />
                    <span className="mt-3 text-xs text-slate-600 font-medium">Loading document...</span>
                  </div>
                )}

                {/* The actual Canvas Container for the PDF page */}
                <div
                  ref={canvasContainerRef}
                  onClick={handleCanvasClick}
                  className="relative max-w-full bg-white rounded shadow-sm overflow-hidden cursor-crosshair select-none"
                >
                  <canvas ref={pdfCanvasRef} className="block max-w-full h-auto" />

                  {/* Placed Interactive Annotations on top of canvas */}
                  {annotations
                    .filter((a) => a.page === currentPage)
                    .map((ann) => (
                      <div
                        key={ann.id}
                        onClick={(e) => removeAnnotation(ann.id, e)}
                        style={{
                          top: `${ann.y}%`,
                          left: `${ann.x}%`,
                        }}
                        className="absolute z-10 -translate-x-1/2 -translate-y-1/2 group cursor-pointer"
                        title="Click to remove"
                      >
                        <div className="relative px-3 py-1.5 rounded-lg border-2 border-[#002B77] bg-white/95 shadow-md group-hover:border-red-500 group-hover:bg-red-50 transition">
                          {ann.type === "signature" ? (
                            initialSignatureUrl ? (
                              <Image
                                src={initialSignatureUrl}
                                alt="Placed Signature"
                                width={140}
                                height={44}
                                className="h-9 w-auto object-contain"
                                unoptimized
                              />
                            ) : (
                              <span className="font-serif italic text-lg sm:text-xl text-[#002B77]">
                                {ann.content}
                              </span>
                            )
                          ) : ann.type === "stamp" ? (
                            <span className="text-xs font-bold text-red-600">
                              [ {ann.content} ]
                            </span>
                          ) : (
                            <span className="text-xs font-medium text-slate-800">
                              {ann.content}
                            </span>
                          )}

                          {/* Remove indicator badge */}
                          <span className="absolute -top-2 -right-2 hidden group-hover:flex h-4 w-4 rounded-full bg-red-600 text-white text-[9px] items-center justify-center font-bold">
                            ✕
                          </span>
                        </div>
                      </div>
                    ))}
                </div>
              </div>

              {/* Bottom Viewer Controls (Page & Zoom) */}
              <div className="w-full flex items-center justify-between text-xs text-slate-500 mt-4 px-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="px-2 py-0.5 rounded border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40"
                  >
                    ‹
                  </button>
                  <span>Page {currentPage} of {numPages}</span>
                  <button
                    type="button"
                    disabled={currentPage >= numPages}
                    onClick={() => setCurrentPage((p) => Math.min(numPages, p + 1))}
                    className="px-2 py-0.5 rounded border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40"
                  >
                    ›
                  </button>
                </div>

                <div className="flex items-center gap-2 bg-white rounded-lg border border-slate-200 px-3 py-1 shadow-2xs">
                  <button
                    type="button"
                    onClick={() => setZoomLevel((z) => Math.max(75, z - 10))}
                    className="hover:text-slate-900 font-bold px-1"
                  >
                    -
                  </button>
                  <span className="text-slate-700 font-medium">{zoomLevel}%</span>
                  <button
                    type="button"
                    onClick={() => setZoomLevel((z) => Math.min(125, z + 10))}
                    className="hover:text-slate-900 font-bold px-1"
                  >
                    +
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
