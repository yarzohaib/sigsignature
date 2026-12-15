"use client";

import { useEffect, useRef } from "react";

export default function LandingPromoVideo() {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && video.paused) {
          void video.play().catch(() => {});
        } else if (!entry.isIntersecting && !video.paused) {
          video.pause();
          video.currentTime = 0;
        }
      },
      { threshold: 0.25 }
    );

    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      aria-label="Sig Signature product video"
      className="bg-[#FCFCFC] py-10 sm:py-14 lg:py-16"
    >
      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8 xl:px-12 2xl:max-w-[1536px] 3xl:max-w-[1720px]">
        <div className="mx-auto max-w-5xl">
          <div className="mb-7 text-center sm:mb-9">
            <h2 className="font-heading text-[clamp(1.8rem,1.125rem+2.25vw,2.7rem)] font-semibold leading-tight tracking-tight text-slate-900 lg:text-[43px] lg:leading-[1.12] xl:text-[49px] 2xl:text-[56px] 3xl:text-[61px] [text-wrap:balance]">
              Free Email Signature in <span className="bg-gradient-to-r from-[#245FD4] to-[#022977] bg-clip-text text-transparent">60 sec</span>
            </h2>
            <p className="mx-auto mt-4 max-w-[720px] font-body text-[15px] leading-relaxed text-[#6B6B6B] sm:mt-5 sm:text-base xl:text-lg 2xl:text-[20px] 3xl:text-[22px]">
              Create professional, production-ready HTML email signatures that work on all devices. No coding required. 3 Free Signatures
            </p>
          </div>

          <div className="w-full rounded-[var(--video-radius)] shadow-[0_18px_50px_rgba(2,41,119,0.14)] [--video-radius:1rem] sm:[--video-radius:1.5rem]">
            <div className="relative aspect-[1.82/1] w-full bg-white [clip-path:inset(0_round_var(--video-radius))]">
              {/* Extend the video past the clip to cover subpixel seams during playback. */}
              <video
                ref={videoRef}
                src="/videos/sig-promo-v10.mp4"
                poster="/sig-promo-v7-poster.webp"
                playsInline
                preload="none"
                muted
                aria-label="Sig Signature promotional video"
                className="absolute inset-x-0 top-0 block h-[calc(100%+1px)] w-full object-cover object-top"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}       
