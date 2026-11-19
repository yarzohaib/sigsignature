"use client";

import { useState } from "react";
import Image from "next/image";
import DrawSignatureModal from "./DrawSignatureModal";
import TypeSignatureModal from "./TypeSignatureModal";

export default function ESignatureClientInteractive() {
  const [isDrawModalOpen, setIsDrawModalOpen] = useState(false);
  const [isTypeModalOpen, setIsTypeModalOpen] = useState(false);

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-10 max-w-5xl mx-auto">
        {/* Card 1: Draw Signature */}
        {/* Outer Deep Blue Border Container (Figma Rectangular border box) */}
        <div
          onClick={() => setIsDrawModalOpen(true)}
          className="group relative cursor-pointer select-none rounded-[16px] sm:rounded-[20px] p-4 sm:p-5 shadow-lg bg-[#002B77]"
        >
          {/* Inner White Box with balanced equal top and bottom padding */}
          <div className="rounded-[10px] sm:rounded-[12px] bg-white px-6 sm:px-8 lg:px-10 py-6 sm:py-7 lg:py-8 text-center h-full flex flex-col items-center justify-center">
            {/* Draw Sparkle Icon from Figma */}
            <div className="flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center mb-4">
              <Image
                src="/draw-sparkle.svg"
                alt="Draw Signature"
                width={47}
                height={47}
                className="h-10 w-10 sm:h-11 sm:w-11 object-contain"
              />
            </div>

            <h3
              className="font-heading text-xl sm:text-2xl font-bold text-slate-900 tracking-tight"
              style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
            >
              Draw Signature
            </h3>

            <p
              className="mt-2.5 font-body text-xs sm:text-sm text-slate-500 leading-relaxed max-w-sm"
              style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
            >
              Draw your signature using any device. Customize your ink color and stroke smoothness, then download it instantly in PNG or JPG format.
            </p>
          </div>
        </div>

        {/* Card 2: Type Signature */}
        {/* Outer Deep Blue Border Container (Figma Rectangular border box) */}
        <div
          onClick={() => setIsTypeModalOpen(true)}
          className="group relative cursor-pointer select-none rounded-[16px] sm:rounded-[20px] p-4 sm:p-5 shadow-lg bg-[#002B77]"
        >
          {/* Inner White Box with balanced equal top and bottom padding */}
          <div className="rounded-[10px] sm:rounded-[12px] bg-white px-6 sm:px-8 lg:px-10 py-6 sm:py-7 lg:py-8 text-center h-full flex flex-col items-center justify-center">
            {/* Keyboard Vector Icon from Figma */}
            <div className="flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center mb-4">
              <Image
                src="/keyboard-vector.svg"
                alt="Type Signature"
                width={44}
                height={47}
                className="h-10 w-10 sm:h-11 sm:w-11 object-contain"
              />
            </div>

            <h3
              className="font-heading text-xl sm:text-2xl font-bold text-slate-900 tracking-tight"
              style={{ fontFamily: "var(--font-montserrat), Montserrat, sans-serif" }}
            >
              Type Signature
            </h3>

            <p
              className="mt-2.5 font-body text-xs sm:text-sm text-slate-500 leading-relaxed max-w-sm"
              style={{ fontFamily: "var(--font-commissioner), Commissioner, sans-serif" }}
            >
              Type your name and explore elegant handwriting styles. Customize your signature with your favorite font and ink color, then download it instantly.
            </p>
          </div>
        </div>
      </div>

      {/* Interactive Draw & Type Signature Modals */}
      <DrawSignatureModal
        isOpen={isDrawModalOpen}
        onClose={() => setIsDrawModalOpen(false)}
      />
      <TypeSignatureModal
        isOpen={isTypeModalOpen}
        onClose={() => setIsTypeModalOpen(false)}
      />
    </>
  );
}
