"use client";

import React, { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Sparkles, UserPlus, Users, BarChart3, Check } from "lucide-react";

interface AnimatedCarouselProps {
  activeIndex: number;
  onSelect: (idx: number) => void;
}

const PROMPT_SAMPLE = "Build a lead generation form for FitCo";

function PromptCreationDemo({ active }: { active: boolean }) {
  const prefersReducedMotion = useReducedMotion();
  const [len, setLen] = useState(
    prefersReducedMotion ? PROMPT_SAMPLE.length : 0
  );

  useEffect(() => {
    if (!active || prefersReducedMotion) return;
    const t = setInterval(() => {
      setLen((p) => (p >= PROMPT_SAMPLE.length + 10 ? 0 : p + 1));
    }, 65);
    return () => clearInterval(t);
  }, [active, prefersReducedMotion]);

  const shown = PROMPT_SAMPLE.slice(0, Math.min(len, PROMPT_SAMPLE.length));
  const showPreview = len >= PROMPT_SAMPLE.length - 4;

  return (
    <div className="relative h-[220px] w-full flex flex-col justify-center gap-3 px-4 sm:px-8">
      <div className="rounded-[12px] border border-white/15 bg-[#1F1922]/85 p-3.5 shadow-lg">
        <div className="flex items-center justify-between mb-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#C8A8E9]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>AI Prompt Demo (Illustrative)</span>
          </span>
          <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-white/70">
            Demo
          </span>
        </div>
        <div className="min-h-[26px] text-[13px] text-white/95 font-normal">
          {shown}
          <span className="inline-block w-[1.5px] h-[14px] bg-[#C8A8E9] ml-0.5 align-middle animate-pulse" />
        </div>
      </div>

      <motion.div
        animate={{ opacity: showPreview ? 1 : 0.4, y: showPreview ? 0 : 4 }}
        transition={{ duration: 0.3 }}
        className="rounded-[12px] border border-white/15 bg-[#3B2E40]/90 p-3.5 shadow-xl"
      >
        <p className="text-[10px] uppercase tracking-wider text-[#C8A8E9] mb-1">
          Generated Question 1
        </p>
        <p className="text-[13px] font-medium text-white mb-2">
          Are you most interested in...
        </p>
        <div className="flex flex-wrap gap-1.5">
          {["Yoga", "Strength", "HIIT"].map((opt, idx) => (
            <span
              key={opt}
              className={`rounded-md border px-2.5 py-1 text-[11px] ${
                idx === 2
                  ? "border-[#D9F959] bg-[#D9F959]/15 text-[#D9F959]"
                  : "border-white/20 bg-white/5 text-white/80"
              }`}
            >
              {opt}
            </span>
          ))}
        </div>
      </motion.div>
    </div>
  );
}

function ConversationalFlowDemo({ active }: { active: boolean }) {
  const prefersReducedMotion = useReducedMotion();
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (!active || prefersReducedMotion) return;
    const t = setInterval(() => setSubmitted((s) => !s), 2600);
    return () => clearInterval(t);
  }, [active, prefersReducedMotion]);

  return (
    <div className="relative h-[220px] w-full flex items-center justify-center px-4">
      {/* Main Form Card matching reference */}
      <div className="relative w-full max-w-[340px] rounded-[12px] border border-white/15 bg-[#5E4F0E] overflow-hidden shadow-2xl grid grid-cols-12">
        <div className="col-span-7 p-4 flex flex-col justify-between min-h-[168px]">
          <span className="font-serif text-[11px] font-semibold text-white">
            FitCo
          </span>
          <div>
            <p className="text-[12px] font-medium leading-[1.25] text-white">
              Share your email to get a free class
            </p>
            <p className="mt-2 text-[10px] text-white/75 border-b border-white/30 pb-1 truncate">
              robin.smith@example.com
            </p>
            <span
              className={`mt-2.5 inline-flex items-center gap-1 rounded px-2.5 py-1 text-[10px] font-semibold transition-colors ${
                submitted
                  ? "bg-emerald-400 text-[#1E1920]"
                  : "bg-[#D9F959] text-[#29222B]"
              }`}
            >
              {submitted ? (
                <>
                  <Check className="h-3 w-3" /> Sent
                </>
              ) : (
                "Submit"
              )}
            </span>
          </div>
        </div>
        <div className="col-span-5 bg-gradient-to-br from-[#847221] via-[#5B4F18] to-[#2B260C]" />
      </div>

      {/* Floating Enrichment Nodes */}
      <motion.div
        animate={prefersReducedMotion ? undefined : { y: submitted ? -3 : 0 }}
        transition={{ duration: 0.4 }}
        className="absolute right-4 sm:right-8 top-3 rounded-[10px] border border-white/20 bg-[#2A222B]/95 px-3 py-2 shadow-xl flex items-center gap-2"
      >
        <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#9B51E0]/30 text-[#C8A8E9]">
          <Users className="h-3.5 w-3.5" />
        </span>
        <span className="text-[11px] font-medium text-white">
          Enrich contact data
        </span>
      </motion.div>

      <motion.div
        animate={prefersReducedMotion ? undefined : { y: submitted ? 3 : 0 }}
        transition={{ duration: 0.4 }}
        className="absolute right-8 sm:right-14 top-14 rounded-[10px] border border-white/20 bg-[#2A222B]/95 px-3 py-2 shadow-xl flex items-center gap-2"
      >
        <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#9B51E0]/30 text-[#C8A8E9]">
          <UserPlus className="h-3.5 w-3.5" />
        </span>
        <div>
          <p className="text-[11px] font-medium text-white">Add new contact</p>
          <p className="text-[9px] text-white/60">Prospect List</p>
        </div>
      </motion.div>
    </div>
  );
}

function ResponseAnalyticsDemo({ active }: { active: boolean }) {
  const prefersReducedMotion = useReducedMotion();
  const [pulse, setPulse] = useState(0);

  useEffect(() => {
    if (!active || prefersReducedMotion) return;
    const t = setInterval(() => setPulse((p) => (p + 1) % 3), 2000);
    return () => clearInterval(t);
  }, [active, prefersReducedMotion]);

  const bars = [
    { label: "HIIT", pct: pulse === 0 ? 64 : pulse === 1 ? 68 : 62 },
    { label: "Strength", pct: pulse === 0 ? 24 : pulse === 1 ? 21 : 26 },
    { label: "Yoga", pct: pulse === 0 ? 12 : pulse === 1 ? 11 : 12 },
  ];

  return (
    <div className="relative h-[220px] w-full flex items-center justify-center px-4 sm:px-8">
      <div className="w-full rounded-[12px] border border-white/15 bg-[#201A23]/90 p-4 shadow-xl">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-[#C8A8E9]" />
            <span className="text-[12px] font-medium text-white">
              Live Response Breakdown
            </span>
          </div>
          <span className="text-[11px] text-[#D9F959] font-semibold">
            {128 + pulse} responses
          </span>
        </div>

        <div className="space-y-2.5">
          {bars.map((b) => (
            <div key={b.label}>
              <div className="flex justify-between text-[11px] text-white/80 mb-1">
                <span>{b.label}</span>
                <span>{b.pct}%</span>
              </div>
              <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
                <motion.div
                  animate={{ width: `${b.pct}%` }}
                  transition={{ duration: 0.45 }}
                  className="h-full rounded-full bg-[#9B51E0]"
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

const SLIDES = [
  {
    eyebrow: "Create forms faster",
    title: "Turn prompts into conversational forms",
    render: (active: boolean) => <PromptCreationDemo active={active} />,
  },
  {
    eyebrow: "Manage your audience",
    title: "Enrich and segment contacts automatically",
    render: (active: boolean) => <ConversationalFlowDemo active={active} />,
  },
  {
    eyebrow: "Understand every answer",
    title: "Collect responses and track real-time insights",
    render: (active: boolean) => <ResponseAnalyticsDemo active={active} />,
  },
];

export function AnimatedCarousel({
  activeIndex,
  onSelect,
}: AnimatedCarouselProps) {
  const prefersReducedMotion = useReducedMotion();
  const prevIdx = (activeIndex - 1 + SLIDES.length) % SLIDES.length;
  const nextIdx = (activeIndex + 1) % SLIDES.length;

  return (
    <div className="relative w-full overflow-hidden py-2">
      {/* 3-Card Stage with Partially Visible Adjacent Cards */}
      <div className="flex items-center justify-center gap-5">
        {/* Left Partial Card */}
        <button
          type="button"
          onClick={() => onSelect(prevIdx)}
          aria-label={`Previous: ${SLIDES[prevIdx].title}`}
          className="hidden sm:flex shrink-0 w-[340px] lg:w-[460px] h-[350px] -ml-[260px] lg:-ml-[340px] rounded-[14px] border border-[#7D588A]/35 bg-[#29222B]/80 opacity-45 hover:opacity-65 transition-opacity p-6 flex-col justify-between text-left"
        >
          <div className="w-full text-center">
            <p className="text-[12px] text-white/60">{SLIDES[prevIdx].eyebrow}</p>
            <p className="mt-1 text-[16px] font-medium text-white/90">
              {SLIDES[prevIdx].title}
            </p>
          </div>
          <div className="h-[200px] w-full rounded-[10px] bg-white/[0.03] border border-white/10" />
        </button>

        {/* Center Active Card */}
        <motion.div
          key={activeIndex}
          initial={prefersReducedMotion ? false : { opacity: 0.65, x: 18 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="relative shrink-0 w-full max-w-[520px] min-h-[360px] rounded-[14px] border border-[#7D588A]/65 bg-[#29222B] p-6 sm:p-7 flex flex-col justify-between shadow-2xl overflow-hidden"
        >
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(90% 70% at 80% 85%, rgba(155, 81, 224, 0.35) 0%, rgba(41, 34, 43, 0) 70%)",
            }}
          />

          <div className="relative z-10 text-center">
            <p className="text-[12px] font-normal text-white/70">
              {SLIDES[activeIndex].eyebrow}
            </p>
            <h2 className="mt-1 text-[17px] sm:text-[19px] font-medium tracking-[-0.01em] text-white">
              {SLIDES[activeIndex].title}
            </h2>
          </div>

          <div className="relative z-10 mt-4 rounded-[12px] border border-white/10 bg-[#1D1720]/70 overflow-hidden">
            {SLIDES[activeIndex].render(true)}
          </div>
        </motion.div>

        {/* Right Partial Card */}
        <button
          type="button"
          onClick={() => onSelect(nextIdx)}
          aria-label={`Next: ${SLIDES[nextIdx].title}`}
          className="hidden sm:flex shrink-0 w-[340px] lg:w-[460px] h-[350px] -mr-[260px] lg:-mr-[340px] rounded-[14px] border border-[#7D588A]/35 bg-[#29222B]/80 opacity-45 hover:opacity-65 transition-opacity p-6 flex-col justify-between text-left"
        >
          <div className="w-full text-center">
            <p className="text-[12px] text-white/60">{SLIDES[nextIdx].eyebrow}</p>
            <p className="mt-1 text-[16px] font-medium text-white/90">
              {SLIDES[nextIdx].title}
            </p>
          </div>
          <div className="h-[200px] w-full rounded-[10px] bg-white/[0.03] border border-white/10" />
        </button>
      </div>
    </div>
  );
}
