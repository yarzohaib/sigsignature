"use client";

import { useRef, useState, type TouchEvent } from "react";

export default function LandingPromoVideo() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isMuted, setIsMuted] = useState(false);

  async function playVideo() {
    const video = videoRef.current;
    if (!video || !video.paused) return;

    try {
      await video.play();
    } catch {
      // If playback with sound is blocked, retry muted.
      video.muted = true;
      setIsMuted(true);
      try {
        await video.play();
      } catch {
        // Playback can remain unavailable when the browser blocks media.
      }
    }
  }

  function pauseVideo() {
    videoRef.current?.pause();
  }

  function toggleTouchPlayback(event: TouchEvent<HTMLDivElement>) {
    if ((event.target as HTMLElement).closest("button")) return;

    const video = videoRef.current;
    if (!video) return;

    if (video.paused) {
      void playVideo();
    } else {
      pauseVideo();
    }
  }

  function toggleMute() {
    const video = videoRef.current;
    if (!video) return;

    const nextMuted = !video.muted;
    video.muted = nextMuted;
    setIsMuted(nextMuted);
  }

  return (
    <section
      aria-label="Sig Signature product video"
      className="bg-[#FCFCFC] py-3 sm:py-4 lg:py-5"
    >
      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8 xl:px-12 2xl:max-w-[1536px] 3xl:max-w-[1720px]">
        <div className="w-full overflow-hidden border border-slate-200 bg-slate-950 shadow-[0_18px_50px_rgba(2,41,119,0.16)]">
          <div
            className="relative aspect-video w-full"
            onMouseEnter={() => void playVideo()}
            onMouseLeave={pauseVideo}
            onTouchStart={toggleTouchPlayback}
          >
            <video
              ref={videoRef}
              src="/videos/sig-promo-v7.mp4"
              poster="/sig-promo-v7-poster.webp"
              loop
              playsInline
              preload="metadata"
              muted={isMuted}
              aria-label="Sig Signature promotional video"
              className="absolute inset-0 h-full w-full object-cover"
            />

            <button
              type="button"
              onClick={toggleMute}
              aria-label={isMuted ? "Unmute video" : "Mute video"}
              aria-pressed={isMuted}
              title={isMuted ? "Turn sound on" : "Mute video"}
              className="absolute bottom-3 right-3 inline-flex h-11 w-11 items-center justify-center text-[#0B1A3D] transition hover:opacity-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:bottom-5 sm:right-5 sm:h-12 sm:w-12"
            >
              {isMuted ? (
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M11 5 6 9H3v6h3l5 4V5Z" />
                  <path d="m17 9 4 6m0-6-4 6" />
                </svg>
              ) : (
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M11 5 6 9H3v6h3l5 4V5Z" />
                  <path d="M15.5 8.5a5 5 0 0 1 0 7m2.8-9.8a9 9 0 0 1 0 12.6" />
                </svg>
              )}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
