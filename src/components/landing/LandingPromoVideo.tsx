"use client";

import { useEffect, useRef, useState } from "react";

const poster = "/sig-promo-v7-poster.webp";

export default function LandingPromoVideo() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const manuallyPaused = useRef(false);
  const lastAudibleVolume = useRef(1);
  const [playback, setPlayback] = useState<"paused" | "playing" | "ended">("paused");
  const [volume, setVolume] = useState(0);
  const [touchControlsVisible, setTouchControlsVisible] = useState(false);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) {
          video.pause();
        } else if (entry.intersectionRatio >= 0.25 && video.paused && !video.ended && !manuallyPaused.current) {
          void video.play().catch(() => {});
        }
      },
      { threshold: 0.25 }
    );

    observer.observe(video);
    return () => observer.disconnect();
  }, []);

  function togglePlayback() {
    const video = videoRef.current;
    if (!video) return;

    manuallyPaused.current = !video.paused && !video.ended;
    if (manuallyPaused.current) {
      video.pause();
    } else {
      if (video.ended) video.currentTime = 0;
      void video.play().catch(() => {});
    }
  }

  function changeVolume(nextVolume: number) {
    const video = videoRef.current;
    if (!video) return;

    video.volume = nextVolume;
    video.muted = nextVolume === 0;
    syncVolume(video);
  }

  function syncVolume(video: HTMLVideoElement) {
    if (video.volume > 0) lastAudibleVolume.current = video.volume;
    setVolume(video.muted ? 0 : video.volume);
  }

  const playbackLabel = playback === "playing" ? "Pause video" : playback === "ended" ? "Replay video" : "Play video";
  const volumeLabel = volume === 0 ? "Unmute video" : "Mute video";
  const controlClass = "inline-flex size-9 items-center justify-center rounded-full hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white";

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

          <div className="group/video relative aspect-[1.82/1] w-full bg-white [clip-path:inset(0_round_1rem)] sm:[clip-path:inset(0_round_1.5rem)]">
            {/* Overscan the right and bottom edges to cover subpixel seams during playback. */}
            <div
              className="absolute inset-0 h-[calc(100%+1px)] w-[calc(100%+1px)] bg-cover bg-left-top"
              style={{ backgroundImage: `url(${poster})` }}
              onPointerUp={(event) => {
                if (event.pointerType === "touch") setTouchControlsVisible((visible) => !visible);
              }}
            >
              <video
                ref={videoRef}
                src="/videos/sig-promo-v10.mp4"
                poster={poster}
                playsInline
                preload="none"
                muted={volume === 0}
                aria-label="Sig Signature promotional video"
                onPlay={() => setPlayback("playing")}
                onPause={(event) => setPlayback(event.currentTarget.ended ? "ended" : "paused")}
                onEnded={() => setPlayback("ended")}
                onVolumeChange={(event) => syncVolume(event.currentTarget)}
                className={`block size-full object-cover object-left-top ${playback === "ended" ? "opacity-0" : ""}`}
              />
            </div>
            <div
              className="pointer-events-none absolute bottom-3 right-3 flex items-center gap-1 rounded-full bg-slate-950/45 py-0.5 pr-3 pl-1.5 text-white opacity-0 backdrop-blur-md transition-opacity duration-200 group-hover/video:pointer-events-auto group-hover/video:opacity-100 has-[:focus-visible]:pointer-events-auto has-[:focus-visible]:opacity-100 data-[touch-visible=true]:pointer-events-auto data-[touch-visible=true]:opacity-100 motion-reduce:transition-none sm:bottom-5 sm:right-5"
              data-touch-visible={touchControlsVisible}
              role="group"
              aria-label="Video controls"
            >
              <button type="button" onClick={togglePlayback} aria-label={playbackLabel} title={playbackLabel} className={controlClass}>
                <svg className="size-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <path d={playback === "playing" ? "M7 5h3v14H7zm7 0h3v14h-3z" : "M8 5v14l11-7z"} />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => changeVolume(volume === 0 ? lastAudibleVolume.current : 0)}
                aria-label={volumeLabel}
                title={volumeLabel}
                className={controlClass}
              >
                <svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M11 5 6 9H3v6h3l5 4V5Z" />
                  <path d={volume === 0 ? "m17 9 4 6m0-6-4 6" : "M15.5 8.5a5 5 0 0 1 0 7m2.8-9.8a9 9 0 0 1 0 12.6"} />
                </svg>
              </button>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={volume}
                onChange={(event) => changeVolume(event.currentTarget.valueAsNumber)}
                aria-label="Video volume"
                className="landing-video-volume-slider w-16 focus-visible:outline-2 focus-visible:outline-white sm:w-20"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}       
