"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import {
  FileText,
  ChevronRight,
  HelpCircle,
  Mic,
  Plus,
  Send,
  Loader2,
  X,
  Sparkles,
  LayoutGrid,
  FileUp,
  ArrowUpRight,
  CornerDownLeft,
  Wand2,
  Check,
  Pencil,
} from "lucide-react";
import { api, QuestionItem } from "@/lib/api";
import { demoAuth, DemoSession } from "@/lib/auth";
import { createDefaultQuestion } from "@/components/builder/questionTypes";
import {
  FormElementsModal,
  FormElementsTab,
  SelectedElementPayload,
} from "@/components/workspace/FormElementsModal";

const QUICK_PROMPTS = [
  {
    label: "Lead gen for FitCo",
    prompt: "Build a lead generation form for my fitness studio, FitCo",
  },
  {
    label: "Customer NPS survey",
    prompt: "Create a customer satisfaction and NPS feedback survey",
  },
  {
    label: "Event registration",
    prompt: "Design an event registration and RSVP form with dietary preferences",
  },
  {
    label: "Product research",
    prompt: "Build a user research form to gather product feature requests",
  },
];

export default function CreateFormScreen() {
  const router = useRouter();
  const reducedMotion = useReducedMotion();
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const [session] = useState<DemoSession | null>(() =>
    typeof window !== "undefined" ? demoAuth.getSession() : null
  );
  const [prompt, setPrompt] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [elementsOpen, setElementsOpen] = useState(false);
  const [elementsTab, setElementsTab] = useState<FormElementsTab>("elements");
  const [crmModalOpen, setCrmModalOpen] = useState(false);
  const [crmProvider, setCrmProvider] = useState<"hubspot" | "salesforce">("hubspot");
  const [crmFields, setCrmFields] = useState<string[]>([
    "Full Name",
    "Work Email",
    "Company",
    "Phone Number",
  ]);
  const [helpOpen, setHelpOpen] = useState(false);
  const [formTitle, setFormTitle] = useState("New form");
  const [editingTitle, setEditingTitle] = useState(false);
  const [listening, setListening] = useState(false);
  const [sampleIndex, setSampleIndex] = useState(0);

  const userInitials =
    session?.name
      ?.split(" ")
      .filter(Boolean)
      .map((w) => w[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "DC";

  const handlePromptGenerate = async (promptText: string) => {
    const clean = promptText.trim();
    if (!clean || busy) return;
    setBusy(true);
    setError(null);
    try {
      const created = await api.generateFormFromPrompt(clean);
      if (formTitle.trim() && formTitle.trim() !== "New form") {
        await api.updateForm(created.id, { title: formTitle.trim() });
      }
      router.push(`/builder/${created.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to generate form");
      setBusy(false);
    }
  };

  const handleVoiceOrSample = () => {
    type SpeechRecognitionLike = {
      lang: string;
      interimResults: boolean;
      onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
      onerror: (() => void) | null;
      onend: (() => void) | null;
      start: () => void;
    };
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (SpeechRec && !listening) {
      try {
        const rec = new SpeechRec();
        rec.lang = "en-US";
        rec.interimResults = false;
        setListening(true);
        rec.onresult = (e) => {
          const transcript = e.results?.[0]?.[0]?.transcript;
          if (transcript) setPrompt(transcript);
          setListening(false);
        };
        rec.onerror = () => {
          setListening(false);
        };
        rec.onend = () => {
          setListening(false);
        };
        rec.start();
        return;
      } catch {
        setListening(false);
      }
    }
    const nextPrompt = QUICK_PROMPTS[sampleIndex % QUICK_PROMPTS.length].prompt;
    setSampleIndex((i) => i + 1);
    setPrompt(nextPrompt);
    textareaRef.current?.focus();
  };

  const handleCreateCrmForm = async () => {
    if (busy || crmFields.length === 0) return;
    setBusy(true);
    setError(null);
    try {
      const fieldToQuestion = (field: string): QuestionItem => {
        if (field === "Work Email") {
          const q = createDefaultQuestion("email");
          q.title = "What is your work email?";
          q.variant = "email";
          return q;
        }
        if (field === "Phone Number") {
          const q = createDefaultQuestion("short_text");
          q.title = "What is your phone number?";
          q.variant = "phone";
          return q;
        }
        if (field === "Company") {
          const q = createDefaultQuestion("short_text");
          q.title = "What company are you with?";
          return q;
        }
        if (field === "Team Size") {
          const q = createDefaultQuestion("multiple_choice");
          q.title = "How large is your team?";
          q.options = ["1–10", "11–50", "51–250", "250+"];
          return q;
        }
        const q = createDefaultQuestion("short_text");
        q.title = "What is your full name?";
        q.variant = "contact_info";
        return q;
      };

      const providerLabel = crmProvider === "hubspot" ? "HubSpot" : "Salesforce";
      const resolvedTitle =
        formTitle.trim() && formTitle.trim() !== "New form"
          ? formTitle.trim()
          : `${providerLabel} Lead Capture`;
      const created = await api.createForm({
        title: resolvedTitle,
        description: `Demo ${providerLabel} CRM-mapped lead capture form`,
        questions: crmFields.map(fieldToQuestion),
      });
      setCrmModalOpen(false);
      router.push(`/builder/${created.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create CRM form");
      setBusy(false);
    }
  };

  const handleSelectElement = async (payload: SelectedElementPayload) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      if (payload.special === "welcome") {
        const created = await api.createForm({
          title: "My new form",
          description: "Created from scratch",
          questions: [createDefaultQuestion("multiple_choice")],
        });
        await api.updateForm(created.id, {
          theme: {
            ...created.theme,
            welcomeScreen: {
              enabled: true,
              title: "Welcome to our form",
              description: "Takes about 1 minute to complete.",
              buttonText: "Start",
            },
          },
        });
        setElementsOpen(false);
        router.push(`/builder/${created.id}?select=welcome`);
        return;
      }

      if (payload.special === "ending") {
        const created = await api.createForm({
          title: "My new form",
          description: "Created from scratch",
          questions: [createDefaultQuestion("multiple_choice")],
        });
        setElementsOpen(false);
        router.push(`/builder/${created.id}?select=ending`);
        return;
      }

      const q = createDefaultQuestion(payload.type || "multiple_choice");
      if (payload.variant) q.variant = payload.variant;
      if (payload.defaultTitle) q.title = payload.defaultTitle;
      if (payload.defaultDescription) q.description = payload.defaultDescription;
      if (payload.defaultOptions) q.options = payload.defaultOptions;
      if (typeof payload.required === "boolean") q.required = payload.required;
      if (payload.multipleSelection) q.multipleSelection = true;
      const resolvedTitle =
        formTitle.trim() && formTitle.trim() !== "New form"
          ? formTitle.trim()
          : "My new form";
      const created = await api.createForm({
        title: resolvedTitle,
        description: `Started with ${payload.label}`,
        questions: [q],
      });
      setElementsOpen(false);
      router.push(`/builder/${created.id}?select=${q.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create form");
      setBusy(false);
    }
  };

  const handleImportQuestions = async (questions: QuestionItem[]) => {
    if (questions.length === 0 || busy) return;
    setBusy(true);
    setError(null);
    try {
      const created = await api.createForm({
        title: questions[0]?.title.slice(0, 48) || "Imported Form",
        description: `Imported ${questions.length} question${questions.length === 1 ? "" : "s"}`,
        questions,
      });
      setElementsOpen(false);
      router.push(`/builder/${created.id}?select=${questions[0].id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to import questions");
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col bg-white text-[#29252B] overflow-x-hidden">
      {/* Compact White Top Header */}
      <header className="flex h-[52px] shrink-0 items-center justify-between border-b border-[#EFEFF1] px-5 bg-white/90 backdrop-blur-sm">
        <div className="flex items-center gap-2 text-[13px]">
          <Link
            href="/workspace"
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[#555555] hover:bg-[#F5F5F7] hover:text-[#29252B] transition-colors"
          >
            <FileText className="h-3.5 w-3.5" />
            <span>Forms</span>
          </Link>
          <ChevronRight className="h-3.5 w-3.5 text-[#A09CA6]" />
          {editingTitle ? (
            <input
              type="text"
              value={formTitle}
              onChange={(e) => setFormTitle(e.target.value)}
              onBlur={() => {
                if (!formTitle.trim()) setFormTitle("New form");
                setEditingTitle(false);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === "Escape") {
                  if (!formTitle.trim()) setFormTitle("New form");
                  setEditingTitle(false);
                }
              }}
              autoFocus
              className="w-[180px] rounded-md border border-[#9B51E0] bg-white px-2 py-0.5 text-[13px] font-medium text-[#29252B] focus:outline-none"
            />
          ) : (
            <button
              type="button"
              onClick={() => setEditingTitle(true)}
              title="Click to rename form"
              className="inline-flex items-center gap-1.5 rounded-md px-1.5 py-0.5 font-medium text-[#29252B] hover:bg-[#F5F5F7] transition-colors"
            >
              <span>{formTitle}</span>
              <Pencil className="h-3 w-3 text-[#8E8A94]" />
            </button>
          )}
          <span className="ml-1 rounded-full bg-[#F3F2F5] px-2 py-0.5 text-[11px] font-medium text-[#66636A]">
            Draft
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            aria-label="Help"
            className="rounded-lg p-1.5 text-[#66636A] hover:bg-[#F5F5F7] hover:text-[#29252B] transition-colors"
          >
            <HelpCircle className="h-4 w-4" />
          </button>
          <Link
            href="/workspace"
            title={session?.name || "Demo Creator"}
            className="flex h-7 w-7 items-center justify-center rounded-full bg-[#FDE2E4] text-[11px] font-semibold text-[#7A2E3A] ring-1 ring-black/5 transition-transform hover:scale-105"
          >
            {userInitials}
          </Link>
        </div>
      </header>

      {/* Main Creation Canvas */}
      <main
        className="relative mx-[14px] my-[14px] flex-1 flex items-center justify-center overflow-hidden rounded-[16px] border border-[#E9E9EC] bg-[#FAFAFB] px-5 py-10"
        style={{
          backgroundImage:
            "radial-gradient(ellipse 65% 45% at 50% 0%, rgba(155, 81, 224, 0.08), transparent 70%)",
        }}
      >
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="relative z-10 w-full max-w-[620px] text-center"
        >
          {/* AI Pill Badge */}
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#E7D8FA] bg-[#F5EEFD] px-3 py-1 text-[12px] font-medium text-[#7B3FE4]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Formfield AI</span>
          </div>

          <h1 className="mt-3.5 text-[28px] sm:text-[32px] font-medium text-[#29252B] tracking-[-0.025em] leading-[1.18]">
            What would you like to create?
          </h1>
          <p className="mt-2 text-[14px] text-[#66636A]">
            Describe your form in plain English, pick a starting prompt, or build from scratch.
          </p>

          {/* Elevated Prompt Composer */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handlePromptGenerate(prompt);
            }}
            className="mt-6 flex min-h-[148px] w-full flex-col justify-between rounded-[16px] border-[1.5px] border-[#9B51E0]/75 bg-white p-4 text-left shadow-[0_8px_30px_rgba(41,37,43,0.06),0_0_0_4px_rgba(155,81,224,0.09)] transition-shadow focus-within:border-[#9B51E0] focus-within:shadow-[0_12px_36px_rgba(41,37,43,0.08),0_0_0_4px_rgba(155,81,224,0.16)]"
          >
            <textarea
              ref={textareaRef}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  handlePromptGenerate(prompt);
                }
              }}
              placeholder="Explain the goal of your form (e.g., Collect customer feedback after onboarding)..."
              aria-label="Explain the goal of your form"
              rows={3}
              className="w-full flex-1 resize-none bg-transparent text-[14.5px] leading-[1.55] text-[#29252B] placeholder:text-[#9893A0] focus:outline-none"
              autoFocus
            />

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#F1F1F4] pt-3 text-[#66636A]">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={handleVoiceOrSample}
                  title="Dictate with voice or insert sample prompt"
                  aria-label="Voice or sample prompt"
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-medium transition-colors ${
                    listening
                      ? "bg-[#F5EEFD] text-[#7B3FE4]"
                      : "text-[#55525B] hover:bg-[#F5F5F7] hover:text-[#29252B]"
                  }`}
                >
                  <Mic className={`h-3.5 w-3.5 ${listening ? "animate-pulse text-[#7B3FE4]" : "text-[#7B3FE4]"}`} />
                  <span>{listening ? "Listening..." : "Sample"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setElementsTab("import");
                    setElementsOpen(true);
                  }}
                  title="Import questions"
                  aria-label="Import questions"
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-medium text-[#55525B] hover:bg-[#F5F5F7] hover:text-[#29252B] transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Import</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setElementsTab("ai");
                    setElementsOpen(true);
                  }}
                  title="Browse AI templates"
                  aria-label="Browse AI templates"
                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-medium text-[#55525B] hover:bg-[#F5F5F7] hover:text-[#29252B] transition-colors"
                >
                  <Wand2 className="h-3.5 w-3.5" />
                  <span>Templates</span>
                </button>
              </div>

              <div className="flex items-center gap-2.5">
                <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-[#9893A0]">
                  <CornerDownLeft className="h-3 w-3" />
                  Enter to generate
                </span>
                <button
                  type="submit"
                  disabled={!prompt.trim() || busy}
                  aria-label="Generate form"
                  className="inline-flex h-8 items-center gap-1.5 rounded-[9px] bg-[#3B323F] px-3.5 text-[12.5px] font-medium text-white shadow-sm transition-all hover:bg-[#29252B] active:scale-[0.98] disabled:bg-[#EFEFF2] disabled:text-[#A19FA6] disabled:shadow-none"
                >
                  {busy ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <>
                      <span>Generate</span>
                      <Send className="h-3.5 w-3.5" />
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>

          {error && (
            <p role="alert" className="mt-2.5 text-[12.5px] font-medium text-rose-600">
              {error}
            </p>
          )}

          {/* Quick-Start Prompt Chips */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
            {QUICK_PROMPTS.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  setPrompt(item.prompt);
                  textareaRef.current?.focus();
                }}
                className="rounded-full border border-[#E5E5E9] bg-white px-3 py-1.5 text-[12px] font-medium text-[#4E4A54] shadow-[0_1px_2px_rgba(0,0,0,0.03)] transition-all hover:border-[#CBB4EA] hover:bg-[#FBF8FE] hover:text-[#29252B]"
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Divider */}
          <div className="my-7 flex items-center gap-3">
            <div className="h-px flex-1 bg-[#E7E7EB]" />
            <span className="text-[11.5px] font-medium uppercase tracking-wider text-[#8E8A94]">
              Or start manually
            </span>
            <div className="h-px flex-1 bg-[#E7E7EB]" />
          </div>

          {/* 3-Card Creation Options */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-left">
            <motion.button
              type="button"
              whileHover={reducedMotion ? undefined : { y: -2 }}
              whileTap={reducedMotion ? undefined : { scale: 0.99 }}
              onClick={() => {
                setElementsTab("elements");
                setElementsOpen(true);
              }}
              className="group flex flex-col justify-between rounded-[14px] border border-[#E6E6EA] bg-white p-4 shadow-[0_1px_3px_rgba(0,0,0,0.03)] transition-all hover:border-[#CFCBD6] hover:shadow-[0_6px_20px_rgba(41,37,43,0.06)]"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-[9px] bg-[#F5EEFD] text-[#7B3FE4]">
                  <LayoutGrid className="h-4 w-4" />
                </span>
                <ArrowUpRight className="h-4 w-4 text-[#A19FA6] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#29252B]" />
              </div>
              <div className="mt-3">
                <p className="text-[13.5px] font-semibold text-[#29252B]">
                  Start from scratch
                </p>
                <p className="mt-0.5 text-[12px] leading-[1.4] text-[#66636A]">
                  Pick from 30+ interactive question types
                </p>
              </div>
            </motion.button>

            <motion.button
              type="button"
              whileHover={reducedMotion ? undefined : { y: -2 }}
              whileTap={reducedMotion ? undefined : { scale: 0.99 }}
              onClick={() => {
                setElementsTab("import");
                setElementsOpen(true);
              }}
              className="group flex flex-col justify-between rounded-[14px] border border-[#E6E6EA] bg-white p-4 shadow-[0_1px_3px_rgba(0,0,0,0.03)] transition-all hover:border-[#CFCBD6] hover:shadow-[0_6px_20px_rgba(41,37,43,0.06)]"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-[9px] bg-[#EEF5FF] text-[#2563EB]">
                  <FileUp className="h-4 w-4" />
                </span>
                <ArrowUpRight className="h-4 w-4 text-[#A19FA6] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#29252B]" />
              </div>
              <div className="mt-3">
                <p className="text-[13.5px] font-semibold text-[#29252B]">
                  Import questions
                </p>
                <p className="mt-0.5 text-[12px] leading-[1.4] text-[#66636A]">
                  Paste existing questions to build fast
                </p>
              </div>
            </motion.button>

            <motion.button
              type="button"
              whileHover={reducedMotion ? undefined : { y: -2 }}
              whileTap={reducedMotion ? undefined : { scale: 0.99 }}
              onClick={() => setCrmModalOpen(true)}
              className="group flex flex-col justify-between rounded-[14px] border border-[#E6E6EA] bg-white p-4 shadow-[0_1px_3px_rgba(0,0,0,0.03)] transition-all hover:border-[#CFCBD6] hover:shadow-[0_6px_20px_rgba(41,37,43,0.06)]"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-[8px] bg-[#FFF1EA] text-[12px] font-bold text-[#FF7A59]">
                    H
                  </span>
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-[8px] bg-[#EAF6FF] text-[12px] font-bold text-[#00A1E0]">
                    S
                  </span>
                </div>
                <ArrowUpRight className="h-4 w-4 text-[#A19FA6] transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#29252B]" />
              </div>
              <div className="mt-3">
                <p className="text-[13.5px] font-semibold text-[#29252B]">
                  Sync to CRM
                </p>
                <p className="mt-0.5 text-[12px] leading-[1.4] text-[#66636A]">
                  HubSpot &amp; Salesforce demo mapping
                </p>
              </div>
            </motion.button>
          </div>
        </motion.div>
      </main>

      {/* Form Elements / Import Questions / Create with AI Modal */}
      <FormElementsModal
        open={elementsOpen}
        initialTab={elementsTab}
        busy={busy}
        onClose={() => setElementsOpen(false)}
        onSelectElement={handleSelectElement}
        onImportQuestions={handleImportQuestions}
        onGenerateWithAI={handlePromptGenerate}
      />

      {/* CRM Lead Capture Form Generator Modal (Demo) */}
      {crmModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#29252B]/60 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-[16px] border border-[#E5E5E5] bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-[16px] font-semibold text-[#29252B]">
                  Sync to CRM (Demo)
                </h2>
                <p className="mt-0.5 text-[12px] text-[#66636A]">
                  Scaffold a CRM-mapped lead form stored locally in SQLite
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCrmModalOpen(false)}
                className="rounded-[6px] p-1 text-[#666666] hover:bg-[#F3F3F3]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setCrmProvider("hubspot")}
                className={`flex items-center gap-2.5 rounded-[10px] border p-3 text-left transition-colors ${
                  crmProvider === "hubspot"
                    ? "border-[#FF7A59] bg-[#FFF8F5]"
                    : "border-[#E5E5E9] hover:bg-[#FAFAFB]"
                }`}
              >
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-[7px] bg-[#FFF1EA] text-[12px] font-bold text-[#FF7A59]">
                  H
                </span>
                <div>
                  <p className="text-[13px] font-semibold text-[#29252B]">HubSpot</p>
                  <p className="text-[11px] text-[#66636A]">Demo mapping</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setCrmProvider("salesforce")}
                className={`flex items-center gap-2.5 rounded-[10px] border p-3 text-left transition-colors ${
                  crmProvider === "salesforce"
                    ? "border-[#00A1E0] bg-[#F4FAFF]"
                    : "border-[#E5E5E9] hover:bg-[#FAFAFB]"
                }`}
              >
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-[7px] bg-[#EAF6FF] text-[12px] font-bold text-[#00A1E0]">
                  S
                </span>
                <div>
                  <p className="text-[13px] font-semibold text-[#29252B]">Salesforce</p>
                  <p className="text-[11px] text-[#66636A]">Demo mapping</p>
                </div>
              </button>
            </div>

            <div className="mt-4">
              <p className="text-[12px] font-medium text-[#55525B]">
                Fields to include in your form:
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {["Full Name", "Work Email", "Company", "Phone Number", "Team Size"].map(
                  (field) => {
                    const active = crmFields.includes(field);
                    return (
                      <button
                        key={field}
                        type="button"
                        onClick={() =>
                          setCrmFields((prev) =>
                            prev.includes(field)
                              ? prev.filter((f) => f !== field)
                              : [...prev, field]
                          )
                        }
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] font-medium transition-colors ${
                          active
                            ? "border-[#3B323F] bg-[#3B323F] text-white"
                            : "border-[#E5E5E9] bg-white text-[#55525B] hover:bg-[#F5F5F7]"
                        }`}
                      >
                        {active && <Check className="h-3 w-3" />}
                        <span>{field}</span>
                      </button>
                    );
                  }
                )}
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-[#EFEFF1] pt-4">
              <Link
                href="/workspace/contacts"
                className="text-[12px] font-medium text-[#66636A] hover:text-[#29252B] underline"
              >
                View Contacts
              </Link>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCrmModalOpen(false)}
                  className="rounded-[8px] px-3 py-1.5 text-[12.5px] font-medium text-[#55525B] hover:bg-[#F5F5F7]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={busy || crmFields.length === 0}
                  onClick={handleCreateCrmForm}
                  className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#3B323F] px-3.5 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#29252B] disabled:opacity-50"
                >
                  {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Create CRM form</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Help Modal */}
      {helpOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#29252B]/60 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-[12px] border border-[#E5E5E5] bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-[#29252B]">
                Create a form
              </h2>
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                className="rounded-[6px] p-1 text-[#666666] hover:bg-[#F3F3F3]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2.5 text-[13px] leading-relaxed text-[#555555]">
              Describe your goal using Formfield AI (template demo), click Start
              from scratch to browse all question elements, or switch to Import
              questions to paste one question per line.
            </p>
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                className="rounded-[7px] bg-[#3B323F] px-3.5 py-1.5 text-[12.5px] font-medium text-white"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
