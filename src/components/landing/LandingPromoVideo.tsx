"use client";

import Image from "next/image";
import { useEffect, useRef, useState, type ChangeEvent } from "react";

export default function LandingPromoVideo() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const hasAutoPlayed = useRef(false);
  const lastAudibleVolume = useRef(1);
  const [isMuted, setIsMuted] = useState(true);
  const [volume, setVolume] = useState(0);
  const [isPosterVisible, setIsPosterVisible] = useState(true);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !hasAutoPlayed.current) {
          hasAutoPlayed.current = true;
          setIsPosterVisible(false);
          video.play().catch(async () => {
            // Retry muted when the browser blocks audible autoplay.
            video.muted = true;
            setIsMuted(true);
            setVolume(0);
            try {
              await video.play();
            } catch {
              setIsPosterVisible(true);
            }
          });
        } else if (!entry.isIntersecting && !video.paused) {
          video.pause();
          video.currentTime = 0;
          setIsPosterVisible(true);
        }
      },
      { threshold: 0.25 }
    );

    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  async function replayVideo() {
    const video = videoRef.current;
    if (!video) return;

    video.currentTime = 0;
    setIsPosterVisible(false);
    try {
      await video.play();
    } catch {
      setIsPosterVisible(true);
    }
  }

  function handleVolumeChange(event: ChangeEvent<HTMLInputElement>) {
    const nextVolume = Number(event.target.value);
    const video = videoRef.current;
    if (video) {
      video.volume = nextVolume;
      video.muted = nextVolume === 0;
    }

    if (nextVolume > 0) lastAudibleVolume.current = nextVolume;
    setVolume(nextVolume);
    setIsMuted(nextVolume === 0);
  }

  function toggleMute() {
    const video = videoRef.current;
    if (!video) return;

    const nextMuted = !isMuted;
    if (nextMuted) {
      if (volume > 0) lastAudibleVolume.current = volume;
      setVolume(0);
    } else {
      const restoredVolume = lastAudibleVolume.current || 1;
      video.volume = restoredVolume;
      setVolume(restoredVolume);
    }
    video.muted = nextMuted;
    setIsMuted(nextMuted);
  }

  return (
    <section
      aria-label="Sig Signature product video"
      className="bg-[#FCFCFC] py-3 sm:py-4 lg:py-5"
    >
      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8 xl:px-12 2xl:max-w-[1536px] 3xl:max-w-[1720px]">
        <div className="w-full overflow-hidden rounded-md">
          <div className="group relative aspect-[1.82/1] w-full">
            <video
              ref={videoRef}
              src="/videos/sig-promo-v10.mp4"
              poster="/sig-promo-v7-poster.webp"
              playsInline
              preload="none"
              muted={isMuted}
              onEnded={() => setIsPosterVisible(true)}
              aria-label="Sig Signature promotional video"
              className="absolute inset-0 h-full w-full object-cover object-top"
            />

            {isPosterVisible && (
              <button
                type="button"
                onClick={() => void replayVideo()}
                aria-label="Play Sig Signature video"
                className="absolute inset-0 z-10 flex items-center justify-center"
              >
                <Image
                  src="/sig-promo-v7-poster.webp"
                  alt=""
                  fill
                  sizes="(max-width: 640px) calc(100vw - 2rem), (max-width: 1440px) calc(100vw - 6rem), 1440px"
                  className="object-cover object-top"
                />
                <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-white/90 text-[#0B1A3D] shadow-md transition hover:scale-105 sm:h-16 sm:w-16">
                  <svg className="ml-1 h-6 w-6 sm:h-7 sm:w-7" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M7 4.5v15l12-7.5-12-7.5Z" />
                  </svg>
                </span>
              </button>
            )}

            <div className="pointer-events-none absolute bottom-3 right-3 z-20 flex items-center gap-0 rounded-full bg-slate-950/35 px-2 py-1 opacity-0 backdrop-blur-sm transition-opacity duration-200 group-hover:pointer-events-auto group-hover:opacity-100 group-focus-within:pointer-events-auto group-focus-within:opacity-100 [@media(hover:none)]:pointer-events-auto [@media(hover:none)]:opacity-100 sm:bottom-5 sm:right-5">
              <button
                type="button"
                onClick={toggleMute}
                aria-label={isMuted ? "Unmute video" : "Mute video"}
                aria-pressed={isMuted}
                title={isMuted ? "Turn sound on" : "Mute video"}
                className="inline-flex h-8 w-7 items-center justify-center text-white transition hover:opacity-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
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

              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={volume}
                onChange={handleVolumeChange}
                aria-label="Video volume"
                title="Adjust video volume"
                className="landing-video-volume-slider -ml-1 w-16 sm:w-20"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}       
