"use client";
import { useEffect, useRef, useState, type RefObject } from "react";
import { Volume2, VolumeX } from "lucide-react";

// Load local film on approach with multi-threshold viewport awareness and smooth fade-in.
export function ShowcaseVideo({
  name,
  label,
  paused = false,
  allowMotion = false,
  activeRef,
  onProgress,
  onEnd,
  className = "",
  showSoundToggle = true,
}: {
  name: string;
  label: string;
  paused?: boolean;
  allowMotion?: boolean;
  activeRef?: RefObject<HTMLVideoElement | null>;
  onProgress?: (fraction: number) => void;
  onEnd?: () => void;
  className?: string;
  showSoundToggle?: boolean;
}) {
  const fallback = useRef<HTMLVideoElement>(null);
  const ref = activeRef ?? fallback;
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);
  const [muted, setMuted] = useState(true);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    let visible = false;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");

    function sync() {
      if (!video) return;
      if (visible && !document.hidden && !paused && (!motion.matches || allowMotion)) {
        if (!video.hasAttribute("src")) {
          video.src = "/showcase/" + name + ".mp4?v=3";
        }
        void video.play().catch(() => {});
      } else {
        video.pause();
      }
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        sync();
      },
      { threshold: [0, 0.1, 0.5, 1.0] }
    );
    observer.observe(video);
    motion.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
      video.pause();
    };
  }, [name, paused, allowMotion, ref]);

  useEffect(() => {
    const video = ref.current;
    if (!video || !onProgress) return;
    function update() {
      if (video && Number.isFinite(video.duration)) {
        onProgress?.(video.currentTime / video.duration);
      }
    }
    let frame = 0;
    function tick() {
      update();
      frame = video!.requestVideoFrameCallback(tick);
    }
    if (typeof video.requestVideoFrameCallback === "function") {
      frame = video.requestVideoFrameCallback(tick);
    }
    video.addEventListener("timeupdate", update);
    return () => {
      if (frame) video.cancelVideoFrameCallback(frame);
      video.removeEventListener("timeupdate", update);
    };
  }, [ref, onProgress]);

  const toggleSound = (e: React.MouseEvent) => {
    e.stopPropagation();
    const video = ref.current;
    const nextMuted = !muted;
    setMuted(nextMuted);
    if (video) {
      video.muted = nextMuted;
      if (!nextMuted && video.paused && !paused) {
        void video.play().catch(() => {});
      }
    }
  };

  return (
    <>
      <video
        ref={ref}
        className={`${className} transition-opacity duration-500 ease-out ${
          ready ? "opacity-100" : "opacity-90"
        }`}
        muted={muted}
        playsInline
        loop={!onEnd}
        preload="metadata"
        poster={"/showcase/" + name + ".jpg?v=3"}
        aria-label={label}
        onLoadedData={() => setReady(true)}
        onError={() => setError(true)}
        onEnded={() => onEnd?.()}
      />
      {showSoundToggle && !error && (
        <button
          type="button"
          onClick={toggleSound}
          aria-label={muted ? "Tap for sound" : "Mute sound"}
          className="absolute top-3.5 right-3.5 z-30 inline-flex items-center gap-1.5 rounded-full border border-white/30 bg-black/45 px-3 py-1.5 text-[12px] font-medium text-white backdrop-blur-md transition-all hover:bg-black/65 hover:scale-105 active:scale-95"
        >
          {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5 text-[#eccffa]" />}
          <span>{muted ? "Tap for sound" : "Sound on"}</span>
        </button>
      )}
      {error && (
        <span className="ff-media-error">
          Video unavailable.
        </span>
      )}
    </>
  );
}
