"use client";

import React, { useMemo, useState } from "react";
import {
  Mic,
  Sparkles,
  ArrowLeft,
  Clock,
  Check,
  Zap,
  Search,
  Building2,
  X,
  CheckCircle2,
} from "lucide-react";

interface TranscriptClip {
  id: string;
  participant: string;
  role: string;
  timestamp: string;
  sentiment: "Positive" | "Neutral" | "Constructive";
  quote: string;
  aiSummary: string;
}

interface ResearchStudy {
  id: string;
  title: string;
  subtitle: string;
  cta: string;
  bg: string;
  image: string;
  format: "Text" | "Voice" | "Voice & Video";
  themes: string[];
  clips: TranscriptClip[];
}

const STUDIES: ResearchStudy[] = [
  {
    id: "packaging",
    title: "Packaging design comparison",
    subtitle: "Science vs. Nature design?",
    cta: "Take a look",
    bg: "#7A3429",
    image: "/showcase/feature-forms.jpg",
    format: "Voice & Video",
    themes: [
      "Natural matte texture signals clean ingredients",
      "High-contrast typography improves shelf legibility",
    ],
    clips: [
      {
        id: "clip-p1",
        participant: "Participant #03 (Maya L.)",
        role: "Weekly Skincare Buyer",
        timestamp: "01:14",
        sentiment: "Positive",
        quote:
          "The botanical palette immediately feels calmer and more trustworthy than the glossy clinical box.",
        aiSummary: "Strong preference for matte nature-forward packaging.",
      },
    ],
  },
  {
    id: "ai-work",
    title: "AI productivity at work",
    subtitle: "How are you boosting productivity with AI?",
    cta: "Take the study",
    bg: "#234978",
    image: "/showcase/feature-research.jpg",
    format: "Voice",
    themes: [
      "Meeting summarization saves 3+ hours weekly",
      "Teams want human-in-the-loop review before sending",
    ],
    clips: [
      {
        id: "clip-a1",
        participant: "Participant #07 (Devon R.)",
        role: "Product Operations Lead",
        timestamp: "02:08",
        sentiment: "Positive",
        quote:
          "I use AI to draft the first pass of every weekly update, then edit the tone myself in two minutes.",
        aiSummary: "First-draft acceleration is the highest-value workflow.",
      },
    ],
  },
  {
    id: "ebikes",
    title: "Rethinking the ride",
    subtitle: "Tell us how you feel about e-bikes",
    cta: "Let's talk",
    bg: "#DCE7F5",
    image: "/showcase/feature-growth.jpg",
    format: "Voice & Video",
    themes: [
      "Commuters prioritize removable battery charging",
      "Hill-assist torque is the top purchase trigger",
    ],
    clips: [
      {
        id: "clip-e1",
        participant: "Participant #11 (Alex T.)",
        role: "Urban Commuter",
        timestamp: "01:42",
        sentiment: "Positive",
        quote:
          "Once I tested the pedal assist on a 12% grade hill, I realized I could replace my second car.",
        aiSummary: "Test-ride hill performance drives conversion.",
      },
    ],
  },
];

export function ResearchFlowView() {
  const [activeStudyId, setActiveStudyId] = useState<string | null>(null);
  const [activeClipId, setActiveClipId] = useState<string>("clip-e1");
  const [demoModalOpen, setDemoModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const selectedStudy = useMemo(
    () => STUDIES.find((s) => s.id === activeStudyId) || null,
    [activeStudyId]
  );

  const activeClip = useMemo(() => {
    if (!selectedStudy) return null;
    return (
      selectedStudy.clips.find((c) => c.id === activeClipId) ||
      selectedStudy.clips[0] ||
      null
    );
  }, [selectedStudy, activeClipId]);

  if (selectedStudy) {
    return (
      <div className="flex-1 overflow-y-auto bg-[#F6F6F6] border-t border-[#E5E5E5] px-6 py-8">
        <div className="mx-auto max-w-[960px]">
          <div className="flex items-center justify-between border-b border-[#E5E5E5] pb-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setActiveStudyId(null)}
                className="inline-flex items-center gap-1.5 rounded-[7px] border border-[#E5E5E5] bg-white px-3 py-1.5 text-[12.5px] font-medium text-[#29252B] hover:bg-[#FAFAFA]"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>Back to Research Flow</span>
              </button>
              <h1 className="text-[18px] font-medium text-[#29252B]">
                {selectedStudy.title}
              </h1>
            </div>
            <span className="rounded-full bg-[#F4EDFC] px-2.5 py-0.5 text-[11px] font-medium text-[#8F43EE]">
              {selectedStudy.format} · Interactive Demo
            </span>
          </div>

          <div className="mt-5 grid gap-4 lg:grid-cols-3">
            <div className="space-y-4">
              <div className="rounded-[12px] border border-[#E5E5E5] bg-white p-4">
                <h2 className="text-[13px] font-semibold text-[#29252B]">
                  Synthesized themes
                </h2>
                <ul className="mt-2.5 space-y-2">
                  {selectedStudy.themes.map((t, i) => (
                    <li
                      key={i}
                      className="rounded-[7px] bg-[#FAFAFA] px-3 py-2 text-[12.5px] text-[#444444]"
                    >
                      {t}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-[12px] border border-[#E5E5E5] bg-white p-4">
                <h2 className="text-[13px] font-semibold text-[#29252B]">
                  Session clips ({selectedStudy.clips.length})
                </h2>
                <div className="mt-2.5 space-y-1.5">
                  {selectedStudy.clips.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setActiveClipId(c.id)}
                      className={`w-full rounded-[8px] border px-3 py-2 text-left transition-colors ${
                        activeClip?.id === c.id
                          ? "border-[#8F43EE] bg-[#F4EDFC]/50"
                          : "border-[#EFEFEF] hover:bg-[#FAFAFA]"
                      }`}
                    >
                      <div className="flex items-center justify-between text-[12px] font-medium text-[#29252B]">
                        <span>{c.participant}</span>
                        <span className="inline-flex items-center gap-1 text-[11px] text-[#666666]">
                          <Clock className="h-3 w-3" />
                          {c.timestamp}
                        </span>
                      </div>
                      <p className="mt-1 line-clamp-2 text-[12px] text-[#666666]">
                        “{c.quote}”
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="lg:col-span-2 rounded-[12px] border border-[#E5E5E5] bg-white p-5">
              {activeClip && (
                <>
                  <div className="flex items-center justify-between border-b border-[#EFEFEF] pb-3">
                    <div>
                      <p className="text-[14px] font-medium text-[#29252B]">
                        {activeClip.participant}
                      </p>
                      <p className="text-[12px] text-[#666666]">
                        {activeClip.role} · Timestamp {activeClip.timestamp}
                      </p>
                    </div>
                    <span className="rounded-full bg-[#E6F4F4] px-2.5 py-0.5 text-[11px] font-medium text-[#137A7F]">
                      {activeClip.sentiment}
                    </span>
                  </div>

                  <div className="mt-4 rounded-[10px] bg-[#29222B] p-6 text-white">
                    <p className="text-[11px] uppercase tracking-wider text-white/60">
                      Synchronized Session Highlight (Demo)
                    </p>
                    <p className="mt-2 text-[16px] leading-relaxed font-normal">
                      “{activeClip.quote}”
                    </p>
                  </div>

                  <div className="mt-4 rounded-[8px] border border-[#EFEFEF] bg-[#FAFAFA] p-3.5">
                    <div className="flex items-center gap-1.5 text-[12px] font-medium text-[#8F43EE]">
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>AI Moderator takeaway</span>
                    </div>
                    <p className="mt-1 text-[13px] text-[#444444]">
                      {activeClip.aiSummary}
                    </p>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 overflow-y-auto bg-white border-t border-[#E5E5E5]">
      <div className="mx-auto max-w-[920px] px-6 py-12 space-y-16">
        {/* Hero Section (Image 4) */}
        <section className="grid items-center gap-10 md:grid-cols-2">
          <div>
            <p className="text-[11.5px] font-semibold uppercase tracking-[0.1em] text-[#6D28D9]">
              Interactive Demo
            </p>
            <h1 className="mt-2.5 text-[30px] sm:text-[32px] font-bold leading-[1.18] tracking-[-0.03em] text-[#29252B]">
              Try AI-powered research and see the insights for yourself
            </h1>
            <p className="mt-3 text-[14.5px] leading-[1.6] text-[#555555]">
              Run studies, talk to real respondents, and generate decision-ready
              insights in hours, not weeks.
            </p>
            <div className="mt-5 flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setActiveStudyId("ebikes")}
                className="rounded-[9px] bg-[#6D28D9] px-4 py-2 text-[13px] font-semibold text-white shadow-[0_2px_8px_rgba(109,40,217,0.24)] hover:bg-[#5B21B6] transition-all active:scale-[0.98]"
              >
                Try for free
              </button>
              <button
                type="button"
                onClick={() => setActiveStudyId("ebikes")}
                className="rounded-[9px] border border-[#E5E5E5] bg-white px-4 py-2 text-[13px] font-semibold text-[#29252B] hover:bg-[#FAFAFA] transition-colors"
              >
                View demo
              </button>
            </div>
          </div>

          {/* Right Interview Preview Card */}
          <div
            className="relative overflow-hidden rounded-[14px] p-6 shadow-sm"
            style={{
              background:
                "linear-gradient(135deg, #2D2234 0%, #4E2F6B 55%, #241D28 100%)",
            }}
          >
            <div className="relative rounded-[12px] bg-[#DFECFA] p-5 min-h-[210px] flex flex-col justify-between">
              <span className="text-[11px] font-bold tracking-widest text-[#3A4D6B]">
                ROLL
              </span>

              <div className="my-4 max-w-[200px]">
                <p className="text-[14px] font-medium leading-[19px] text-[#29252B]">
                  How familiar are you with e-bikes?
                </p>
                <div className="mt-2.5 inline-flex items-center gap-1.5 rounded-full bg-white/80 px-2.5 py-1 text-[11.5px] font-medium text-[#5E3A8C]">
                  <span className="flex h-4 w-4 items-center justify-center rounded-full bg-[#7C3AED] text-white">
                    <Mic className="h-2.5 w-2.5" />
                  </span>
                  <span>Listening...</span>
                </div>
              </div>

              <div className="absolute bottom-3 right-3 h-[76px] w-[112px] overflow-hidden rounded-[8px] border border-white/60 shadow-md">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/showcase/feature-research.jpg"
                  alt="Research participant"
                  className="h-full w-full object-cover"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Use Cases Section (Image 4) */}
        <section>
          <h2 className="text-[20px] font-normal text-[#29252B]">
            See other use cases in action
          </h2>
          <p className="mt-1.5 max-w-[540px] text-[13px] leading-[19px] text-[#555555]">
            Step into a live study across text, video, or voice—and see the
            themes, sentiment, and highlight reels generated from real
            respondents.
          </p>

          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            {STUDIES.map((study) => {
              const isLight = study.id === "ebikes";
              return (
                <div
                  key={study.id}
                  onClick={() => setActiveStudyId(study.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      setActiveStudyId(study.id);
                    }
                  }}
                  className="group cursor-pointer overflow-hidden rounded-[12px] border border-[#E5E5E5] bg-white p-2 transition-shadow hover:shadow-md"
                >
                  <div
                    className="grid h-[150px] grid-cols-2 overflow-hidden rounded-[8px]"
                    style={{ backgroundColor: study.bg }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={study.image}
                      alt={study.title}
                      className="h-full w-full object-cover"
                    />
                    <div
                      className={`flex flex-col justify-center p-3 ${
                        isLight ? "text-[#29252B]" : "text-white"
                      }`}
                    >
                      <p className="text-[12px] font-medium leading-[15px]">
                        {study.title}
                      </p>
                      <p className="mt-1 text-[9.5px] opacity-80">
                        {study.subtitle}
                      </p>
                      <span
                        className={`mt-2.5 inline-block w-fit rounded-[5px] px-2 py-1 text-[9.5px] font-medium ${
                          isLight
                            ? "bg-[#6D28D9] text-white"
                            : "bg-white text-[#29252B]"
                        }`}
                      >
                        {study.cta}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Research Packages Section (Image 5) */}
        <section>
          <h2 className="text-[20px] font-normal text-[#29252B]">
            Research packages
          </h2>
          <p className="mt-1 text-[13px] text-[#555555]">
            Pay once, use your sessions on any study.
          </p>

          <div className="mt-5 grid gap-4 md:grid-cols-3">
            {/* Lite Research */}
            <div className="rounded-[12px] border border-[#E5E5E5] bg-white p-5">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-[7px] bg-[#F4EDFC] text-[#8F43EE]">
                <Zap className="h-3.5 w-3.5" />
              </span>
              <h3 className="mt-3 text-[15px] font-medium text-[#29252B]">
                Lite Research
              </h3>
              <p className="mt-1 text-[12px] leading-[17px] text-[#666666]">
                Short AI-moderated interviews to test a few ideas fast.
              </p>
              <p className="mt-4 text-[24px] font-normal text-[#29252B]">
                $499
              </p>
              <p className="text-[11px] text-[#777777]">
                Illustrative package (Demo)
              </p>
              <button
                type="button"
                onClick={() => setDemoModalOpen(true)}
                className="mt-4 rounded-[7px] border border-[#E5E5E5] px-3 py-1.5 text-[12px] font-medium text-[#29252B] hover:bg-[#FAFAFA]"
              >
                Buy package
              </button>
              <div className="mt-5 space-y-2.5 border-t border-[#F0F0F0] pt-4 text-[12px]">
                <div className="flex justify-between">
                  <span className="text-[#666666]">Total sessions</span>
                  <span className="font-medium text-[#29252B]">20</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#666666]">Panel respondents</span>
                  <span className="font-medium text-[#29252B]">10</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#666666]">Session length</span>
                  <span className="font-medium text-[#29252B]">
                    Up to 15 min
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#666666]">Valid for</span>
                  <span className="font-medium text-[#29252B]">60 days</span>
                </div>
              </div>
            </div>

            {/* Deep Research */}
            <div className="rounded-[12px] border border-[#E5E5E5] bg-white p-5">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-[7px] bg-[#F4EDFC] text-[#8F43EE]">
                <Search className="h-3.5 w-3.5" />
              </span>
              <h3 className="mt-3 text-[15px] font-medium text-[#29252B]">
                Deep Research
              </h3>
              <p className="mt-1 text-[12px] leading-[17px] text-[#666666]">
                Longer AI-moderated interviews to explore topics in depth.
              </p>
              <p className="mt-4 text-[24px] font-normal text-[#29252B]">
                $1,899
              </p>
              <p className="text-[11px] text-[#777777]">
                Illustrative package (Demo)
              </p>
              <button
                type="button"
                onClick={() => setDemoModalOpen(true)}
                className="mt-4 rounded-[7px] border border-[#E5E5E5] px-3 py-1.5 text-[12px] font-medium text-[#29252B] hover:bg-[#FAFAFA]"
              >
                Buy package
              </button>
              <div className="mt-5 space-y-2.5 border-t border-[#F0F0F0] pt-4 text-[12px]">
                <div className="flex justify-between">
                  <span className="text-[#666666]">Total sessions</span>
                  <span className="font-medium text-[#29252B]">80</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#666666]">Panel respondents</span>
                  <span className="font-medium text-[#29252B]">40</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#666666]">Session length</span>
                  <span className="font-medium text-[#29252B]">
                    Up to 20 min
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[#666666]">Valid for</span>
                  <span className="font-medium text-[#29252B]">60 days</span>
                </div>
              </div>
            </div>

            {/* Enterprise Research */}
            <div className="rounded-[12px] border border-[#E5E5E5] bg-white p-5">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-[7px] bg-[#F4EDFC] text-[#8F43EE]">
                <Building2 className="h-3.5 w-3.5" />
              </span>
              <h3 className="mt-3 text-[15px] font-medium text-[#29252B]">
                Enterprise Research
              </h3>
              <p className="mt-1 text-[12px] leading-[17px] text-[#666666]">
                Specialist audiences, at any volume.
              </p>
              <p className="mt-4 text-[24px] font-normal text-[#29252B]">
                Custom
              </p>
              <p className="text-[11px] text-[#777777]">
                Bespoke volumes and panels
              </p>
              <button
                type="button"
                onClick={() => setDemoModalOpen(true)}
                className="mt-4 rounded-[7px] border border-[#E5E5E5] px-3 py-1.5 text-[12px] font-medium text-[#29252B] hover:bg-[#FAFAFA]"
              >
                Get a custom quote
              </button>
              <ul className="mt-5 space-y-2 border-t border-[#F0F0F0] pt-4 text-[12px] text-[#555555]">
                {[
                  "Niche and Enterprise panels",
                  "Higher volume and repeat studies",
                  "Security and procurement support",
                  "Hands-on help from our team",
                ].map((item) => (
                  <li key={item} className="flex items-center gap-2">
                    <Check className="h-3.5 w-3.5 text-[#666666]" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="mt-10 text-center">
            <p className="text-[17px] font-semibold tracking-[-0.015em] text-[#29252B]">
              Ready to run your own study?
            </p>
            <button
              type="button"
              onClick={() => setDemoModalOpen(true)}
              className="mt-3 rounded-[9px] bg-[#6D28D9] px-5 py-2.5 text-[13px] font-semibold text-white shadow-[0_2px_8px_rgba(109,40,217,0.24)] hover:bg-[#5B21B6] transition-all active:scale-[0.98]"
            >
              Request a demo
            </button>
          </div>
        </section>
      </div>

      {/* Demo Request Modal */}
      {demoModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-[12px] border border-[#E5E5E5] bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-[#29252B]">
                Research Flow (Demo)
              </h2>
              <button
                type="button"
                onClick={() => setDemoModalOpen(false)}
                className="rounded-[6px] p-1 text-[#666666] hover:bg-[#F3F3F3]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2.5 text-[13px] text-[#555555]">
              Paid research packages are illustrative in this educational clone.
              Click any study card to explore the interactive transcript viewer.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setDemoModalOpen(false);
                  setActiveStudyId("ebikes");
                  showToast("Opened interactive study demo");
                }}
                className="rounded-[7px] bg-[#3C323F] px-3.5 py-1.5 text-[12.5px] font-medium text-white"
              >
                Open interactive study
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-[8px] bg-[#29252B] px-3.5 py-2 text-[12.5px] text-white shadow-lg">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
