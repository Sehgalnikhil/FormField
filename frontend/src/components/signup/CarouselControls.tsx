"use client";

import React from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";

interface CarouselControlsProps {
  total: number;
  activeIndex: number;
  isPlaying: boolean;
  onPrev: () => void;
  onNext: () => void;
  onTogglePlay: () => void;
  onSelect: (index: number) => void;
}

export function CarouselControls({
  total,
  activeIndex,
  isPlaying,
  onPrev,
  onNext,
  onTogglePlay,
  onSelect,
}: CarouselControlsProps) {
  return (
    <div
      className="mt-5 flex items-center justify-center gap-4 text-white/80"
      role="group"
      aria-label="Showcase carousel controls"
    >
      <button
        type="button"
        onClick={onPrev}
        aria-label="Previous slide"
        className="rounded-md p-1 text-white/75 transition-colors hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C8A8E9]"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>

      <button
        type="button"
        onClick={onTogglePlay}
        aria-label={isPlaying ? "Pause autoplay" : "Play autoplay"}
        className="rounded-md p-1 text-white/90 transition-colors hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C8A8E9]"
      >
        {isPlaying ? (
          <Pause className="h-3.5 w-3.5 fill-current" />
        ) : (
          <Play className="h-3.5 w-3.5 fill-current" />
        )}
      </button>

      <div className="flex items-center gap-2" role="tablist" aria-label="Slides">
        {Array.from({ length: total }).map((_, idx) => {
          const active = idx === activeIndex;
          return (
            <button
              key={idx}
              type="button"
              role="tab"
              aria-selected={active}
              aria-label={`Slide ${idx + 1}`}
              onClick={() => onSelect(idx)}
              className={`h-[6px] rounded-full transition-all duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C8A8E9] ${
                active
                  ? "w-[14px] bg-white"
                  : "w-[6px] bg-white/35 hover:bg-white/60"
              }`}
            />
          );
        })}
      </div>

      <button
        type="button"
        onClick={onNext}
        aria-label="Next slide"
        className="rounded-md p-1 text-white/75 transition-colors hover:bg-white/10 hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C8A8E9]"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}
