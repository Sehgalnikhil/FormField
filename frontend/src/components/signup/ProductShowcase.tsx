"use client";

import React, { useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { AnimatedCarousel } from "./AnimatedCarousel";
import { CarouselControls } from "./CarouselControls";

const TOTAL_SLIDES = 3;

export function ProductShowcase() {
  const prefersReducedMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(1);
  const [isPlaying, setIsPlaying] = useState(!prefersReducedMotion);

  useEffect(() => {
    if (!isPlaying || prefersReducedMotion) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % TOTAL_SLIDES);
    }, 5200);
    return () => clearInterval(timer);
  }, [isPlaying, prefersReducedMotion]);

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + TOTAL_SLIDES) % TOTAL_SLIDES);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % TOTAL_SLIDES);
  };

  return (
    <div className="relative flex h-full w-full flex-col justify-between bg-[#29222B] text-white py-10 px-4 overflow-hidden">
      <div className="h-4" />

      {/* Center Carousel */}
      <div className="my-auto flex flex-col items-center">
        <AnimatedCarousel
          activeIndex={activeIndex}
          onSelect={(idx) => setActiveIndex(idx)}
        />
        <CarouselControls
          total={TOTAL_SLIDES}
          activeIndex={activeIndex}
          isPlaying={isPlaying}
          onPrev={handlePrev}
          onNext={handleNext}
          onTogglePlay={() => setIsPlaying((p) => !p)}
          onSelect={(idx) => setActiveIndex(idx)}
        />
      </div>

      {/* Muted Product Information Footer (no fabricated endorsements) */}
      <div className="mx-auto max-w-md text-center pt-6">
        <p className="text-[12px] text-white/55">
          Formfield Educational Clone · Local Full-Stack Demo
        </p>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-[12px] font-medium text-white/40">
          <span>AI Prompt Demo</span>
          <span>Form Builder</span>
          <span>Live Analytics</span>
          <span>SQLite Storage</span>
        </div>
      </div>
    </div>
  );
}
