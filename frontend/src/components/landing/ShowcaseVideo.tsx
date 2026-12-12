"use client";
import { useEffect, useRef, useState, type RefObject } from "react";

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
}: {
  name: string;
  label: string;
  paused?: boolean;
  allowMotion?: boolean;
  activeRef?: RefObject<HTMLVideoElement | null>;
  onProgress?: (fraction: number) => void;
  onEnd?: () => void;
  className?: string;
}) {
  const fallback = useRef<HTMLVideoElement>(null);
  const ref = activeRef ?? fallback;
  const [ready, setReady] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    let visible = false;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");

    function sync() {
      if (!video) return;
      if (visible && !document.hidden && !paused && (!motion.matches || allowMotion)) {
        if (!video.hasAttribute("src")) {
          video.src = "/showcase/" + name + ".mp4?v=2";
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

  return (
    <>
      <video
        ref={ref}
        className={`${className} transition-opacity duration-500 ease-out ${
          ready ? "opacity-100" : "opacity-90"
        }`}
        muted
        playsInline
        loop={!onEnd}
        preload="metadata"
        poster={"/showcase/" + name + ".jpg"}
        aria-label={label}
        onLoadedData={() => setReady(true)}
        onCanPlay={() => setReady(true)}
        onEnded={onEnd}
        onError={() => setError(true)}
      />
      {error && (
        <span className="ff-media-error">
          Video unavailable. Showing the demonstration preview.
        </span>
      )}
    </>
  );
}
