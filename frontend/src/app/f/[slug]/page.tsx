"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  ChevronUp,
  ChevronDown,
  Check,
  Loader2,
  Star,
  AlertCircle,
  CornerDownLeft,
  Upload,
  PenTool,
  Calendar,
  ExternalLink,
  RotateCcw,
  Sparkles,
  CreditCard,
} from "lucide-react";
import { api, FormRecord } from "@/lib/api";

const QUESTION_EASE = [0.22, 1, 0.36, 1] as const;

const stageVariants = {
  enter: (dir: number) => ({
    opacity: 0,
    y: dir >= 0 ? 44 : -38,
    rotateX: dir >= 0 ? -7 : 6,
    scale: 0.985,
  }),
  center: {
    opacity: 1,
    y: 0,
    rotateX: 0,
    scale: 1,
  },
  exit: (dir: number) => ({
    opacity: 0,
    y: dir >= 0 ? -38 : 44,
    rotateX: dir >= 0 ? 6 : -7,
    scale: 0.985,
  }),
};

function SignaturePad({
  value,
  onChange,
  accent,
}: {
  value: string;
  onChange: (val: string) => void;
  accent: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const [typedName, setTypedName] = useState("");

  const startDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    drawingRef.current = true;
    ctx.strokeStyle = accent || "#191919";
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(x, y);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const moveDraw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const endDraw = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    onChange(typedName.trim() ? `Signed: ${typedName.trim()}` : "Signed: canvas pad");
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext("2d");
      ctx?.clearRect(0, 0, canvas.width, canvas.height);
    }
    setTypedName("");
    onChange("");
  };

  return (
    <div className="max-w-md space-y-3">
      <div className="relative overflow-hidden rounded-[12px] border border-current/25 bg-current/[0.04]">
        <canvas
          ref={canvasRef}
          width={440}
          height={150}
          onPointerDown={startDraw}
          onPointerMove={moveDraw}
          onPointerUp={endDraw}
          onPointerLeave={endDraw}
          className="h-[150px] w-full touch-none cursor-crosshair"
        />
        <div className="flex items-center justify-between border-t border-current/15 px-3 py-1.5 text-[11.5px] opacity-75">
          <span className="inline-flex items-center gap-1.5">
            <PenTool className="h-3.5 w-3.5" />
            {value ? value : "Draw your signature above"}
          </span>
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex items-center gap-1 rounded px-2 py-0.5 hover:bg-current/10 transition-colors"
          >
            <RotateCcw className="h-3 w-3" />
            Clear
          </button>
        </div>
      </div>
      <input
        type="text"
        value={typedName}
        onChange={(e) => {
          const next = e.target.value;
          setTypedName(next);
          onChange(next.trim() ? `Signed: ${next.trim()}` : "");
        }}
        placeholder="Or type your full legal name..."
        className="w-full border-b border-current/30 bg-transparent py-2 text-[15px] placeholder:opacity-40 focus:border-current focus:outline-none"
      />
    </div>
  );
}

function PublicFormContent() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;
  const reducedMotion = useReducedMotion();

  const [form, setForm] = useState<FormRecord | null>(null);
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const [history, setHistory] = useState<number[]>([]);
  const [onWelcome, setOnWelcome] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hoveredStar, setHoveredStar] = useState<number | null>(null);
  const autoAdvanceTimer = useRef<number | null>(null);

  useEffect(() => {
    api
      .getPublicForm(slug)
      .then((data) => {
        setForm(data);
        if (data.theme?.welcomeScreen?.enabled) {
          setOnWelcome(true);
        }
        setLoading(false);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Form not found");
        setLoading(false);
      });
    return () => {
      if (autoAdvanceTimer.current) window.clearTimeout(autoAdvanceTimer.current);
    };
  }, [slug]);

  const questions = useMemo(() => form?.questions ?? [], [form]);
  const currentQ = questions[step];

  const choiceOptions = useMemo(() => {
    if (!currentQ) return [];
    const base =
      currentQ.options && currentQ.options.length > 0
        ? currentQ.options
        : currentQ.type === "yes_no"
        ? ["Yes", "No"]
        : [];
    return [
      ...base,
      ...(currentQ.otherOption ? ["Other"] : []),
      ...(currentQ.noneOption ? ["None of the above"] : []),
    ];
  }, [currentQ]);

  const advanceWithAnswers = useCallback(
    async (nextAnswers: Record<string, string>) => {
      if (!form || !currentQ || submitting) return;
      const val = (nextAnswers[currentQ.id] || "").trim();
      if (currentQ.required && !val) {
        setError("Please fill this in to continue.");
        return;
      }
      if (
        currentQ.type === "email" &&
        val &&
        !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(val)
      ) {
        setError("Please enter a valid email address.");
        return;
      }
      setError(null);

      // Evaluate conditional logic rules
      const matchedRule = (currentQ.logicRules || []).find(
        (r) => r.answer === val
      );
      if (matchedRule) {
        if (matchedRule.jumpToQuestionId === "__END__") {
          setSubmitting(true);
          try {
            await api.submitResponse(form.slug, nextAnswers);
            setSubmitted(true);
          } catch (err) {
            setError(err instanceof Error ? err.message : "Submission failed");
          } finally {
            setSubmitting(false);
          }
          return;
        }
        const targetIdx = questions.findIndex(
          (q) => q.id === matchedRule.jumpToQuestionId
        );
        if (targetIdx > step) {
          setDirection(1);
          setHistory((prev) => [...prev, step]);
          setStep(targetIdx);
          return;
        }
      }

      if (step < questions.length - 1) {
        setDirection(1);
        setHistory((prev) => [...prev, step]);
        setStep((s) => s + 1);
      } else {
        setSubmitting(true);
        try {
          await api.submitResponse(form.slug, nextAnswers);
          setSubmitted(true);
        } catch (err) {
          setError(err instanceof Error ? err.message : "Submission failed");
        } finally {
          setSubmitting(false);
        }
      }
    },
    [form, currentQ, submitting, questions, step]
  );

  const handleNext = useCallback(() => {
    void advanceWithAnswers(answers);
  }, [advanceWithAnswers, answers]);

  const handlePrev = useCallback(() => {
    setError(null);
    setDirection(-1);
    if (history.length > 0) {
      const prevStep = history[history.length - 1];
      setHistory((h) => h.slice(0, -1));
      setStep(prevStep);
    } else {
      setStep((s) => Math.max(0, s - 1));
    }
  }, [history]);

  const toggleMultiChoice = useCallback(
    (opt: string) => {
      if (!currentQ) return;
      const existing = (answers[currentQ.id] || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const next = existing.includes(opt)
        ? existing.filter((x) => x !== opt)
        : [...existing, opt];
      setAnswers({ ...answers, [currentQ.id]: next.join(", ") });
      setError(null);
    },
    [answers, currentQ]
  );

  const selectSingleAndMaybeAdvance = useCallback(
    (opt: string) => {
      if (!currentQ) return;
      const nextAnswers = { ...answers, [currentQ.id]: opt };
      setAnswers(nextAnswers);
      setError(null);
      if (autoAdvanceTimer.current) window.clearTimeout(autoAdvanceTimer.current);
      if (step < questions.length - 1) {
        autoAdvanceTimer.current = window.setTimeout(() => {
          void advanceWithAnswers(nextAnswers);
        }, 260);
      }
    },
    [answers, currentQ, step, questions.length, advanceWithAnswers]
  );

  // Global keyboard shortcuts (A-Z for choices, 1-5 for rating, Enter to continue)
  useEffect(() => {
    if (!form || loading || submitted) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === "INPUT" || target.tagName === "TEXTAREA");

      if (onWelcome) {
        if (e.key === "Enter") {
          e.preventDefault();
          setDirection(1);
          setOnWelcome(false);
        }
        return;
      }

      if (!currentQ) return;

      if (!isTyping && e.key === "Enter") {
        e.preventDefault();
        handleNext();
        return;
      }

      if (
        !isTyping &&
        (currentQ.type === "multiple_choice" || currentQ.type === "yes_no")
      ) {
        const upper = e.key.toUpperCase();
        if (upper.length === 1 && upper >= "A" && upper <= "Z") {
          const idx = upper.charCodeAt(0) - 65;
          const opt = choiceOptions[idx];
          if (opt) {
            e.preventDefault();
            if (currentQ.multipleSelection) {
              toggleMultiChoice(opt);
            } else {
              selectSingleAndMaybeAdvance(opt);
            }
          }
        } else if (currentQ.type === "yes_no") {
          if (upper === "Y" && choiceOptions[0]) {
            e.preventDefault();
            selectSingleAndMaybeAdvance(choiceOptions[0]);
          } else if (upper === "N" && choiceOptions[1]) {
            e.preventDefault();
            selectSingleAndMaybeAdvance(choiceOptions[1]);
          }
        }
      }

      if (!isTyping && currentQ.type === "rating") {
        if (["1", "2", "3", "4", "5"].includes(e.key)) {
          e.preventDefault();
          selectSingleAndMaybeAdvance(e.key);
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    form,
    loading,
    submitted,
    onWelcome,
    currentQ,
    choiceOptions,
    handleNext,
    toggleMultiChoice,
    selectSingleAndMaybeAdvance,
  ]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#2A222B] text-white">
        <Loader2 className="h-5 w-5 animate-spin mr-2.5 text-[#D9F959]" />
        <span className="text-[14px] tracking-tight opacity-85">Loading form...</span>
      </div>
    );
  }

  if (!form) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#2A222B] text-white p-6 text-center">
        <h1 className="font-display-serif text-[36px]">Form not found</h1>
        <p className="mt-2 text-white/70">{error}</p>
        <Link
          href="/"
          className="mt-6 rounded-[10px] bg-white px-5 py-2.5 text-[14px] font-medium text-[#2A222B]"
        >
          Back to Home
        </Link>
      </div>
    );
  }

  const progress = questions.length
    ? (step + (submitted ? 1 : 0)) / questions.length
    : 1;

  const welcome = form.theme?.welcomeScreen;
  const ending = form.theme?.endingScreen;
  const accent = form.theme.accentColor || "#D9F959";
  const btnText = form.theme.buttonTextColor || "#2A222B";

  return (
    <div
      className="relative min-h-screen flex flex-col justify-between overflow-hidden transition-colors duration-500"
      style={{
        backgroundColor: form.theme.background || "#2A222B",
        color: form.theme.textColor || "#FAF9FB",
        fontFamily: form.theme.fontFamily || undefined,
      }}
    >
      {/* Subtle 3D Ambient Lighting Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 opacity-20"
        style={{
          background: `radial-gradient(ellipse 65% 50% at 80% 15%, ${accent} 0%, transparent 70%), radial-gradient(ellipse 50% 40% at 15% 85%, ${accent} 0%, transparent 72%)`,
        }}
      />

      {/* Top 240Hz GPU-Composited Progress Bar */}
      <div className="relative z-20 w-full h-[4px] bg-current/10 overflow-hidden">
        <div
          className="h-full w-full origin-left will-change-transform transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{
            transform: `scaleX(${submitted ? 1 : onWelcome ? 0 : progress})`,
            backgroundColor: accent,
          }}
        />
      </div>

      {/* Minimal Header */}
      <header className="relative z-20 flex items-center justify-between px-6 sm:px-10 py-5">
        <span className="font-serif text-[17px] font-medium tracking-tight opacity-90">
          {form.title}
        </span>
        <Link
          href="/workspace"
          className="rounded-full border border-current/20 px-3 py-1 text-[11.5px] opacity-75 hover:opacity-100 hover:bg-current/10 transition-all"
        >
          Workspace
        </Link>
      </header>

      {/* Main 3D Perspective Question Stage */}
      <main
        className="relative z-10 flex-1 flex items-center justify-center px-6 py-10"
        style={{ perspective: "1200px" }}
      >
        <div className="w-full max-w-[680px]">
          {onWelcome && welcome ? (
            <motion.div
              initial={reducedMotion ? false : { opacity: 0, y: 24, rotateX: -5 }}
              animate={{ opacity: 1, y: 0, rotateX: 0 }}
              transition={{ duration: 0.4, ease: QUESTION_EASE }}
              style={{ transformStyle: "preserve-3d" }}
              className="text-center space-y-5"
            >
              <h1 className="font-display-serif text-[40px] sm:text-[52px] leading-[1.1] tracking-tight">
                {welcome.title}
              </h1>
              {welcome.description && (
                <p className="mx-auto max-w-lg text-[17px] leading-relaxed opacity-80">
                  {welcome.description}
                </p>
              )}
              <div className="pt-2 flex items-center justify-center gap-3">
                <motion.button
                  type="button"
                  whileHover={reducedMotion ? undefined : { y: -1.5, scale: 1.015 }}
                  whileTap={reducedMotion ? undefined : { scale: 0.985 }}
                  onClick={() => {
                    setDirection(1);
                    setOnWelcome(false);
                  }}
                  className="inline-flex items-center gap-2 rounded-[10px] px-7 py-3.5 text-[15px] font-semibold shadow-lg"
                  style={{
                    backgroundColor: accent,
                    color: btnText,
                  }}
                >
                  <span>{welcome.buttonText || "Start"}</span>
                  <ArrowRight className="h-4 w-4" />
                </motion.button>
                <span className="hidden sm:inline-flex items-center gap-1 text-[12px] opacity-65">
                  press <strong>Enter</strong> <CornerDownLeft className="h-3 w-3" />
                </span>
              </div>
            </motion.div>
          ) : submitted ? (
            <motion.div
              initial={reducedMotion ? false : { opacity: 0, scale: 0.96, y: 18, rotateX: -5 }}
              animate={{ opacity: 1, scale: 1, y: 0, rotateX: 0 }}
              transition={{ duration: 0.42, ease: QUESTION_EASE }}
              className="text-center space-y-5"
            >
              <motion.div
                initial={reducedMotion ? false : { scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.08, type: "spring", stiffness: 280, damping: 20 }}
                className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-2xl shadow-lg"
                style={{
                  backgroundColor: accent,
                  color: btnText,
                }}
              >
                <Check className="h-8 w-8" strokeWidth={2.5} />
              </motion.div>
              <h1 className="font-display-serif text-[40px] sm:text-[50px] leading-[1.1]">
                {ending?.title || "Thanks for completing this form!"}
              </h1>
              <p className="mx-auto max-w-md text-[16px] leading-relaxed opacity-80">
                {ending?.description ||
                  "Your response has been saved to the database."}
              </p>
              <div className="pt-4 flex flex-wrap items-center justify-center gap-4">
                <Link
                  href={`/results/${form.id}`}
                  className="rounded-[10px] px-5 py-2.5 text-[14px] font-semibold shadow-md transition-transform hover:-translate-y-0.5"
                  style={{
                    backgroundColor: accent,
                    color: btnText,
                  }}
                >
                  View results
                </Link>
                <Link
                  href="/"
                  className="rounded-[10px] border border-current/25 px-5 py-2.5 text-[14px] opacity-85 hover:opacity-100 hover:bg-current/10 transition-colors"
                >
                  Back to landing page
                </Link>
              </div>
            </motion.div>
          ) : (
            <AnimatePresence mode="wait" custom={direction}>
              <motion.div
                key={currentQ.id}
                custom={direction}
                variants={reducedMotion ? undefined : stageVariants}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: 0.34, ease: QUESTION_EASE }}
                style={{ transformStyle: "preserve-3d" }}
                className="will-change-transform"
              >
                {/* Question Number Indicator */}
                <div className="flex items-center gap-1.5 text-[13.5px] font-medium opacity-80 mb-3">
                  <span>{step + 1}</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                  {currentQ.required && (
                    <span className="text-[14px]" aria-label="Required">
                      *
                    </span>
                  )}
                </div>

                <h1 className="font-display-serif text-[30px] sm:text-[40px] leading-[1.15] tracking-tight">
                  {currentQ.title || "Untitled question"}
                </h1>
                {currentQ.description && (
                  <p className="mt-2.5 text-[16px] leading-relaxed opacity-75">
                    {currentQ.description}
                  </p>
                )}

                {/* Input Control for all question types & specialized variants */}
                <div className="mt-8">
                  {currentQ.variant === "signature" ? (
                    <SignaturePad
                      value={answers[currentQ.id] || ""}
                      accent={accent}
                      onChange={(val) => {
                        setAnswers({ ...answers, [currentQ.id]: val });
                        if (error) setError(null);
                      }}
                    />
                  ) : currentQ.variant === "file_upload" ? (
                    <label className="flex max-w-md cursor-pointer flex-col items-center justify-center gap-2 rounded-[12px] border-2 border-dashed border-current/30 bg-current/[0.04] px-6 py-8 text-center transition-colors hover:border-current/60 hover:bg-current/[0.08]">
                      <Upload className="h-6 w-6 opacity-75" />
                      <span className="text-[14.5px] font-medium">
                        {answers[currentQ.id]
                          ? `Selected: ${answers[currentQ.id]}`
                          : "Choose a file or drop it here"}
                      </span>
                      <span className="text-[12px] opacity-60">
                        Saves file name and size with your response
                      </span>
                      <input
                        type="file"
                        className="sr-only"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const sizeKb = Math.max(1, Math.round(file.size / 1024));
                          setAnswers({
                            ...answers,
                            [currentQ.id]: `${file.name} (${sizeKb} KB)`,
                          });
                          if (error) setError(null);
                        }}
                      />
                    </label>
                  ) : currentQ.variant === "scheduler" ? (
                    (() => {
                      const raw = answers[currentQ.id] || "";
                      const [savedDate = "", savedSlot = ""] = raw.split(" · ");
                      const slots = choiceOptions.length
                        ? choiceOptions
                        : ["9:00 AM", "11:30 AM", "2:00 PM", "4:30 PM"];
                      return (
                        <div className="max-w-md space-y-4">
                          <div className="flex items-center gap-2.5 rounded-[10px] border border-current/25 bg-current/[0.04] px-3.5 py-2.5">
                            <Calendar className="h-4 w-4 shrink-0 opacity-70" />
                            <input
                              type="date"
                              value={savedDate}
                              onChange={(e) => {
                                const d = e.target.value;
                                const next = savedSlot ? `${d} · ${savedSlot}` : d;
                                setAnswers({ ...answers, [currentQ.id]: next });
                                if (error) setError(null);
                              }}
                              className="w-full bg-transparent text-[15px] focus:outline-none"
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            {slots.map((slot) => {
                              const active = savedSlot === slot;
                              return (
                                <button
                                  key={slot}
                                  type="button"
                                  onClick={() => {
                                    const d =
                                      savedDate ||
                                      new Date().toISOString().slice(0, 10);
                                    setAnswers({
                                      ...answers,
                                      [currentQ.id]: `${d} · ${slot}`,
                                    });
                                    if (error) setError(null);
                                  }}
                                  className={`rounded-[9px] border px-3 py-2.5 text-[14px] font-medium transition-colors ${
                                    active
                                      ? "border-current bg-current/15"
                                      : "border-current/25 bg-current/[0.04] hover:border-current/55"
                                  }`}
                                >
                                  {slot}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })()
                  ) : currentQ.variant === "statement" ||
                    currentQ.variant === "redirect" ? (
                    <div className="max-w-md space-y-3">
                      {currentQ.variant === "redirect" &&
                        currentQ.description &&
                        currentQ.description.startsWith("http") && (
                          <a
                            href={currentQ.description}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-2 rounded-[9px] border border-current/30 bg-current/[0.06] px-4 py-2.5 text-[14px] font-medium hover:bg-current/12 transition-colors"
                          >
                            <span>Open destination link</span>
                            <ExternalLink className="h-4 w-4" />
                          </a>
                        )}
                      <p className="text-[13px] opacity-65">
                        Press Continue below to proceed.
                      </p>
                    </div>
                  ) : currentQ.variant === "dropdown" ? (
                    <select
                      value={answers[currentQ.id] || ""}
                      onChange={(e) => {
                        setAnswers({ ...answers, [currentQ.id]: e.target.value });
                        if (error) setError(null);
                      }}
                      className="w-full max-w-md rounded-[10px] border border-current/30 bg-current/[0.06] px-4 py-3 text-[16px] focus:border-current focus:outline-none"
                    >
                      <option value="">Select an option...</option>
                      {choiceOptions.map((opt) => (
                        <option key={opt} value={opt} className="text-[#191919]">
                          {opt}
                        </option>
                      ))}
                    </select>
                  ) : currentQ.variant === "ranking" ? (
                    (() => {
                      const ranked = (answers[currentQ.id] || "")
                        .split(",")
                        .map((s) => s.replace(/^\d+\.\s*/, "").trim())
                        .filter(Boolean);
                      const toggleRank = (opt: string) => {
                        const next = ranked.includes(opt)
                          ? ranked.filter((item) => item !== opt)
                          : [...ranked, opt];
                        const formatted = next
                          .map((item, i) => `${i + 1}. ${item}`)
                          .join(", ");
                        setAnswers({ ...answers, [currentQ.id]: formatted });
                        if (error) setError(null);
                      };
                      return (
                        <div className="max-w-md space-y-2">
                          <p className="text-[12px] opacity-70 mb-2">
                            Click items in priority order (click again to remove)
                          </p>
                          {choiceOptions.map((opt) => {
                            const rankIndex = ranked.indexOf(opt);
                            const isRanked = rankIndex !== -1;
                            return (
                              <button
                                key={opt}
                                type="button"
                                onClick={() => toggleRank(opt)}
                                className={`w-full flex items-center justify-between rounded-[10px] border px-4 py-3 text-left text-[15.5px] transition-colors ${
                                  isRanked
                                    ? "border-current bg-current/15 font-medium"
                                    : "border-current/25 bg-current/[0.04] hover:border-current/55"
                                }`}
                              >
                                <span className="flex items-center gap-3">
                                  <span
                                    className="inline-flex h-6 min-w-6 items-center justify-center rounded-[5px] border px-1.5 text-[11.5px] font-bold"
                                    style={
                                      isRanked
                                        ? {
                                            backgroundColor: accent,
                                            color: btnText,
                                            borderColor: accent,
                                          }
                                        : { borderColor: "currentColor", opacity: 0.65 }
                                    }
                                  >
                                    {isRanked ? `#${rankIndex + 1}` : "—"}
                                  </span>
                                  <span>{opt}</span>
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      );
                    })()
                  ) : currentQ.variant === "matrix" ? (
                    (() => {
                      const rows = choiceOptions.length
                        ? choiceOptions
                        : ["Quality", "Speed", "Support"];
                      const cols = ["Poor", "Good", "Great"];
                      const currentMap: Record<string, string> = {};
                      (answers[currentQ.id] || "")
                        .split(";")
                        .map((s) => s.trim())
                        .filter(Boolean)
                        .forEach((pair) => {
                          const [k, v] = pair.split(":").map((p) => p.trim());
                          if (k && v) currentMap[k] = v;
                        });
                      const setCell = (row: string, col: string) => {
                        const updated = { ...currentMap, [row]: col };
                        const summary = rows
                          .filter((r) => updated[r])
                          .map((r) => `${r}: ${updated[r]}`)
                          .join("; ");
                        setAnswers({ ...answers, [currentQ.id]: summary });
                        if (error) setError(null);
                      };
                      return (
                        <div className="max-w-lg overflow-x-auto rounded-[12px] border border-current/20 bg-current/[0.03] p-3">
                          <table className="w-full text-left text-[14px]">
                            <thead>
                              <tr className="border-b border-current/15 opacity-70">
                                <th className="py-2 pr-3 font-medium">Item</th>
                                {cols.map((col) => (
                                  <th
                                    key={col}
                                    className="py-2 px-2 text-center font-medium"
                                  >
                                    {col}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              {rows.map((row) => (
                                <tr
                                  key={row}
                                  className="border-b border-current/10 last:border-b-0"
                                >
                                  <td className="py-2.5 pr-3 font-medium">{row}</td>
                                  {cols.map((col) => {
                                    const checked = currentMap[row] === col;
                                    return (
                                      <td key={col} className="py-2.5 px-2 text-center">
                                        <button
                                          type="button"
                                          onClick={() => setCell(row, col)}
                                          aria-label={`${row}: ${col}`}
                                          className={`inline-flex h-5 w-5 items-center justify-center rounded-full border transition-colors ${
                                            checked
                                              ? "border-current bg-current"
                                              : "border-current/40 hover:border-current"
                                          }`}
                                        >
                                          {checked && (
                                            <span
                                              className="h-2 w-2 rounded-full"
                                              style={{ backgroundColor: btnText }}
                                            />
                                          )}
                                        </button>
                                      </td>
                                    );
                                  })}
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      );
                    })()
                  ) : currentQ.variant === "nps" ? (
                    <div className="max-w-xl">
                      <div className="grid grid-cols-11 gap-1.5">
                        {Array.from({ length: 11 }, (_, num) => {
                          const selected = answers[currentQ.id] === String(num);
                          return (
                            <button
                              key={num}
                              type="button"
                              onClick={() =>
                                selectSingleAndMaybeAdvance(String(num))
                              }
                              style={
                                selected
                                  ? {
                                      backgroundColor: accent,
                                      color: btnText,
                                      borderColor: accent,
                                    }
                                  : undefined
                              }
                              className={`h-11 rounded-[8px] border text-[14px] font-semibold transition-colors ${
                                selected
                                  ? "shadow-sm"
                                  : "border-current/25 bg-current/[0.04] hover:border-current/60"
                              }`}
                            >
                              {num}
                            </button>
                          );
                        })}
                      </div>
                      <div className="mt-2 flex items-center justify-between text-[11.5px] opacity-65">
                        <span>Not at all likely</span>
                        <span>Extremely likely</span>
                      </div>
                    </div>
                  ) : currentQ.variant === "opinion_scale" ? (
                    <div className="max-w-lg">
                      <div className="grid grid-cols-7 gap-2">
                        {[1, 2, 3, 4, 5, 6, 7].map((num) => {
                          const selected = answers[currentQ.id] === String(num);
                          return (
                            <button
                              key={num}
                              type="button"
                              onClick={() =>
                                selectSingleAndMaybeAdvance(String(num))
                              }
                              style={
                                selected
                                  ? {
                                      backgroundColor: accent,
                                      color: btnText,
                                      borderColor: accent,
                                    }
                                  : undefined
                              }
                              className={`h-11 rounded-[8px] border text-[15px] font-semibold transition-colors ${
                                selected
                                  ? "shadow-sm"
                                  : "border-current/25 bg-current/[0.04] hover:border-current/60"
                              }`}
                            >
                              {num}
                            </button>
                          );
                        })}
                      </div>
                      <div className="mt-2 flex items-center justify-between text-[11.5px] opacity-65">
                        <span>Strongly disagree</span>
                        <span>Strongly agree</span>
                      </div>
                    </div>
                  ) : (
                    <>
                      {(currentQ.variant === "clarify_ai" ||
                        currentQ.variant === "faq_ai" ||
                        currentQ.variant === "video_audio") && (
                        <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-current/20 bg-current/[0.05] px-3 py-1 text-[11.5px] opacity-80">
                          <Sparkles className="h-3.5 w-3.5" />
                          <span>
                            {currentQ.variant === "video_audio"
                              ? "Video/Audio prompt (text response demo)"
                              : "AI-assisted prompt (demo)"}
                          </span>
                        </div>
                      )}
                      {currentQ.variant === "payment" && (
                        <div className="mb-3 inline-flex items-center gap-1.5 rounded-full border border-current/20 bg-current/[0.05] px-3 py-1 text-[11.5px] opacity-80">
                          <CreditCard className="h-3.5 w-3.5" />
                          <span>Demo checkout selection (no real charge)</span>
                        </div>
                      )}
                      {(currentQ.type === "short_text" ||
                        currentQ.type === "email" ||
                        currentQ.type === "number" ||
                        currentQ.type === "date") && (
                        <input
                          type={
                            currentQ.type === "email"
                              ? "email"
                              : currentQ.type === "number"
                              ? "number"
                              : currentQ.type === "date"
                              ? "date"
                              : "text"
                          }
                          value={answers[currentQ.id] || ""}
                          onChange={(e) => {
                            setAnswers({ ...answers, [currentQ.id]: e.target.value });
                            if (error) setError(null);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleNext();
                            }
                          }}
                          placeholder={
                            currentQ.type === "email"
                              ? "name@example.com"
                              : currentQ.type === "number"
                              ? "Enter a number..."
                              : "Type your answer here..."
                          }
                          autoFocus
                          className="w-full border-b-2 border-current/30 bg-transparent py-3 text-[22px] sm:text-[26px] placeholder:opacity-35 focus:border-current focus:outline-none transition-colors"
                        />
                      )}

                      {currentQ.type === "long_text" && (
                        <div>
                          <textarea
                            rows={3}
                            value={answers[currentQ.id] || ""}
                            onChange={(e) => {
                              setAnswers({ ...answers, [currentQ.id]: e.target.value });
                              if (error) setError(null);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" && !e.shiftKey) {
                                e.preventDefault();
                                handleNext();
                              }
                            }}
                            placeholder="Type your detailed answer here..."
                            autoFocus
                            className="w-full rounded-[12px] border border-current/25 bg-current/[0.04] p-4 text-[18px] leading-relaxed placeholder:opacity-35 focus:border-current focus:outline-none transition-colors"
                          />
                          <p className="mt-1.5 text-[11.5px] opacity-55">
                            Shift + Enter to make a line break
                          </p>
                        </div>
                      )}

                      {(currentQ.type === "multiple_choice" ||
                        currentQ.type === "yes_no") && (
                        <div className="space-y-2.5 max-w-md">
                          {currentQ.multipleSelection && (
                            <p className="text-[12px] opacity-70 mb-2">
                              Choose as many as you like
                            </p>
                          )}
                          {choiceOptions.map((opt, idx) => {
                            const selected = currentQ.multipleSelection
                              ? (answers[currentQ.id] || "")
                                  .split(",")
                                  .map((s) => s.trim())
                                  .includes(opt)
                              : answers[currentQ.id] === opt;
                            const letter = String.fromCharCode(65 + idx);
                            return (
                              <motion.button
                                key={opt}
                                type="button"
                                whileHover={reducedMotion ? undefined : { y: -1.5, scale: 1.006 }}
                                whileTap={reducedMotion ? undefined : { scale: 0.99 }}
                                transition={{ duration: 0.14 }}
                                onClick={() => {
                                  if (currentQ.multipleSelection) {
                                    toggleMultiChoice(opt);
                                  } else {
                                    selectSingleAndMaybeAdvance(opt);
                                  }
                                }}
                                className={`w-full flex items-center justify-between rounded-[10px] border px-4 py-3 text-left text-[16px] backdrop-blur-sm transition-colors ${
                                  selected
                                    ? "border-current bg-current/15 font-medium shadow-md"
                                    : "border-current/25 bg-current/[0.04] hover:border-current/55 hover:bg-current/[0.09]"
                                }`}
                              >
                                <span className="flex items-center gap-3">
                                  <span
                                    className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[5px] border text-[11.5px] font-bold transition-colors"
                                    style={
                                      selected
                                        ? {
                                            backgroundColor: accent,
                                            color: btnText,
                                            borderColor: accent,
                                          }
                                        : { borderColor: "currentColor", opacity: 0.75 }
                                    }
                                  >
                                    {letter}
                                  </span>
                                  <span>{opt}</span>
                                </span>
                                {selected && <Check className="h-4 w-4 shrink-0" />}
                              </motion.button>
                            );
                          })}
                        </div>
                      )}

                      {currentQ.type === "rating" && (
                        <div className="flex items-center gap-3">
                          {[1, 2, 3, 4, 5].map((num) => {
                            const selectedVal = Number(answers[currentQ.id] || 0);
                            const active =
                              hoveredStar !== null
                                ? num <= hoveredStar
                                : num <= selectedVal;
                            return (
                              <motion.button
                                key={num}
                                type="button"
                                whileHover={reducedMotion ? undefined : { y: -3, scale: 1.08 }}
                                whileTap={reducedMotion ? undefined : { scale: 0.94 }}
                                onMouseEnter={() => setHoveredStar(num)}
                                onMouseLeave={() => setHoveredStar(null)}
                                onClick={() => selectSingleAndMaybeAdvance(String(num))}
                                aria-label={`Rate ${num} out of 5`}
                                className="flex flex-col items-center gap-1.5 rounded-xl border border-current/20 bg-current/[0.04] px-3.5 py-3 transition-colors hover:border-current/50"
                              >
                                <Star
                                  className="h-7 w-7 transition-colors"
                                  style={
                                    active
                                      ? { fill: accent, color: accent }
                                      : { color: "currentColor", opacity: 0.45 }
                                  }
                                />
                                <span className="text-[11.5px] font-medium opacity-75">
                                  {num}
                                </span>
                              </motion.button>
                            );
                          })}
                        </div>
                      )}
                    </>
                  )}
                </div>

                {/* Animated Validation Message */}
                <AnimatePresence>
                  {error && (
                    <motion.div
                      initial={reducedMotion ? false : { opacity: 0, x: -6 }}
                      animate={{ opacity: 1, x: [0, -5, 5, -3, 3, 0] }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.3 }}
                      role="alert"
                      className="mt-4 inline-flex items-center gap-2 rounded-lg bg-rose-500/20 border border-rose-400/40 px-3 py-1.5 text-[13px] font-medium text-rose-200"
                    >
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      <span>{error}</span>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="mt-8 flex items-center gap-3.5">
                  <motion.button
                    type="button"
                    whileHover={reducedMotion ? undefined : { y: -1, scale: 1.015 }}
                    whileTap={reducedMotion ? undefined : { scale: 0.985 }}
                    onClick={handleNext}
                    disabled={submitting}
                    className="inline-flex items-center gap-2 rounded-[10px] px-6 py-3 text-[15px] font-semibold shadow-lg disabled:opacity-60"
                    style={{
                      backgroundColor: accent,
                      color: btnText,
                    }}
                  >
                    <span>
                      {step === questions.length - 1
                        ? submitting
                          ? "Submitting..."
                          : "Submit"
                        : "OK"}
                    </span>
                    {step === questions.length - 1 ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <ArrowRight className="h-4 w-4" />
                    )}
                  </motion.button>
                  <span className="hidden sm:inline-flex items-center gap-1 text-[12px] opacity-65">
                    press <strong>Enter</strong> <CornerDownLeft className="h-3 w-3" />
                  </span>
                </div>
              </motion.div>
            </AnimatePresence>
          )}
        </div>
      </main>

      {/* Bottom Step Controls + Powered by Formfield */}
      {!submitted && !onWelcome && (
        <footer className="relative z-20 flex items-center justify-between px-6 sm:px-10 py-5">
          <span className="text-[11.5px] opacity-60">
            Powered by <strong>Formfield</strong>
          </span>
          <div className="inline-flex overflow-hidden rounded-[9px] border border-current/25 bg-current/[0.04] backdrop-blur-sm">
            <button
              type="button"
              disabled={step === 0}
              onClick={handlePrev}
              aria-label="Previous question"
              className="p-2 hover:bg-current/15 disabled:opacity-30 transition-colors"
            >
              <ChevronUp className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={step >= questions.length - 1}
              onClick={handleNext}
              aria-label="Next question"
              className="p-2 border-l border-current/25 hover:bg-current/15 disabled:opacity-30 transition-colors"
            >
              <ChevronDown className="h-4 w-4" />
            </button>
          </div>
        </footer>
      )}
    </div>
  );
}

export default function PublicFormPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#2A222B] text-white">
          Loading form...
        </div>
      }
    >
      <PublicFormContent />
    </Suspense>
  );
}
