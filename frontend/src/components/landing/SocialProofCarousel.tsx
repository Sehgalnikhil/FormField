"use client";
import { LandingDialog } from "./LandingDialog";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { X, ArrowLeft, ArrowRight } from "lucide-react";

interface StoryCard {
  company: string;
  stat: string;
  summary: string;
  fontStyle?: "sans" | "serif" | "mono" | "display";
}

const STORIES: StoryCard[] = [
  {
    company: "Pace Studio",
    stat: "One signup form fills 40% more classes at Pace Studio",
    summary: "A sample fitness studio maps class preferences to a welcome sequence.",
    fontStyle: "sans",
  },
  {
    company: "Double Stitch",
    stat: "Double Stitch brings custom orders into one place",
    summary: "A maker collects measurements and project briefs before a first fitting.",
    fontStyle: "sans",
  },
  {
    company: "Field Notes",
    stat: "A research team finds common ground in 24 interviews",
    summary: "A fictional team compares interview themes across a small sample study.",
    fontStyle: "serif",
  },
  {
    company: "Orchard",
    stat: "Orchard makes it easier to plan a first visit",
    summary: "Intake questions help visitors choose the right appointment.",
    fontStyle: "display",
  },
  {
    company: "Common Room",
    stat: "A neighborhood studio gets to know its members",
    summary: "A short survey records suggestions for the next season of events.",
    fontStyle: "serif",
  },
  {
    company: "Studio North",
    stat: "A clearer design brief starts with better questions",
    summary: "A project intake form collects goals, timing and design preferences.",
    fontStyle: "sans",
  },
  {
    company: "Forma",
    stat: "A product team listens before its next release",
    summary: "A feedback form groups ideas into a simple roadmap.",
    fontStyle: "mono",
  },
  {
    company: "Daybook",
    stat: "Event registration keeps every answer together",
    summary: "A local organizer gathers attendance and scheduling preferences.",
    fontStyle: "sans",
  },
  {
    company: "Open Air",
    stat: "Open Air builds a program around its community",
    summary: "A sample tour operator asks guests about their next destination.",
    fontStyle: "serif",
  },
  {
    company: "Atelier Co",
    stat: "Atelier Co collects client briefs in half the time",
    summary: "A creative collective routes project inquiries automatically.",
    fontStyle: "display",
  },
];

function BrandEmblem({ index }: { index: number }) {
  const variant = index % 5;
  if (variant === 0) {
    return (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <rect x="2" y="4" width="7" height="12" rx="2" fill="#29222B" />
        <path d="M11 4L18 4L14 16H11V4Z" fill="#29222B" />
      </svg>
    );
  }
  if (variant === 1) {
    return (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <circle cx="10" cy="10" r="8" fill="#29222B" />
        <circle cx="10" cy="10" r="3" fill="#FFFFFF" />
      </svg>
    );
  }
  if (variant === 2) {
    return (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <path d="M3 5H13L9 16H5L9 8H3V5Z" fill="#29222B" />
        <circle cx="15.5" cy="6.5" r="2" fill="#29222B" />
      </svg>
    );
  }
  if (variant === 3) {
    return (
      <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <rect x="3" y="3" width="6" height="6" rx="3" fill="#29222B" />
        <rect x="11" y="3" width="6" height="6" rx="1.5" fill="#29222B" />
        <rect x="3" y="11" width="14" height="6" rx="3" fill="#29222B" />
      </svg>
    );
  }
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path d="M4 15L10 4L16 15H4Z" stroke="#29222B" strokeWidth="2.2" strokeLinejoin="round" />
    </svg>
  );
}

export function SocialProofCarousel() {
  const trackRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();
  const [activeIdx, setActiveIdx] = useState(0);
  const [logoBatch, setLogoBatch] = useState(0);
  const [paused, setPaused] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const touchOrigin = useRef(0);

  function scrollToCard(index: number) {
    const next = (index + STORIES.length) % STORIES.length;
    setActiveIdx(next);
    requestAnimationFrame(() => {
      const track = trackRef.current;
      const card = track?.children[next] as HTMLElement | undefined;
      if (track && card) {
        track.scrollTo({
          left: card.offsetLeft - parseFloat(getComputedStyle(track).paddingLeft),
          behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
            ? "instant"
            : "smooth",
        });
      }
    });
  }

  useEffect(() => {
    if (paused || modalOpen) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setActiveIdx((prev) => {
        const next = (prev + 1) % STORIES.length;
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            const track = trackRef.current;
            const card = track?.children[next] as HTMLElement | undefined;
            if (track && card) {
              track.scrollTo({
                left:
                  next === 0
                    ? 0
                    : card.offsetLeft -
                      parseFloat(getComputedStyle(track).paddingLeft),
                behavior: "smooth",
              });
            }
          });
        });
        return next;
      });
    }, 2400);
    const logoTimer = window.setInterval(() => {
      setLogoBatch((b) => (b + 1) % 2);
    }, 2000);
    return () => {
      window.clearInterval(timer);
      window.clearInterval(logoTimer);
    };
  }, [paused, modalOpen]);

  const visibleMarks = logoBatch === 0 ? STORIES.slice(0, 5) : STORIES.slice(5, 10);
  const batchOffset = logoBatch === 0 ? 0 : 5;

  return (
    <section
      id="stories"
      className="ff-proof"
    >
      <motion.div
        className="ff-customers ff-container"
        initial={reducedMotion ? false : { opacity: 0, y: 28 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      >
        <h2 className="ff-customers-heading">
          Explore how teams use forms to understand their customers
        </h2>
        <div className="min-h-[80px]" aria-label="Illustrative businesses">
          <AnimatePresence mode="wait">
            <motion.div
              key={`batch-${logoBatch}`}
              className="ff-marks"
              initial={reducedMotion ? false : { opacity: 1 }}
              animate={{ opacity: 1 }}
              exit={reducedMotion ? undefined : { opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              {visibleMarks.map((s, idx) => {
                const storyIdx = batchOffset + idx;
                const isTabActive = activeIdx === storyIdx;
                return (
                  <motion.button
                    key={s.company}
                    type="button"
                    aria-pressed={isTabActive}
                    initial={
                      reducedMotion
                        ? false
                        : { opacity: 0, y: 6, filter: "blur(4px)" }
                    }
                    animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                    exit={
                      reducedMotion
                        ? undefined
                        : { opacity: 0, y: -4, filter: "blur(4px)" }
                    }
                    transition={{
                      duration: 0.36,
                      delay: reducedMotion ? 0 : idx * 0.05,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    whileHover={reducedMotion ? undefined : { y: -2, scale: 1.02 }}
                    whileTap={reducedMotion ? undefined : { scale: 0.98 }}
                    onClick={() => scrollToCard(storyIdx)}
                    className={`relative overflow-hidden ${
                      s.fontStyle === "serif"
                        ? "font-serif italic"
                        : s.fontStyle === "mono"
                        ? "font-mono"
                        : ""
                    }`}
                  >
                    <BrandEmblem index={storyIdx} />
                    <span>{s.company}</span>
                    {isTabActive && !reducedMotion && (
                      <motion.span
                        key={`prog-${activeIdx}`}
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: paused || modalOpen ? 0.5 : 1 }}
                        transition={{ duration: 3.4, ease: "linear" }}
                        className="absolute bottom-0 left-2 right-2 h-[2.5px] rounded-full bg-[#8F43EE] origin-left"
                      />
                    )}
                  </motion.button>
                );
              })}
            </motion.div>
          </AnimatePresence>
        </div>
      </motion.div>

      <div className="ff-stories">
        <div
          className="ff-story-track"
          ref={trackRef}
          onTouchStart={(e) => {
            touchOrigin.current = e.touches[0].clientX;
          }}
          onTouchEnd={(e) => {
            const delta = e.changedTouches[0].clientX - touchOrigin.current;
            if (Math.abs(delta) > 50)
              scrollToCard(activeIdx + (delta < 0 ? 1 : -1));
          }}
        >
          {STORIES.map((story, idx) => {
            const isCardActive = idx === activeIdx;
            return (
              <motion.button
                key={story.company}
                className="ff-story"
                aria-pressed={isCardActive}
                animate={
                  reducedMotion
                    ? undefined
                    : {
                        scale: isCardActive ? 1.018 : 0.985,
                        y: isCardActive ? -4 : 0,
                        opacity: isCardActive ? 1 : 0.88,
                      }
                }
                whileHover={reducedMotion ? undefined : { y: -5, scale: 1.02 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                onClick={() => scrollToCard(idx)}
                onKeyDown={(e) => {
                  if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                    e.preventDefault();
                    const next =
                      (idx + (e.key === "ArrowRight" ? 1 : STORIES.length - 1)) %
                      STORIES.length;
                    scrollToCard(next);
                    (trackRef.current?.children[next] as HTMLElement)?.focus({
                      preventScroll: true,
                    });
                  }
                }}
              >
                <div className="ff-story-brand">
                  <BrandEmblem index={idx} />
                  <span>{story.company}</span>
                </div>
                <span>{story.stat}</span>
              </motion.button>
            );
          })}
        </div>

        <div className="ff-story-controls">
          <button
            type="button"
            aria-label="Previous customer story"
            onClick={() => scrollToCard(activeIdx - 1)}
          >
            <ArrowLeft size={15} />
          </button>
          {STORIES.map((s, i) => (
            <button
              type="button"
              className="ff-dot"
              aria-label={"Show story " + (i + 1)}
              aria-pressed={i === activeIdx}
              key={s.company}
              onClick={() => scrollToCard(i)}
            />
          ))}
          <button
            type="button"
            aria-label="Next customer story"
            onClick={() => scrollToCard(activeIdx + 1)}
          >
            <ArrowRight size={15} />
          </button>
        </div>

        <button
          type="button"
          className="ff-button outline"
          onClick={() => setModalOpen(true)}
        >
          Read the sample stories
        </button>
      </div>

      {/* Customer Stories Modal */}
      {modalOpen && (
        <LandingDialog
          label="stories-modal-title"
          dismiss={() => setModalOpen(false)}
        >
          <div className="relative max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 sm:p-8 text-[#2A222B] shadow-2xl">
            <div className="flex items-center justify-between border-b border-black/10 pb-4">
              <h3
                id="stories-modal-title"
                className="font-display-serif text-[28px]"
              >
                Illustrative customer stories
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close customer stories"
                className="rounded-lg p-1.5 text-[#5E5460] hover:bg-black/5"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-5 space-y-4">
              {STORIES.map((story) => (
                <div
                  key={story.company}
                  className="rounded-xl border border-black/10 bg-[#FAF9FB] p-5"
                >
                  <p className="text-[13px] font-bold uppercase tracking-wider text-[#8F43EE]">
                    {story.company}
                  </p>
                  <p className="mt-1 text-[18px] font-medium text-[#2A222B]">
                    {story.stat}
                  </p>
                  <p className="mt-1.5 text-[14px] text-[#5E5460]">
                    {story.summary}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </LandingDialog>
      )}
    </section>
  );
}
