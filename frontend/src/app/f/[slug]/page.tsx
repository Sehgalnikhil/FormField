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
  FileText,
  X,
  CheckCircle2,
  Download,
  Copy,
  Clock,
} from "lucide-react";
import { api, FormRecord, QuestionItem } from "@/lib/api";
import { ContactSalesFlow } from "@/components/respondent/ContactSalesFlow";
import { getFormStrings } from "@/lib/formI18n";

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

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "http://127.0.0.1:8008";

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
  const [submittedScore, setSubmittedScore] = useState<string | null>(null);
  const [showReceipt, setShowReceipt] = useState(false);
  const [savedDraft, setSavedDraft] = useState<{
    sessionId: string;
    step: number;
    answers: Record<string, string>;
  } | null>(null);
  const [uploading, setUploading] = useState(false);
  const [dragOverFile, setDragOverFile] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);
  const [hoveredStar, setHoveredStar] = useState<number | null>(null);

  const showToast = useCallback((msg: string, type: "success" | "error" = "success") => {
    setToast({ msg, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(t);
  }, [toast]);
  const autoAdvanceTimer = useRef<number | null>(null);
  const partialSaveTimer = useRef<number | null>(null);
  const sessionIdRef = useRef<string>("");
  const startedAtRef = useRef<number>(0);
  const answersRef = useRef<Record<string, string>>({});
  const submittedRef = useRef<boolean>(false);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  useEffect(() => {
    submittedRef.current = submitted;
  }, [submitted]);

  useEffect(() => {
    if (!sessionIdRef.current) {
      sessionIdRef.current = `sess-${Math.random().toString(36).slice(2, 10)}`;
    }
    startedAtRef.current = Date.now();
    api
      .getPublicForm(slug)
      .then((data) => {
        setForm(data);
        if (data.theme?.welcomeScreen?.enabled) {
          setOnWelcome(true);
        }
        try {
          const rawDraft = localStorage.getItem(`formfield_draft_${slug}`);
          if (rawDraft) {
            const parsed = JSON.parse(rawDraft) as {
              sessionId?: string;
              step?: number;
              answers?: Record<string, string>;
            };
            const hasAns =
              parsed.answers &&
              Object.values(parsed.answers).some((v) => String(v || "").trim().length > 0);
            if (hasAns && parsed.answers) {
              setSavedDraft({
                sessionId: parsed.sessionId || sessionIdRef.current,
                step: Math.min(
                  Math.max(0, parsed.step || 0),
                  Math.max(0, (data.questions?.length || 1) - 1)
                ),
                answers: parsed.answers,
              });
            }
          }
        } catch {
          // ignore storage errors
        }
        setLoading(false);
        void api.recordFormEvent(slug, {
          sessionId: sessionIdRef.current,
          eventType: "view",
        });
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

  useEffect(() => {
    if (!form || onWelcome || submitted || !currentQ) return;
    void api.recordFormEvent(slug, {
      sessionId: sessionIdRef.current,
      eventType: "step",
      questionId: currentQ.id,
    });
  }, [form, slug, onWelcome, submitted, currentQ]);

  useEffect(() => {
    if (!form || submitted) return;
    const hasAnswer = Object.values(answers).some((v) => String(v || "").trim().length > 0);
    if (!hasAnswer) return;

    try {
      localStorage.setItem(
        `formfield_draft_${slug}`,
        JSON.stringify({ sessionId: sessionIdRef.current, step, answers })
      );
    } catch {
      // ignore storage errors
    }

    if (partialSaveTimer.current) window.clearTimeout(partialSaveTimer.current);
    partialSaveTimer.current = window.setTimeout(() => {
      if (!submittedRef.current) {
        void api.savePartialResponse(form.slug, sessionIdRef.current, answers);
      }
    }, 650);

    return () => {
      if (partialSaveTimer.current) window.clearTimeout(partialSaveTimer.current);
    };
  }, [form, slug, step, answers, submitted]);

  useEffect(() => {
    if (!form) return;
    const flushPartialOnExit = () => {
      if (submittedRef.current) return;
      const latest = answersRef.current;
      const hasAnswer = Object.values(latest).some((v) => String(v || "").trim().length > 0);
      if (!hasAnswer) return;
      fetch(`${API_BASE}/api/public/forms/${form.slug}/partial`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: sessionIdRef.current, answers: latest }),
        keepalive: true,
      }).catch(() => undefined);
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") flushPartialOnExit();
    };
    window.addEventListener("pagehide", flushPartialOnExit);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("pagehide", flushPartialOnExit);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [form]);

  const recallText = useCallback(
    (text: string) => {
      if (!text || !text.includes("@")) return text;
      const flatFields = questions.flatMap((q) =>
        q.children && q.children.length > 0 ? q.children : [q]
      );
      let out = text;
      // Sort longest title first so "@First name" matches before "@First"
      const sorted = [...flatFields].sort(
        (a, b) => (b.title || "").length - (a.title || "").length
      );
      for (const f of sorted) {
        const title = (f.title || "").trim();
        const val = (answers[f.id] || "").trim();
        if (title && val) {
          const escaped = title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
          out = out.replace(new RegExp(`@${escaped}`, "gi"), val);
        }
      }
      return out;
    },
    [questions, answers]
  );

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

  const layoutMode = form?.theme.layoutMode || "universal";

  const validateItemValue = useCallback(
    (item: QuestionItem, rawVal: string): string | null => {
      const trimmed = rawVal.trim();
      if (item.required && !trimmed) {
        return item.title
          ? `Please fill in "${item.title}" to continue.`
          : "Please fill this in to continue.";
      }
      if (!trimmed) return null;
      if (item.maxLengthEnabled && item.maxLength && trimmed.length > item.maxLength) {
        return `"${item.title || "Answer"}" must be ${item.maxLength} characters or fewer.`;
      }
      if (item.type === "email" && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(trimmed)) {
        return "Please enter a valid email address.";
      }
      if (item.variant === "phone") {
        const digits = trimmed.replace(/\D/g, "");
        if (digits.length < 7 || digits.length > 15) {
          return "Please enter a valid phone number.";
        }
      }
      if (
        item.variant === "website" &&
        !/^https?:\/\/[^\s]+\.[^\s]+/i.test(trimmed)
      ) {
        return "Please enter a valid URL starting with http:// or https://.";
      }
      if (item.type === "number" || item.type === "rating") {
        const numVal = Number(trimmed);
        if (!Number.isFinite(numVal)) {
          return "Please enter a valid number.";
        }
        if (item.type === "rating") {
          const min = item.scaleMin ?? (item.variant === "nps" ? 0 : 1);
          const max = item.scaleMax ?? (item.variant === "nps" ? 10 : 5);
          if (numVal < min || numVal > max) {
            return `Please choose a value between ${min} and ${max}.`;
          }
        }
      }
      return null;
    },
    []
  );

  const handleClassicSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!form || submitting) return;
      for (const q of questions) {
        if (q.children && q.children.length > 0) {
          for (const child of q.children) {
            const msg = validateItemValue(child, answers[child.id] || "");
            if (msg) {
              setError(msg);
              return;
            }
          }
        } else {
          const msg = validateItemValue(q, answers[q.id] || "");
          if (msg) {
            setError(msg);
            return;
          }
        }
      }
      setError(null);
      setSubmitting(true);
      try {
        const res = await api.submitResponse(
          form.slug,
          answers,
          sessionIdRef.current
        );
        setSubmittedScore(res.score ?? null);
        setSubmitted(true);
        void api.recordFormEvent(form.slug, {
          sessionId: sessionIdRef.current,
          eventType: "complete",
          durationMs: Math.max(0, Date.now() - startedAtRef.current),
        });
      } catch (err) {
        setError(err instanceof Error ? err.message : "Submission failed");
      } finally {
        setSubmitting(false);
      }
    },
    [form, submitting, questions, answers, validateItemValue]
  );

  const advanceWithAnswers = useCallback(
    async (nextAnswers: Record<string, string>) => {
      if (!form || !currentQ || submitting) return;

      if (currentQ.children && currentQ.children.length > 0) {
        for (const child of currentQ.children) {
          const msg = validateItemValue(child, nextAnswers[child.id] || "");
          if (msg) {
            setError(msg);
            return;
          }
        }
      } else {
        const msg = validateItemValue(currentQ, nextAnswers[currentQ.id] || "");
        if (msg) {
          setError(msg);
          return;
        }
      }

      const val = (nextAnswers[currentQ.id] || "").trim();
      setError(null);

      // Evaluate conditional logic rules or default alwaysGoTo
      const matchedRule = (currentQ.logicRules || []).find(
        (r) => r.answer === val
      );
      const jumpTarget =
        matchedRule?.jumpToQuestionId || currentQ.alwaysGoTo || "";

      const finishSubmission = async () => {
        setSubmitting(true);
        try {
          const res = await api.submitResponse(
            form.slug,
            nextAnswers,
            sessionIdRef.current
          );
          setSubmittedScore(res.score ?? null);
          setSubmitted(true);
          try {
            localStorage.removeItem(`formfield_draft_${slug}`);
          } catch {
            // ignore storage errors
          }
          showToast("Response submitted!", "success");
          void api.recordFormEvent(form.slug, {
            sessionId: sessionIdRef.current,
            eventType: "complete",
            durationMs: Math.max(0, Date.now() - startedAtRef.current),
          });
        } catch (err) {
          setError(err instanceof Error ? err.message : "Submission failed");
        } finally {
          setSubmitting(false);
        }
      };

      const hasAnyAnswer = Object.values(nextAnswers).some(
        (v) => String(v || "").trim().length > 0
      );
      if (currentQ.variant === "statement" || hasAnyAnswer) {
        if (currentQ.variant === "statement") {
          void api.recordFormEvent(form.slug, {
            sessionId: sessionIdRef.current,
            eventType: "partial",
            questionId: currentQ.id,
          });
        }
        void api.savePartialResponse(
          form.slug,
          sessionIdRef.current,
          nextAnswers
        );
      }

      if (jumpTarget) {
        if (jumpTarget === "__END__") {
          await finishSubmission();
          return;
        }
        const targetIdx = questions.findIndex((q) => q.id === jumpTarget);
        if (targetIdx > step) {
          setDirection(1);
          setHistory((prev) => [...prev, step]);
          setStep(targetIdx);
          return;
        }
      }

      const isQuestionHidden = (q: typeof currentQ) => {
        const rules = q.hideRules || [];
        if (rules.length === 0) return false;
        return rules.some((rule) => {
          const ans = (nextAnswers[rule.sourceQuestionId] || "").trim().toLowerCase();
          const expected = rule.value.trim().toLowerCase();
          if (rule.operator === "is_not") return ans !== expected;
          if (rule.operator === "contains") return Boolean(expected && ans.includes(expected));
          if (rule.operator === "not_contains") return Boolean(expected && !ans.includes(expected));
          return ans === expected;
        });
      };

      let nextStep = step + 1;
      while (nextStep < questions.length && isQuestionHidden(questions[nextStep])) {
        nextStep += 1;
      }

      if (nextStep < questions.length) {
        setDirection(1);
        setHistory((prev) => [...prev, step]);
        setStep(nextStep);
      } else {
        await finishSubmission();
      }
    },
    [form, slug, currentQ, submitting, questions, step, validateItemValue, showToast]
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

  // Global keyboard shortcuts (ArrowUp/ArrowDown, W/S, Enter, A-Z choices, 0-9 rating)
  useEffect(() => {
    if (!form || loading || submitted || layoutMode === "classic") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey) {
        if (e.key === "Enter" && !onWelcome && currentQ) {
          e.preventDefault();
          handleNext();
        }
        return;
      }
      if (e.altKey) return;

      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      const inputType =
        target instanceof HTMLInputElement ? target.type : "";
      const isTyping =
        tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
      const allowVerticalArrows =
        tag !== "TEXTAREA" && tag !== "SELECT" && inputType !== "number";

      if (e.key === "Escape") {
        setError(null);
        return;
      }

      if (onWelcome) {
        if (
          e.key === "Enter" ||
          e.key === "ArrowDown" ||
          e.key === "ArrowRight" ||
          e.key === " "
        ) {
          e.preventDefault();
          setDirection(1);
          setOnWelcome(false);
        }
        return;
      }

      if (!currentQ) return;

      if (e.key === "ArrowDown" && allowVerticalArrows) {
        e.preventDefault();
        handleNext();
        return;
      }

      if (e.key === "ArrowUp" && allowVerticalArrows) {
        e.preventDefault();
        handlePrev();
        return;
      }

      if (!isTyping && e.key === "ArrowRight") {
        e.preventDefault();
        handleNext();
        return;
      }

      if (!isTyping && e.key === "ArrowLeft") {
        e.preventDefault();
        handlePrev();
        return;
      }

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
            return;
          }
        }
        if (currentQ.type === "yes_no") {
          if (upper === "Y" && choiceOptions[0]) {
            e.preventDefault();
            selectSingleAndMaybeAdvance(choiceOptions[0]);
            return;
          }
          if (upper === "N" && choiceOptions[1]) {
            e.preventDefault();
            selectSingleAndMaybeAdvance(choiceOptions[1]);
            return;
          }
        }
        if (upper === "W") {
          e.preventDefault();
          handlePrev();
          return;
        }
        if (upper === "S") {
          e.preventDefault();
          handleNext();
          return;
        }
      }

      if (!isTyping && (e.key === "w" || e.key === "W")) {
        e.preventDefault();
        handlePrev();
        return;
      }

      if (!isTyping && (e.key === "s" || e.key === "S")) {
        e.preventDefault();
        handleNext();
        return;
      }

      if (!isTyping && currentQ.type === "rating") {
        if (/^[0-9]$/.test(e.key)) {
          const num = Number(e.key);
          const min = currentQ.scaleMin ?? (currentQ.variant === "nps" ? 0 : 1);
          const max = currentQ.scaleMax ?? (currentQ.variant === "nps" ? 10 : 5);
          if (num >= min && num <= max) {
            e.preventDefault();
            selectSingleAndMaybeAdvance(e.key);
          }
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    form,
    loading,
    submitted,
    layoutMode,
    onWelcome,
    currentQ,
    choiceOptions,
    handleNext,
    handlePrev,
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

  if (form.slug === "contact-sales") {
    return <ContactSalesFlow form={form} />;
  }

  const progress = questions.length
    ? (step + (submitted ? 1 : 0)) / questions.length
    : 1;

  const welcome = form.theme?.welcomeScreen;
  const ending = form.theme?.endingScreen;
  const accent = form.theme.accentColor || "#FFFFFF";
  const btnText = form.theme.buttonTextColor || "#191919";
  const bgHex = (form.theme.background || "#1F1A24").toUpperCase();
  const hasAmbientGlow =
    !form.theme.backgroundImage &&
    (bgHex === "#1F1A24" || bgHex === "#261F28" || bgHex === "#2A222B");
  const t = getFormStrings(form.theme.language);

  return (
    <div
      className="relative min-h-screen flex flex-col justify-between overflow-hidden transition-colors duration-500"
      style={{
        backgroundColor: form.theme.background || "#1F1A24",
        color: form.theme.textColor || "#FAF9FB",
        fontFamily:
          !form.theme.fontFamily ||
          form.theme.fontFamily === "Plus Jakarta Sans" ||
          form.theme.fontFamily === "Inter"
            ? "var(--font-inter), system-ui, -apple-system, sans-serif"
            : form.theme.fontFamily,
        backgroundImage: form.theme.backgroundImage
          ? `url(${form.theme.backgroundImage})`
          : hasAmbientGlow
            ? "radial-gradient(circle at 10% 8%, rgba(124, 58, 237, 0.38) 0%, rgba(31, 26, 36, 0) 44%)"
            : undefined,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      {/* Background Scrim Overlay when backgroundImage is set */}
      {form.theme.backgroundImage && form.theme.bgOverlay === "dark" && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 bg-black/45"
        />
      )}
      {form.theme.backgroundImage && form.theme.bgOverlay === "light" && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 bg-white/50"
        />
      )}

      {/* Subtle 3D Ambient Lighting Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 opacity-20"
        style={{
          background: `radial-gradient(ellipse 65% 50% at 80% 15%, ${accent} 0%, transparent 70%), radial-gradient(ellipse 50% 40% at 15% 85%, ${accent} 0%, transparent 72%)`,
        }}
      />

      {/* Top 240Hz GPU-Composited Progress Bar */}
      {form.theme.showProgressBar !== false && (
        <div className="relative z-20 w-full h-[4px] bg-current/10 overflow-hidden">
          <div
            className="h-full w-full origin-left will-change-transform transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
            style={{
              transform: `scaleX(${submitted ? 1 : onWelcome ? 0 : progress})`,
              backgroundColor: accent,
            }}
          />
        </div>
      )}

      {/* Minimal Header */}
      <header className="relative z-20 flex items-center justify-between px-6 sm:px-10 py-5">
        <div className="flex items-center gap-3 min-w-0">
          <span className="truncate text-[16px] font-semibold tracking-[-0.015em] opacity-90">
            {form.title}
          </span>
          {!onWelcome && !submitted && questions.length > 0 && (
            <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-current/20 bg-current/[0.05] px-2.5 py-0.5 text-[11px] opacity-75">
              <Clock className="h-3 w-3" />
              ~{Math.max(1, Math.ceil((questions.length - step) * 0.35))} min left
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {!onWelcome && !submitted && currentQ && answers[currentQ.id] && (
            <button
              type="button"
              onClick={() => {
                const next = { ...answers };
                delete next[currentQ.id];
                setAnswers(next);
                showToast("Cleared current answer", "success");
              }}
              className="rounded-full border border-current/20 px-3 py-1 text-[11.5px] opacity-75 hover:opacity-100 hover:bg-current/10 transition-all"
            >
              Clear
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              if (typeof window !== "undefined") {
                void navigator.clipboard?.writeText(window.location.href);
                showToast("Form link copied!", "success");
              }
            }}
            className="hidden sm:inline-flex items-center gap-1 rounded-full border border-current/20 px-3 py-1 text-[11.5px] opacity-75 hover:opacity-100 hover:bg-current/10 transition-all"
          >
            <Copy className="h-3 w-3" />
            Share
          </button>
          <Link
            href="/workspace"
            className="rounded-full border border-current/20 px-3 py-1 text-[11.5px] opacity-75 hover:opacity-100 hover:bg-current/10 transition-all"
          >
            Workspace
          </Link>
        </div>
      </header>

      {/* Resume Saved Draft Banner */}
      {savedDraft && !submitted && (
        <div className="relative z-20 mx-auto w-full max-w-[680px] px-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-current/25 bg-current/[0.08] px-4 py-2.5 text-[12.5px] backdrop-blur-sm">
            <span>
              Saved progress found (
              {
                Object.values(savedDraft.answers).filter(
                  (v) => String(v || "").trim().length > 0
                ).length
              }{" "}
              answered). Resume where you left off?
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  sessionIdRef.current = savedDraft.sessionId;
                  setAnswers(savedDraft.answers);
                  setStep(savedDraft.step);
                  setOnWelcome(false);
                  setSavedDraft(null);
                  showToast("Resumed your saved progress", "success");
                }}
                style={{ backgroundColor: accent, color: btnText }}
                className="rounded-lg px-3 py-1 text-[12px] font-semibold"
              >
                Resume
              </button>
              <button
                type="button"
                onClick={() => {
                  setSavedDraft(null);
                  try {
                    localStorage.removeItem(`formfield_draft_${slug}`);
                  } catch {
                    // ignore
                  }
                }}
                className="rounded-lg border border-current/25 px-2.5 py-1 text-[12px] opacity-80 hover:opacity-100"
              >
                Start fresh
              </button>
            </div>
          </div>
        </div>
      )}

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
              {welcome.imageUrl && (
                <div className="flex justify-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={welcome.imageUrl}
                    alt={welcome.title || "Welcome"}
                    className="max-h-48 rounded-xl object-cover border border-current/15 shadow-md"
                  />
                </div>
              )}
              <h1 className="text-[36px] sm:text-[46px] font-semibold leading-[1.12] tracking-[-0.025em]">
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
                  <span>{welcome.buttonText || t.start}</span>
                  <ArrowRight className="h-4 w-4" />
                </motion.button>
                <span className="hidden sm:inline-flex items-center gap-1 text-[12px] opacity-65">
                  press <strong>Enter</strong> <CornerDownLeft className="h-3 w-3" />
                </span>
              </div>
              {(welcome.showTimeToComplete !== false || welcome.showSubmissions) && (
                <div className="flex items-center justify-center gap-4 text-[12px] opacity-65">
                  {welcome.showTimeToComplete !== false && (
                    <span>
                      Takes {Math.max(1, Math.ceil(questions.length * 0.5))} min
                    </span>
                  )}
                  {welcome.showSubmissions && (
                    <span>{form.responseCount} submissions</span>
                  )}
                </div>
              )}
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
              <h1 className="text-[36px] sm:text-[44px] font-semibold leading-[1.12] tracking-[-0.025em]">
                {recallText(ending?.title || "Thanks for completing this form!")}
              </h1>
              <p className="mx-auto max-w-md text-[16px] leading-relaxed opacity-80">
                {recallText(
                  ending?.description ||
                    "Your response has been saved to the database."
                )}
              </p>
              {submittedScore !== null && (
                <div className="inline-flex items-center gap-2 rounded-full border border-current/25 bg-current/[0.06] px-4 py-1.5 text-[14px] font-semibold">
                  <span>Your score:</span>
                  <span>{submittedScore}</span>
                </div>
              )}
              <div className="pt-4 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowReceipt((v) => !v)}
                  className="rounded-[10px] border border-current/25 bg-current/[0.06] px-4 py-2.5 text-[13.5px] font-medium hover:bg-current/15 transition-colors"
                >
                  {showReceipt ? "Hide my responses" : "View my responses"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const flatQs = questions.flatMap((q) =>
                      q.children && q.children.length > 0 ? q.children : [q]
                    );
                    const lines = [
                      `${form.title} — Submission Receipt`,
                      `Submitted: ${new Date().toLocaleString()}`,
                      ...(submittedScore !== null ? [`Score: ${submittedScore}`] : []),
                      "",
                      ...flatQs.map(
                        (q, i) =>
                          `Q${i + 1}. ${q.title || "Untitled"}\nAnswer: ${
                            answers[q.id] ? answers[q.id].split("|")[0] : "Not answered"
                          }\n`
                      ),
                    ];
                    const blob = new Blob([lines.join("\n")], {
                      type: "text/plain;charset=utf-8",
                    });
                    const url = URL.createObjectURL(blob);
                    const a = document.createElement("a");
                    a.href = url;
                    a.download = `${form.slug || form.id}-receipt.txt`;
                    a.click();
                    URL.revokeObjectURL(url);
                    showToast("Downloaded submission receipt", "success");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-[10px] border border-current/25 bg-current/[0.06] px-4 py-2.5 text-[13.5px] font-medium hover:bg-current/15 transition-colors"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download receipt
                </button>
                <Link
                  href={`/results/${form.id}`}
                  className="rounded-[10px] px-5 py-2.5 text-[13.5px] font-semibold shadow-md transition-transform hover:-translate-y-0.5"
                  style={{
                    backgroundColor: accent,
                    color: btnText,
                  }}
                >
                  View results
                </Link>
                <Link
                  href="/"
                  className="rounded-[10px] border border-current/25 px-4 py-2.5 text-[13.5px] opacity-85 hover:opacity-100 hover:bg-current/10 transition-colors"
                >
                  Back to landing page
                </Link>
              </div>

              {showReceipt && (
                <div className="mt-4 max-h-72 overflow-y-auto rounded-2xl border border-current/20 bg-current/[0.05] p-4 text-left space-y-2.5">
                  {questions
                    .flatMap((q) => (q.children && q.children.length > 0 ? q.children : [q]))
                    .map((q, idx) => (
                      <div key={q.id} className="border-b border-current/10 pb-2 last:border-b-0 last:pb-0">
                        <p className="text-[11.5px] opacity-65">
                          Q{idx + 1}. {q.title || "Untitled question"}
                        </p>
                        <p className="mt-0.5 text-[13.5px] font-medium">
                          {answers[q.id] ? answers[q.id].split("|")[0] : "Not answered"}
                        </p>
                      </div>
                    ))}
                </div>
              )}
            </motion.div>
          ) : layoutMode === "classic" ? (
            <form onSubmit={handleClassicSubmit} className="space-y-6 py-4">
              <div className="border-b border-current/15 pb-5">
                <h1 className="text-[30px] sm:text-[36px] font-semibold leading-[1.15] tracking-[-0.02em]">
                  {form.title}
                </h1>
                {form.description && (
                  <p className="mt-2 text-[15px] opacity-75">{form.description}</p>
                )}
              </div>
              {questions.map((qItem, idx) => (
                <div
                  key={qItem.id}
                  className="rounded-[16px] border border-current/15 bg-current/[0.04] p-5 sm:p-6 space-y-3"
                >
                  <div className="flex items-start gap-2.5">
                    <span
                      style={{ backgroundColor: accent, color: btnText }}
                      className="mt-0.5 inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-[5px] px-1.5 text-[12px] font-semibold shrink-0"
                    >
                      {idx + 1}
                    </span>
                    <div className="flex-1">
                      <h2 className="text-[17px] font-medium leading-snug">
                        {recallText(qItem.title || "Untitled question")}
                        {qItem.required && <span className="ml-1">*</span>}
                      </h2>
                      {qItem.description && (
                        <p className="mt-1 text-[13.5px] opacity-75">
                          {recallText(qItem.description)}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="pt-1">
                    {qItem.children && qItem.children.length > 0 ? (
                      <div className="space-y-4">
                        {qItem.children.map((child) => (
                          <div key={child.id}>
                            <label className="block text-[13px] font-medium opacity-80 mb-1">
                              {child.title}
                              {child.required && <span className="ml-1">*</span>}
                            </label>
                            <input
                              type={child.type === "email" ? "email" : child.type === "number" ? "number" : "text"}
                              value={answers[child.id] || ""}
                              onChange={(e) => {
                                setError(null);
                                setAnswers((prev) => ({ ...prev, [child.id]: e.target.value }));
                              }}
                              placeholder={child.placeholder || "Type your answer here..."}
                              className="w-full bg-transparent border-b border-current/30 pb-1.5 text-[15px] focus:outline-none focus:border-current placeholder:text-current/40"
                            />
                          </div>
                        ))}
                      </div>
                    ) : qItem.type === "multiple_choice" || qItem.type === "yes_no" ? (
                      <div className="flex flex-wrap gap-2">
                        {(qItem.options?.length ? qItem.options : qItem.type === "yes_no" ? ["Yes", "No"] : []).map((opt) => {
                          const selected = qItem.multipleSelection
                            ? (answers[qItem.id] || "").split(",").map((v) => v.trim()).includes(opt)
                            : answers[qItem.id] === opt;
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => {
                                setError(null);
                                if (qItem.multipleSelection) {
                                  const curr = (answers[qItem.id] || "").split(",").map((v) => v.trim()).filter(Boolean);
                                  const next = curr.includes(opt) ? curr.filter((x) => x !== opt) : [...curr, opt];
                                  setAnswers((prev) => ({ ...prev, [qItem.id]: next.join(", ") }));
                                } else {
                                  setAnswers((prev) => ({ ...prev, [qItem.id]: opt }));
                                }
                              }}
                              style={selected ? { backgroundColor: accent, color: btnText, borderColor: accent } : undefined}
                              className={`rounded-[8px] border px-3.5 py-2 text-[14px] font-medium transition-colors ${
                                selected ? "shadow-sm" : "border-current/25 bg-current/[0.03] hover:border-current/55"
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    ) : qItem.type === "rating" ? (
                      <div className="flex flex-wrap gap-2">
                        {Array.from(
                          { length: (qItem.scaleMax ?? (qItem.variant === "nps" ? 10 : 5)) - (qItem.scaleMin ?? (qItem.variant === "nps" ? 0 : 1)) + 1 },
                          (_, i) => (qItem.scaleMin ?? (qItem.variant === "nps" ? 0 : 1)) + i
                        ).map((num) => {
                          const selected = answers[qItem.id] === String(num);
                          return (
                            <button
                              key={num}
                              type="button"
                              onClick={() => {
                                setError(null);
                                setAnswers((prev) => ({ ...prev, [qItem.id]: String(num) }));
                              }}
                              style={selected ? { backgroundColor: accent, color: btnText, borderColor: accent } : undefined}
                              className={`h-10 min-w-[40px] px-2.5 rounded-[8px] border text-[14px] font-semibold transition-colors ${
                                selected ? "shadow-sm" : "border-current/25 bg-current/[0.03] hover:border-current/55"
                              }`}
                            >
                              {num}
                            </button>
                          );
                        })}
                      </div>
                    ) : qItem.type === "long_text" ? (
                      <textarea
                        rows={3}
                        value={answers[qItem.id] || ""}
                        onChange={(e) => {
                          setError(null);
                          setAnswers((prev) => ({ ...prev, [qItem.id]: e.target.value }));
                        }}
                        placeholder={qItem.placeholder || "Type your answer here..."}
                        className="w-full rounded-[8px] border border-current/25 bg-transparent p-3 text-[15px] focus:outline-none focus:border-current placeholder:text-current/40"
                      />
                    ) : (
                      <input
                        type={qItem.type === "email" ? "email" : qItem.type === "number" ? "number" : qItem.type === "date" ? "date" : "text"}
                        value={answers[qItem.id] || ""}
                        onChange={(e) => {
                          setError(null);
                          setAnswers((prev) => ({ ...prev, [qItem.id]: e.target.value }));
                        }}
                        placeholder={qItem.placeholder || "Type your answer here..."}
                        className="w-full bg-transparent border-b border-current/30 pb-2 text-[16px] focus:outline-none focus:border-current placeholder:text-current/40"
                      />
                    )}
                  </div>
                </div>
              ))}
              {error && (
                <div
                  role="alert"
                  className="inline-flex items-center gap-2 rounded-lg bg-rose-500/20 border border-rose-400/40 px-3 py-1.5 text-[13px] font-medium text-rose-200"
                >
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}
              <div className="pt-2">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-[10px] px-7 py-3 text-[15px] font-semibold shadow-lg disabled:opacity-60"
                  style={{ backgroundColor: accent, color: btnText }}
                >
                  <span>{submitting ? t.submitting : t.submit}</span>
                  <Check className="h-4 w-4" />
                </button>
              </div>
            </form>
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
                className={
                  layoutMode === "card"
                    ? "will-change-transform rounded-[22px] border border-current/15 bg-current/[0.04] p-7 sm:p-10 shadow-[0_24px_60px_rgba(0,0,0,0.16)] backdrop-blur-sm"
                    : "will-change-transform"
                }
              >
                {layoutMode === "card" && (
                  <div className="mb-4 inline-flex items-center rounded-full border border-current/20 px-3 py-0.5 text-[11.5px] font-medium opacity-75">
                    Question {step + 1} of {questions.length}
                  </div>
                )}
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

                <h1 className="text-[28px] sm:text-[36px] font-semibold leading-[1.18] tracking-[-0.025em]">
                  {recallText(currentQ.title || "Untitled question")}
                </h1>
                {currentQ.description && (
                  <p className="mt-2.5 text-[16px] leading-relaxed opacity-75">
                    {recallText(currentQ.description)}
                  </p>
                )}

                {/* Input Control for all question types & specialized variants */}
                <div className="mt-8">
                  {currentQ.children && currentQ.children.length > 0 ? (
                    <div className="max-w-lg space-y-6">
                      {currentQ.children.map((child, cIdx) => {
                        const defaultPh =
                          child.type === "email"
                            ? "name@example.com"
                            : child.variant === "phone"
                            ? "(201) 555-0123"
                            : child.variant === "website"
                            ? "https://example.com"
                            : "Type your answer here...";
                        const ph = child.placeholder?.trim() || defaultPh;
                        return (
                          <div key={child.id}>
                            <label className="block text-[14px] font-medium opacity-85 mb-1.5">
                              {child.title || `Field ${cIdx + 1}`}
                              {child.required && <span className="ml-1">*</span>}
                            </label>
                            {child.type === "multiple_choice" &&
                            child.variant === "dropdown" ? (
                              <select
                                value={answers[child.id] || ""}
                                onChange={(e) => {
                                  setAnswers({
                                    ...answers,
                                    [child.id]: e.target.value,
                                  });
                                  if (error) setError(null);
                                }}
                                className="w-full rounded-[8px] border border-current/30 bg-current/[0.06] px-3 py-2.5 text-[16px] focus:border-current focus:outline-none"
                              >
                                <option value="">{t.selectOption}</option>
                                {(child.options || []).map((opt) => (
                                  <option
                                    key={opt}
                                    value={opt}
                                    className="text-[#191919]"
                                  >
                                    {opt}
                                  </option>
                                ))}
                              </select>
                            ) : child.type === "multiple_choice" ? (
                              <div className="flex flex-wrap gap-2">
                                {(child.options || []).map((opt) => {
                                  const active = answers[child.id] === opt;
                                  return (
                                    <button
                                      key={opt}
                                      type="button"
                                      onClick={() => {
                                        setAnswers({
                                          ...answers,
                                          [child.id]: opt,
                                        });
                                        if (error) setError(null);
                                      }}
                                      className={`rounded-[8px] border px-3.5 py-2 text-[14px] transition-colors ${
                                        active
                                          ? "border-current bg-current/15 font-medium"
                                          : "border-current/25 bg-current/[0.04] hover:border-current/55"
                                      }`}
                                    >
                                      {opt}
                                    </button>
                                  );
                                })}
                              </div>
                            ) : child.type === "long_text" ? (
                              <textarea
                                rows={2}
                                value={answers[child.id] || ""}
                                maxLength={
                                  child.maxLengthEnabled && child.maxLength
                                    ? child.maxLength
                                    : undefined
                                }
                                onChange={(e) => {
                                  setAnswers({
                                    ...answers,
                                    [child.id]: e.target.value,
                                  });
                                  if (error) setError(null);
                                }}
                                placeholder={ph}
                                className="w-full rounded-[10px] border border-current/25 bg-current/[0.04] p-3 text-[16px] placeholder:opacity-40 focus:border-current focus:outline-none"
                              />
                            ) : (
                              <div className="flex items-center gap-2 border-b-2 border-current/30 focus-within:border-current transition-colors">
                                {child.variant === "phone" && (
                                  <span className="text-[15px] font-medium opacity-70 shrink-0 pb-2">
                                    {child.countryCode || "+1"}
                                  </span>
                                )}
                                <input
                                  type={
                                    child.type === "email"
                                      ? "email"
                                      : child.variant === "phone"
                                      ? "tel"
                                      : child.variant === "website"
                                      ? "url"
                                      : "text"
                                  }
                                  value={answers[child.id] || ""}
                                  maxLength={
                                    child.maxLengthEnabled && child.maxLength
                                      ? child.maxLength
                                      : undefined
                                  }
                                  onChange={(e) => {
                                    setAnswers({
                                      ...answers,
                                      [child.id]: e.target.value,
                                    });
                                    if (error) setError(null);
                                  }}
                                  onKeyDown={(e) => {
                                    if (
                                      e.key === "Enter" &&
                                      cIdx === (currentQ.children?.length || 1) - 1
                                    ) {
                                      e.preventDefault();
                                      handleNext();
                                    }
                                  }}
                                  placeholder={ph}
                                  autoFocus={cIdx === 0}
                                  className="w-full bg-transparent pb-2 text-[18px] placeholder:opacity-40 focus:outline-none"
                                />
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : currentQ.variant === "signature" ? (
                    <SignaturePad
                      value={answers[currentQ.id] || ""}
                      accent={accent}
                      onChange={(val) => {
                        setAnswers({ ...answers, [currentQ.id]: val });
                        if (error) setError(null);
                      }}
                    />
                  ) : currentQ.variant === "file_upload" ? (
                    (() => {
                      const rawUpload = answers[currentQ.id] || "";
                      const hasUploaded = rawUpload.includes("|/api/uploads/");
                      const [uploadedLabel, uploadedPath] = hasUploaded
                        ? rawUpload.split("|")
                        : [rawUpload, ""];

                      const handleFileSelected = async (file: File | undefined) => {
                        if (!file) return;
                        if (file.size > 10 * 1024 * 1024) {
                          const msg = "File exceeds 10 MB limit.";
                          setError(msg);
                          showToast(msg, "error");
                          return;
                        }
                        setUploading(true);
                        setError(null);
                        try {
                          const uploaded = await api.uploadPublicFile(slug, file);
                          setAnswers({
                            ...answers,
                            [currentQ.id]: `${uploaded.fileName} (${uploaded.sizeKb} KB)|${uploaded.url}`,
                          });
                          showToast(`Uploaded ${uploaded.fileName} (${uploaded.sizeKb} KB)`, "success");
                        } catch (err) {
                          const msg = err instanceof Error ? err.message : "File upload failed";
                          setError(msg);
                          showToast(msg, "error");
                        } finally {
                          setUploading(false);
                        }
                      };

                      return (
                        <div className="max-w-md space-y-3">
                          <label
                            onDragOver={(e) => {
                              e.preventDefault();
                              setDragOverFile(true);
                            }}
                            onDragLeave={() => setDragOverFile(false)}
                            onDrop={(e) => {
                              e.preventDefault();
                              setDragOverFile(false);
                              const file = e.dataTransfer.files?.[0];
                              void handleFileSelected(file);
                            }}
                            className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-[12px] border-2 border-dashed px-6 py-8 text-center transition-all ${
                              dragOverFile
                                ? "border-current bg-current/[0.12] scale-[1.01]"
                                : "border-current/30 bg-current/[0.04] hover:border-current/60 hover:bg-current/[0.08]"
                            }`}
                          >
                            {uploading ? (
                              <Loader2 className="h-6 w-6 animate-spin opacity-75" />
                            ) : (
                              <Upload className="h-6 w-6 opacity-75" />
                            )}
                            <span className="text-[14.5px] font-medium">
                              {uploading
                                ? "Uploading file..."
                                : hasUploaded
                                ? "Drop a new file to replace"
                                : "Choose a file or drop it here"}
                            </span>
                            <span className="text-[12px] opacity-65">
                              Supports CSV, PDF, DOC, DOCX &amp; images (max 10 MB)
                            </span>
                            <input
                              type="file"
                              accept=".csv,.pdf,.doc,.docx,.txt,.xlsx,.xls,text/csv,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,image/*"
                              disabled={uploading}
                              className="sr-only"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                void handleFileSelected(file);
                                e.target.value = "";
                              }}
                            />
                          </label>

                          {hasUploaded && (
                            <div className="flex items-center justify-between gap-3 rounded-[10px] border border-current/25 bg-current/[0.06] px-3.5 py-2.5 text-[13px]">
                              <div className="flex items-center gap-2.5 min-w-0">
                                <FileText className="h-4 w-4 shrink-0 opacity-80" />
                                <span className="truncate font-medium">{uploadedLabel}</span>
                              </div>
                              <div className="flex items-center gap-2 shrink-0">
                                <a
                                  href={`${API_BASE}${uploadedPath}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="rounded-md border border-current/25 px-2 py-0.5 text-[11.5px] font-medium hover:bg-current/10"
                                >
                                  Open
                                </a>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const next = { ...answers };
                                    delete next[currentQ.id];
                                    setAnswers(next);
                                    showToast("Removed uploaded file", "success");
                                  }}
                                  aria-label="Remove uploaded file"
                                  className="rounded-md p-1 opacity-70 hover:bg-current/10 hover:opacity-100"
                                >
                                  <X className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })()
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
                      <option value="">{t.selectOption}</option>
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
                          maxLength={
                            currentQ.maxLengthEnabled && currentQ.maxLength
                              ? currentQ.maxLength
                              : undefined
                          }
                          onChange={(e) => {
                            setAnswers({ ...answers, [currentQ.id]: e.target.value });
                            if (error) setError(null);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              e.stopPropagation();
                              handleNext();
                            }
                          }}
                          placeholder={
                            currentQ.placeholder?.trim() ||
                            (currentQ.type === "email"
                              ? "name@example.com"
                              : currentQ.variant === "phone"
                              ? "(201) 555-0123"
                              : currentQ.variant === "website"
                              ? "https://example.com"
                              : currentQ.type === "number"
                              ? "Enter a number..."
                              : "Type your answer here...")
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
                            maxLength={
                              currentQ.maxLengthEnabled && currentQ.maxLength
                                ? currentQ.maxLength
                                : undefined
                            }
                            onChange={(e) => {
                              setAnswers({ ...answers, [currentQ.id]: e.target.value });
                              if (error) setError(null);
                            }}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" && !e.shiftKey) {
                                e.preventDefault();
                                e.stopPropagation();
                                handleNext();
                              }
                            }}
                            placeholder="Type your detailed answer here..."
                            autoFocus
                            className="w-full rounded-[12px] border border-current/25 bg-current/[0.04] p-4 text-[18px] leading-relaxed placeholder:opacity-35 focus:border-current focus:outline-none transition-colors"
                          />
                          <div className="mt-1.5 flex items-center justify-between text-[11.5px] opacity-55">
                            <span>Shift + Enter to make a line break</span>
                            <span className="tabular-nums">
                              {(answers[currentQ.id] || "").length}
                              {currentQ.maxLengthEnabled && currentQ.maxLength
                                ? ` / ${currentQ.maxLength}`
                                : ""}{" "}
                              chars
                            </span>
                          </div>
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
                      className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#FEE2E2] border border-[#FCA5A5] px-3.5 py-2 text-[13px] font-semibold text-[#991B1B] shadow-xs"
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
                          ? t.submitting
                          : t.submit
                        : t.ok}
                    </span>
                    {step === questions.length - 1 ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <ArrowRight className="h-4 w-4" />
                    )}
                  </motion.button>
                  <span className="hidden sm:inline-flex items-center gap-1 text-[12px] opacity-65">
                    {t.pressEnter}
                  </span>
                </div>
              </motion.div>
            </AnimatePresence>
          )}
        </div>
      </main>

      {/* Bottom Step Controls + Powered by Formfield */}
      {!submitted && !onWelcome && layoutMode !== "classic" && (
        <footer className="relative z-20 flex items-center justify-between px-6 sm:px-10 py-5">
          {form.theme.showBranding !== false ? (
            <span className="text-[11.5px] opacity-60">
              Powered by <strong>Formfield</strong>
            </span>
          ) : (
            <span />
          )}
          {form.theme.showNavigationArrows !== false && (
            <div className="flex items-center gap-2.5">
              <span className="hidden md:inline-flex items-center gap-1.5 text-[11px] opacity-60">
                <kbd className="rounded border border-current/25 px-1.5 py-0.5 font-mono text-[10px]">↑</kbd>
                <kbd className="rounded border border-current/25 px-1.5 py-0.5 font-mono text-[10px]">↓</kbd>
                <span>or</span>
                <kbd className="rounded border border-current/25 px-1.5 py-0.5 font-mono text-[10px]">W</kbd>
                <kbd className="rounded border border-current/25 px-1.5 py-0.5 font-mono text-[10px]">S</kbd>
              </span>
              <div className="inline-flex overflow-hidden rounded-[9px] border border-current/25 bg-current/[0.04] backdrop-blur-sm">
                <button
                  type="button"
                  disabled={step === 0}
                  onClick={handlePrev}
                  title="Previous question (↑ or W)"
                  aria-label="Previous question"
                  className="p-2 hover:bg-current/15 disabled:opacity-30 transition-colors"
                >
                  <ChevronUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={step >= questions.length - 1}
                  onClick={handleNext}
                  title="Next question (↓ or S)"
                  aria-label="Next question"
                  className="p-2 border-l border-current/25 hover:bg-current/15 disabled:opacity-30 transition-colors"
                >
                  <ChevronDown className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}
        </footer>
      )}

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 10, scale: 0.96 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            role="status"
            aria-live="polite"
            className={`fixed bottom-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-full px-4 py-2 text-[12.5px] font-medium shadow-xl backdrop-blur-md border ${
              toast.type === "error"
                ? "border-rose-400/30 bg-rose-950/90 text-rose-100"
                : "border-white/15 bg-[#241E26]/95 text-white"
            }`}
          >
            {toast.type === "error" ? (
              <AlertCircle className="h-3.5 w-3.5 text-rose-400 shrink-0" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
            )}
            <span>{toast.msg}</span>
          </motion.div>
        )}
      </AnimatePresence>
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
