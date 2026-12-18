"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Search,
  X,
  Info,
  Mic,
  Plus,
  MoreHorizontal,
  Send,
  Sparkles,
  User,
  Mail,
  Phone,
  MapPin,
  Globe,
  CheckSquare,
  ChevronDownSquare,
  Image as ImageIcon,
  ToggleLeft,
  Scale,
  ListChecks,
  Gauge,
  SlidersHorizontal,
  Star,
  ListOrdered,
  Grid3X3,
  AlignLeft,
  Type,
  Video,
  MessageCircleQuestion,
  HelpCircle,
  Hash,
  Calendar,
  PenTool,
  CreditCard,
  Upload,
  Clock,
  Lightbulb,
  Flag,
  Layers,
  CornerUpRight,
  MessageSquare,
  Tag,
  Users,
  ExternalLink,
  Loader2,
  FileText,
  CheckCircle2,
} from "lucide-react";
import { api, QuestionItem, QuestionType } from "@/lib/api";
import { createDefaultQuestion } from "@/components/builder/questionTypes";

export type FormElementsTab = "elements" | "import" | "ai";

export interface SubQuestionSpec {
  type: QuestionType;
  variant?: string;
  title: string;
  description?: string;
  placeholder?: string;
  contactProperty?: string;
  countryCode?: string;
  options?: string[];
  required?: boolean;
  multipleSelection?: boolean;
}

export interface SelectedElementPayload {
  type?: QuestionType;
  label: string;
  variant?: string;
  defaultTitle?: string;
  defaultDescription?: string;
  defaultOptions?: string[];
  required?: boolean;
  multipleSelection?: boolean;
  subQuestions?: SubQuestionSpec[];
  special?: "welcome" | "ending";
}

/**
 * Expand a selected element payload into a QuestionItem.
 * Compound elements (Contact Info, Address, Question Group, etc.) produce
 * a parent QuestionItem containing nested `children` QuestionItems.
 */
export function buildQuestionsFromElement(
  payload: SelectedElementPayload
): QuestionItem[] {
  if (payload.subQuestions && payload.subQuestions.length > 0) {
    const parent = createDefaultQuestion(payload.type || "short_text");
    parent.title = payload.defaultTitle || payload.label;
    parent.description = payload.defaultDescription || "";
    if (payload.variant) parent.variant = payload.variant;
    parent.children = payload.subQuestions.map((sub) => {
      const child = createDefaultQuestion(sub.type);
      child.title = sub.title;
      if (sub.description !== undefined) child.description = sub.description;
      if (sub.variant) child.variant = sub.variant;
      if (sub.placeholder !== undefined) {
        child.placeholder = sub.placeholder;
        child.customPlaceholder = Boolean(sub.placeholder);
      }
      if (sub.contactProperty) child.contactProperty = sub.contactProperty;
      if (sub.countryCode) child.countryCode = sub.countryCode;
      if (sub.options) child.options = sub.options;
      if (typeof sub.required === "boolean") child.required = sub.required;
      if (sub.multipleSelection) child.multipleSelection = true;
      return child;
    });
    return [parent];
  }

  const q = createDefaultQuestion(payload.type || "multiple_choice");
  if (payload.variant) q.variant = payload.variant;
  if (payload.defaultTitle) q.title = payload.defaultTitle;
  if (payload.defaultDescription) q.description = payload.defaultDescription;
  if (payload.defaultOptions) q.options = payload.defaultOptions;
  if (typeof payload.required === "boolean") q.required = payload.required;
  if (payload.multipleSelection) q.multipleSelection = true;
  if (payload.variant === "matrix") {
    q.columns = ["Poor", "Good", "Great"];
  }
  if (payload.variant === "opinion_scale") {
    q.scaleMin = 1;
    q.scaleMax = 7;
    q.leftLabel = "Strongly disagree";
    q.rightLabel = "Strongly agree";
  }
  return [q];
}

interface ElementOption {
  id: string;
  label: string;
  category:
    | "Contact information"
    | "Choice"
    | "Rating and ranking"
    | "Text and video"
    | "Other"
    | "Structural elements";
  type?: QuestionType;
  variant?: string;
  defaultTitle?: string;
  defaultDescription?: string;
  defaultOptions?: string[];
  required?: boolean;
  multipleSelection?: boolean;
  subQuestions?: SubQuestionSpec[];
  special?: "welcome" | "ending";
  Icon: React.ComponentType<{ className?: string }>;
}

const ELEMENT_CATEGORIES: {
  name: ElementOption["category"];
  badgeBg: string;
  badgeColor: string;
}[] = [
  { name: "Contact information", badgeBg: "#FCE7F3", badgeColor: "#BE185D" },
  { name: "Choice", badgeBg: "#F3EAFB", badgeColor: "#7C3AED" },
  { name: "Rating and ranking", badgeBg: "#E6F4EE", badgeColor: "#137A63" },
  { name: "Text and video", badgeBg: "#E6F0FA", badgeColor: "#1D4ED8" },
  { name: "Other", badgeBg: "#FEF3C7", badgeColor: "#B45309" },
  { name: "Structural elements", badgeBg: "#F1F1F3", badgeColor: "#555555" },
];

export const FORM_ELEMENTS_REGISTRY: ElementOption[] = [
  // Contact information
  {
    id: "contact-info",
    label: "Contact Info",
    category: "Contact information",
    type: "short_text",
    variant: "contact_info",
    defaultTitle: "Contact Info",
    subQuestions: [
      { type: "short_text", title: "First name", placeholder: "Jane", contactProperty: "first_name", required: true },
      { type: "short_text", title: "Last name", placeholder: "Smith", contactProperty: "last_name", required: true },
      { type: "short_text", variant: "phone", title: "Phone number", placeholder: "(201) 555-0123", countryCode: "+1", contactProperty: "phone", required: false },
      { type: "email", title: "Email", placeholder: "name@example.com", contactProperty: "email", required: true },
      { type: "short_text", title: "Company", placeholder: "Company name", contactProperty: "company", required: false },
    ],
    Icon: User,
  },
  { id: "email", label: "Email", category: "Contact information", type: "email", defaultTitle: "What is your email address?", Icon: Mail },
  { id: "phone", label: "Phone Number", category: "Contact information", type: "short_text", variant: "phone", defaultTitle: "What is your phone number?", Icon: Phone },
  {
    id: "address",
    label: "Address",
    category: "Contact information",
    type: "short_text",
    variant: "address",
    defaultTitle: "Address",
    subQuestions: [
      { type: "short_text", variant: "address", title: "Address", placeholder: "65 Market Street", required: true },
      { type: "short_text", title: "Address line 2", placeholder: "Apartment, suite, etc.", required: false },
      { type: "short_text", title: "City / Town", placeholder: "San Francisco", required: true },
      { type: "short_text", title: "State / Region / Province", placeholder: "California", required: false },
      { type: "short_text", title: "Zip / Post code", placeholder: "94105", required: true },
      {
        type: "multiple_choice",
        variant: "dropdown",
        title: "Country",
        options: ["United States", "United Kingdom", "Canada", "India", "Australia", "Other"],
        required: true,
      },
    ],
    Icon: MapPin,
  },
  { id: "website", label: "Website", category: "Contact information", type: "short_text", variant: "website", defaultTitle: "What is your website URL?", Icon: Globe },

  // Choice
  { id: "multiple-choice", label: "Multiple Choice", category: "Choice", type: "multiple_choice", Icon: CheckSquare },
  { id: "dropdown", label: "Dropdown", category: "Choice", type: "multiple_choice", variant: "dropdown", defaultTitle: "Select an option from the list", defaultOptions: ["Option A", "Option B", "Option C"], Icon: ChevronDownSquare },
  { id: "picture-choice", label: "Picture Choice", category: "Choice", type: "multiple_choice", variant: "picture_choice", defaultTitle: "Which visual style do you prefer?", defaultOptions: ["Minimal Studio", "Warm Editorial", "Bold Contrast"], Icon: ImageIcon },
  { id: "yes-no", label: "Yes/No", category: "Choice", type: "yes_no", Icon: ToggleLeft },
  { id: "legal", label: "Legal", category: "Choice", type: "yes_no", variant: "legal", defaultTitle: "Do you agree to the terms and privacy notice?", defaultOptions: ["I accept", "I don't accept"], Icon: Scale },
  { id: "checkbox", label: "Checkbox", category: "Choice", type: "multiple_choice", multipleSelection: true, defaultTitle: "Select all options that apply", Icon: ListChecks },

  // Rating and ranking
  { id: "nps", label: "Net Promoter Score", category: "Rating and ranking", type: "rating", variant: "nps", defaultTitle: "How likely are you to recommend us to a friend?", defaultOptions: ["0", "1", "2", "3", "4", "5", "6", "7", "8", "9", "10"], Icon: Gauge },
  { id: "opinion-scale", label: "Opinion Scale", category: "Rating and ranking", type: "rating", variant: "opinion_scale", defaultTitle: "How strongly do you agree with this statement?", defaultOptions: ["1", "2", "3", "4", "5", "6", "7"], Icon: SlidersHorizontal },
  { id: "rating", label: "Rating", category: "Rating and ranking", type: "rating", Icon: Star },
  { id: "ranking", label: "Ranking", category: "Rating and ranking", type: "multiple_choice", variant: "ranking", multipleSelection: true, defaultTitle: "Rank these priorities from first to last", defaultOptions: ["Ease of use", "Design quality", "Speed & performance"], Icon: ListOrdered },
  { id: "matrix", label: "Matrix", category: "Rating and ranking", type: "multiple_choice", variant: "matrix", defaultTitle: "Rate each area of your experience", defaultOptions: ["Quality", "Speed", "Support"], Icon: Grid3X3 },

  // Text and video
  { id: "long-text", label: "Long Text", category: "Text and video", type: "long_text", Icon: AlignLeft },
  { id: "short-text", label: "Short Text", category: "Text and video", type: "short_text", Icon: Type },
  {
    id: "video-audio",
    label: "Video and Audio",
    category: "Text and video",
    type: "long_text",
    variant: "video_audio",
    subQuestions: [
      {
        type: "long_text",
        variant: "video_audio",
        title: "Share a quick audio/video note or transcript",
        description: "Paste a recording link or type your spoken response below.",
        required: true,
      },
      {
        type: "short_text",
        title: "Key takeaway in one sentence",
        required: false,
      },
    ],
    Icon: Video,
  },
  {
    id: "clarify-ai",
    label: "Clarify with AI",
    category: "Text and video",
    type: "long_text",
    variant: "clarify_ai",
    subQuestions: [
      {
        type: "long_text",
        title: "What is your main feedback?",
        required: true,
      },
      {
        type: "long_text",
        variant: "clarify_ai",
        title: "Tell us a little more about your answer",
        description: "Follow-up prompt (template demo)",
        required: false,
      },
    ],
    Icon: MessageCircleQuestion,
  },
  { id: "faq-ai", label: "FAQ with AI", category: "Text and video", type: "short_text", variant: "faq_ai", required: false, defaultTitle: "Have a question before continuing?", defaultDescription: "Ask a question or leave blank to continue.", Icon: HelpCircle },

  // Other
  { id: "number", label: "Number", category: "Other", type: "number", Icon: Hash },
  { id: "date", label: "Date", category: "Other", type: "date", Icon: Calendar },
  { id: "signature", label: "Signature", category: "Other", type: "short_text", variant: "signature", defaultTitle: "Please sign below", defaultDescription: "Draw your signature or type your full name.", Icon: PenTool },
  {
    id: "payment",
    label: "Payment",
    category: "Other",
    type: "multiple_choice",
    variant: "payment",
    subQuestions: [
      { type: "short_text", title: "Full name on order", required: true },
      { type: "email", title: "Email for receipt", required: true },
      {
        type: "multiple_choice",
        variant: "payment",
        title: "Select a demo package to continue",
        description: "Demo checkout step (no real charge is processed).",
        options: ["Starter Pass — $0 (Demo)", "Studio Pass — $29 (Demo)"],
        required: true,
      },
    ],
    Icon: CreditCard,
  },
  { id: "file-upload", label: "File Upload", category: "Other", type: "short_text", variant: "file_upload", defaultTitle: "Upload a supporting file", defaultDescription: "Choose a file from your device (filename saved with response).", Icon: Upload },
  {
    id: "scheduler",
    label: "Scheduler",
    category: "Other",
    type: "short_text",
    variant: "scheduler",
    subQuestions: [
      {
        type: "short_text",
        variant: "scheduler",
        title: "Pick a date and time slot",
        options: ["9:00 AM", "11:30 AM", "2:00 PM", "4:30 PM"],
        required: true,
      },
      {
        type: "email",
        title: "Your email for the calendar invite",
        required: true,
      },
    ],
    Icon: Clock,
  },

  // Structural elements
  { id: "welcome", label: "Welcome Screen", category: "Structural elements", special: "welcome", Icon: Lightbulb },
  { id: "partial-submit", label: "Partial Submit Point", category: "Structural elements", type: "short_text", variant: "statement", required: false, defaultTitle: "Section complete — your progress is saved", defaultDescription: "Click Continue to proceed to the next part.", Icon: Flag },
  { id: "statement", label: "Statement", category: "Structural elements", type: "short_text", variant: "statement", required: false, defaultTitle: "A quick note before the next section", defaultDescription: "Share any context or instructions here.", Icon: MessageSquare },
  {
    id: "question-group",
    label: "Question Group",
    category: "Structural elements",
    type: "short_text",
    variant: "question_group",
    defaultTitle: "Question Group",
    subQuestions: [
      { type: "short_text", title: "Question 1", placeholder: "Type your answer...", required: true },
      { type: "multiple_choice", title: "Question 2", options: ["Option A", "Option B", "Option C"], required: true },
      { type: "long_text", title: "Question 3", placeholder: "Additional details...", required: false },
    ],
    Icon: Layers,
  },
  { id: "ending", label: "End Screen", category: "Structural elements", special: "ending", Icon: Flag },
  { id: "redirect", label: "Redirect to URL", category: "Structural elements", type: "short_text", variant: "redirect", required: false, defaultTitle: "Continue to destination link", defaultDescription: "https://example.com", Icon: CornerUpRight },
];

export function parseImportedQuestionsText(rawText: string): QuestionItem[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  return lines.map((title, idx) => {
    const lower = title.toLowerCase();
    let type: QuestionType = "short_text";
    let options: string[] = [];

    if (lower.includes("email")) {
      type = "email";
    } else if (lower.includes("rate") || lower.includes("rating") || lower.includes("score") || lower.includes("1 to 5")) {
      type = "rating";
      options = ["1", "2", "3", "4", "5"];
    } else if (lower.includes("yes or no") || lower.includes("yes/no") || lower.startsWith("do you") || lower.startsWith("are you")) {
      type = "yes_no";
      options = ["Yes", "No"];
    } else if (lower.includes("date") || lower.includes("when")) {
      type = "date";
    } else if (lower.includes("how many") || lower.includes("budget") || lower.includes("age") || lower.includes("number")) {
      type = "number";
    } else if (lower.includes("describe") || lower.includes("feedback") || lower.includes("tell us")) {
      type = "long_text";
    }

    return {
      id: `q-imp-${Date.now()}-${idx}`,
      type,
      title,
      description: "",
      required: true,
      options,
      multipleSelection: false,
      randomize: false,
      otherOption: false,
      noneOption: false,
      verticalAlignment: true,
      mediaUrl: "",
    };
  });
}

const AI_TEMPLATES = [
  {
    id: "lead-qual",
    title: "Lead qualification form",
    description:
      "Qualify your leads with template-generated questions and conditional rules.",
    prompt:
      "Build a lead qualification form asking for company size, primary goal, timeline, and work email.",
    badge: null,
    Icon: ListOrdered,
  },
  {
    id: "product-rec",
    title: "Product recommendation quiz",
    description:
      "Boost sales by recommending products with template-generated questions.",
    prompt:
      "Create a product recommendation quiz for fitness apparel matching style preferences and experience level.",
    badge: "Match quiz",
    Icon: Tag,
  },
  {
    id: "personality",
    title: "Personality quiz",
    description:
      "Show different results based on answers with template-generated questions.",
    prompt:
      "Create a fun personality quiz to match respondents with their ideal workout persona.",
    badge: "Match quiz",
    Icon: Users,
  },
];

interface FormElementsModalProps {
  open: boolean;
  initialTab?: FormElementsTab;
  busy?: boolean;
  error?: string | null;
  onClose: () => void;
  onSelectElement: (payload: SelectedElementPayload) => Promise<void> | void;
  onImportQuestions: (questions: QuestionItem[]) => Promise<void> | void;
  onGenerateWithAI: (prompt: string) => Promise<void> | void;
}

export function FormElementsModal(props: FormElementsModalProps) {
  if (!props.open) return null;
  return <FormElementsModalInner key={props.initialTab || "elements"} {...props} />;
}

function FormElementsModalInner({
  open,
  initialTab = "elements",
  busy = false,
  error = null,
  onClose,
  onSelectElement,
  onImportQuestions,
  onGenerateWithAI,
}: FormElementsModalProps) {
  const [tab, setTab] = useState<FormElementsTab>(initialTab);
  const [search, setSearch] = useState("");
  const [importText, setImportText] = useState("");
  const [importedFromFile, setImportedFromFile] = useState<{
    fileName: string;
    questions: QuestionItem[];
    sourceText: string;
  } | null>(null);
  const [fileImporting, setFileImporting] = useState(false);
  const [fileImportError, setFileImportError] = useState<string | null>(null);
  const [dragOverImport, setDragOverImport] = useState(false);
  const [aiPrompt, setAiPrompt] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [pendingLabel, setPendingLabel] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  const busyRef = useRef(busy);

  useEffect(() => {
    onCloseRef.current = onClose;
    busyRef.current = busy;
  }, [onClose, busy]);

  const activePendingLabel = busy ? pendingLabel : null;

  useEffect(() => {
    if (!open) return;
    const prevFocus = document.activeElement as HTMLElement | null;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busyRef.current) {
        onCloseRef.current();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      prevFocus?.focus?.();
    };
  }, [open]);

  const filteredByCategory = useMemo(() => {
    const q = search.trim().toLowerCase();
    return ELEMENT_CATEGORIES.map((cat) => ({
      ...cat,
      items: FORM_ELEMENTS_REGISTRY.filter(
        (el) =>
          el.category === cat.name &&
          (!q || el.label.toLowerCase().includes(q) || cat.name.toLowerCase().includes(q))
      ),
    })).filter((cat) => cat.items.length > 0);
  }, [search]);

  if (!open) return null;

  const handleImportSubmit = async () => {
    if (
      importedFromFile &&
      importText.trim() === importedFromFile.sourceText.trim() &&
      importedFromFile.questions.length > 0
    ) {
      if (busy) return;
      await onImportQuestions(importedFromFile.questions);
      return;
    }
    const parsed = parseImportedQuestionsText(importText);
    if (parsed.length === 0 || busy) return;
    await onImportQuestions(parsed);
  };

  const handleFileUploadImport = async (file: File | undefined) => {
    if (!file) return;
    setFileImporting(true);
    setFileImportError(null);
    try {
      const res = await api.importQuestionsFromFile(file);
      setImportText(res.extractedText);
      setImportedFromFile({
        fileName: res.fileName,
        questions: res.questions,
        sourceText: res.extractedText,
      });
      setNotice(`Extracted ${res.questions.length} questions from ${res.fileName}`);
      window.setTimeout(() => setNotice(null), 3200);
    } catch (err) {
      setFileImportError(
        err instanceof Error ? err.message : "Failed to extract questions from file"
      );
    } finally {
      setFileImporting(false);
    }
  };

  const handleAiSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!aiPrompt.trim() || busy) return;
    await onGenerateWithAI(aiPrompt.trim());
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#191919]/45 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-label="Form elements"
      onClick={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <div
        ref={dialogRef}
        className="flex w-full max-w-[890px] max-h-[88vh] flex-col overflow-hidden rounded-[22px] border border-[#EAE8F2] bg-white text-[#29252B] shadow-[0_32px_90px_rgba(25,25,25,0.22)]"
      >
        {/* Top Tab Bar */}
        <div className="flex h-[54px] shrink-0 items-center justify-between border-b border-[#EAE8F2] bg-[#FAFAFC] px-4">
          <div className="flex h-full items-center gap-1.5">
            {(
              [
                { id: "elements", label: "Add form elements" },
                { id: "import", label: "Import questions" },
                { id: "ai", label: "Create with AI" },
              ] as const
            ).map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setTab(t.id);
                    setNotice(null);
                  }}
                  className={`relative flex h-full items-center px-3.5 text-[13.5px] transition-colors ${
                    active
                      ? "font-semibold text-[#6D28D9]"
                      : "font-medium text-[#66636A] hover:text-[#29252B]"
                  }`}
                >
                  <span
                    className={`rounded-[9px] px-3 py-1.5 transition-colors ${
                      active ? "bg-[#F3EEFF]" : "hover:bg-[#F3F2F6]"
                    }`}
                  >
                    {t.label}
                  </span>
                  {active && (
                    <span className="absolute bottom-0 left-3 right-3 h-[2.5px] rounded-full bg-[#6D28D9]" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            {busy && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F3EEFF] px-3 py-1 text-[11.5px] font-semibold text-[#6D28D9]">
                <Loader2 className="h-3 w-3 animate-spin" />
                {activePendingLabel ? `Adding ${activePendingLabel}…` : "Creating form…"}
              </span>
            )}
            <button
              type="button"
              onClick={() => !busy && onClose()}
              aria-label="Close modal"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#EAE8F2] bg-white text-[#66636A] transition-colors hover:bg-[#F3F2F6] hover:text-[#29252B]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Notice or error banner */}
        {(error || notice) && (
          <div
            className={`border-b px-5 py-2 text-[12px] ${
              error
                ? "border-red-200 bg-red-50 text-red-700"
                : "border-[#E5E5E5] bg-[#FAF6FE] text-[#5B21B6]"
            }`}
          >
            {error || notice}
          </div>
        )}

        {/* TAB 1: Add form elements */}
        {tab === "elements" && (
          <div className="flex flex-1 min-h-0 flex-col sm:flex-row overflow-y-auto p-6 gap-7">
            {/* Left Sidebar inside Elements tab */}
            <div className="w-full sm:w-[218px] shrink-0 space-y-5">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#888888]" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search form elements"
                  aria-label="Search form elements"
                  className="h-[36px] w-full rounded-[10px] border border-[#E6E2F0] bg-[#FAF8FF] pl-9 pr-3 text-[13px] placeholder:text-[#888888] focus:border-[#6D28D9] focus:bg-white focus:outline-none transition-colors"
                  autoFocus
                />
              </div>

              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#66636A] mb-2 px-1">
                  Recommended
                </p>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    onSelectElement({ label: "Welcome Screen", special: "welcome" })
                  }
                  className="flex w-full items-center gap-2.5 rounded-[9px] border border-transparent px-2.5 py-2 text-[13px] font-medium text-[#29252B] hover:border-[#E6E2F0] hover:bg-[#FAF8FF] transition-all"
                >
                  <span className="flex h-6 w-6 items-center justify-center rounded-[7px] bg-[#F1F1F3] text-[#555555]">
                    <Lightbulb className="h-3.5 w-3.5" />
                  </span>
                  <span>Welcome Screen</span>
                </button>
              </div>

              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#66636A] mb-2 px-1">
                  Connect to apps
                </p>
                <div className="space-y-1">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      onSelectElement({
                        label: "HubSpot Contact",
                        subQuestions: [
                          { type: "short_text", title: "First name", required: true },
                          { type: "short_text", title: "Last name", required: true },
                          { type: "email", title: "Work Email", required: true },
                          { type: "short_text", variant: "phone", title: "Phone number", required: false },
                          { type: "short_text", title: "Company", required: false },
                        ],
                      })
                    }
                    className="flex w-full items-center justify-between rounded-[9px] border border-transparent px-2.5 py-2 text-[13px] font-medium text-[#29252B] hover:border-[#E6E2F0] hover:bg-[#FAF8FF] transition-all disabled:opacity-60"
                  >
                    <span className="flex items-center gap-2.5">
                      <span className="flex h-6 w-6 items-center justify-center rounded-[7px] bg-[#FFF1EA] text-[10.5px] font-bold text-[#FF7A59]">
                        H
                      </span>
                      <span>HubSpot</span>
                    </span>
                    <span className="rounded-full bg-[#F4F3F8] px-2 py-0.5 text-[10px] font-semibold text-[#66636A]">
                      Demo
                    </span>
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      onSelectElement({
                        label: "Salesforce Lead",
                        subQuestions: [
                          { type: "short_text", title: "First name", required: true },
                          { type: "short_text", title: "Last name", required: true },
                          { type: "email", title: "Work Email", required: true },
                          { type: "short_text", variant: "phone", title: "Phone number", required: false },
                          { type: "short_text", title: "Company", required: false },
                        ],
                      })
                    }
                    className="flex w-full items-center justify-between rounded-[9px] border border-transparent px-2.5 py-2 text-[13px] font-medium text-[#29252B] hover:border-[#E6E2F0] hover:bg-[#FAF8FF] transition-all disabled:opacity-60"
                  >
                    <span className="flex items-center gap-2.5">
                      <span className="flex h-6 w-6 items-center justify-center rounded-[7px] bg-[#EAF6FF] text-[10.5px] font-bold text-[#00A1E0]">
                        S
                      </span>
                      <span>Salesforce</span>
                    </span>
                    <span className="rounded-full bg-[#F4F3F8] px-2 py-0.5 text-[10px] font-semibold text-[#66636A]">
                      Demo
                    </span>
                  </button>
                  <Link
                    href="/workspace/integrations"
                    onClick={onClose}
                    className="flex items-center gap-1.5 px-2.5 py-1.5 text-[12.5px] font-medium text-[#6D28D9] hover:text-[#5B21B6] transition-colors"
                  >
                    <span>Browse all apps</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>

            {/* Right Multi-column Categorized Question Grid */}
            <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-5 gap-y-6 content-start">
              {filteredByCategory.length === 0 ? (
                <p className="col-span-full py-12 text-center text-[13.5px] text-[#66636A]">
                  No form elements match &ldquo;{search}&rdquo;.
                </p>
              ) : (
                filteredByCategory.map((cat) => (
                  <div key={cat.name}>
                    <h3 className="mb-2.5 px-2 text-[11.5px] font-semibold uppercase tracking-wider text-[#66636A]">
                      {cat.name}
                    </h3>
                    <div className="space-y-1">
                      {cat.items.map((el) => {
                        const Icon = el.Icon;
                        return (
                          <button
                            key={el.id}
                            type="button"
                            disabled={busy}
                            onClick={() => {
                              setPendingLabel(el.label);
                              onSelectElement({
                                type: el.type,
                                label: el.label,
                                variant: el.variant,
                                defaultTitle: el.defaultTitle,
                                defaultDescription: el.defaultDescription,
                                defaultOptions: el.defaultOptions,
                                required: el.required,
                                multipleSelection: el.multipleSelection,
                                subQuestions: el.subQuestions,
                                special: el.special,
                              });
                            }}
                            className="group flex w-full items-center justify-between rounded-[10px] border border-transparent px-2 py-1.5 text-left text-[13px] font-medium text-[#29252B] transition-all hover:border-[#E6E2F0] hover:bg-[#FAF8FF] hover:shadow-[0_2px_8px_rgba(109,40,217,0.06)] disabled:opacity-60"
                          >
                            <span className="flex items-center gap-2.5 min-w-0">
                              <span
                                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] transition-transform group-hover:scale-105"
                                style={{
                                  backgroundColor: cat.badgeBg,
                                  color: cat.badgeColor,
                                }}
                              >
                                <Icon className="h-3.5 w-3.5" />
                              </span>
                              <span className="truncate">{el.label}</span>
                            </span>
                            <span className="opacity-0 group-hover:opacity-100 text-[12px] font-semibold text-[#6D28D9] transition-opacity pl-1">
                              +
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 2: Import questions (Screenshots 1 & 4) */}
        {tab === "import" && (
          <div className="flex flex-1 flex-col justify-between min-h-[470px]">
            <div className="flex flex-col sm:flex-row gap-6 p-6">
              <div className="flex-1">
                <p className="text-[12.5px] font-medium text-[#66636A]">
                  Form questions
                </p>
                <p className="mt-1 text-[13px] font-medium text-[#29252B]">
                  Upload a file (CSV, PDF, DOC, DOCX, TXT, JSON) or paste your questions below.
                </p>

                {/* File Upload Dropzone for Auto-Extraction */}
                <label
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOverImport(true);
                  }}
                  onDragLeave={() => setDragOverImport(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOverImport(false);
                    void handleFileUploadImport(e.dataTransfer.files?.[0]);
                  }}
                  className={`mt-3 flex cursor-pointer items-center justify-between gap-3 rounded-[10px] border-2 border-dashed px-4 py-3 transition-all ${
                    dragOverImport
                      ? "border-[#7C3AED] bg-[#F5EEFD]"
                      : "border-[#DDD6FE] bg-[#FAF8FF] hover:border-[#8F43EE] hover:bg-[#F5EEFD]/60"
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#EDE9FE] text-[#6D28D9]">
                      {fileImporting ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Upload className="h-4 w-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[12.5px] font-semibold text-[#29252B]">
                        {fileImporting
                          ? "Extracting questions from file..."
                          : importedFromFile
                          ? `${importedFromFile.fileName} · ${importedFromFile.questions.length} questions detected`
                          : "Upload CSV, PDF, DOC, DOCX, TXT, or JSON to auto-create form"}
                      </p>
                      <p className="text-[11px] text-[#66636A]">
                        Automatically detects question types, options &amp; required fields (max 5 MB)
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-[7px] border border-[#D8B4FE] bg-white px-2.5 py-1 text-[11.5px] font-semibold text-[#6D28D9]">
                    Browse file
                  </span>
                  <input
                    type="file"
                    accept=".csv,.pdf,.doc,.docx,.txt,.md,.json,text/csv,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,application/json"
                    disabled={fileImporting}
                    className="sr-only"
                    onChange={(e) => {
                      void handleFileUploadImport(e.target.files?.[0]);
                      e.target.value = "";
                    }}
                  />
                </label>

                {fileImportError && (
                  <p className="mt-2 rounded-[7px] bg-rose-50 px-3 py-1.5 text-[12px] text-rose-700 border border-rose-200">
                    {fileImportError}
                  </p>
                )}

                {importedFromFile && (
                  <div className="mt-2 flex items-center justify-between rounded-[7px] bg-[#EFF8F7] border border-[#C6E3DF] px-3 py-1.5 text-[12px] text-[#1F7A70]">
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Extracted {importedFromFile.questions.length} structured questions from{" "}
                      <strong className="font-semibold">{importedFromFile.fileName}</strong>
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px]">
                      <FileText className="h-3 w-3" /> Ready to import
                    </span>
                  </div>
                )}

                <textarea
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  placeholder={"What is your full name?\nWhere should we email your receipt?\nHow would you rate our onboarding from 1 to 5?"}
                  aria-label="Form questions to import"
                  className="mt-3 h-[210px] w-full resize-none rounded-[8px] border border-[#E5E5E5] bg-white p-3.5 text-[13px] leading-[1.6] text-[#29252B] placeholder:text-[#A19FA6] focus:border-[#D4D4D8] focus:outline-none"
                  autoFocus
                />
              </div>

              <div className="w-full sm:w-[215px] shrink-0 pt-6">
                <div className="rounded-[8px] border border-[#B8D8F8] bg-[#F5FAFF] p-4 text-[12px] leading-[18px] text-[#3B4252]">
                  <Info className="h-4 w-4 text-[#2563EB] mb-2" />
                  <ul className="list-disc pl-4 space-y-2">
                    <li>Paste or type your questions in the text field</li>
                    <li>
                      Or try Create with AI to build your form from a
                      description
                    </li>
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => setTab("ai")}
                  className="mt-3 w-full rounded-[8px] border border-[#E5E5E5] bg-white py-2 text-[12.5px] font-medium text-[#29252B] hover:bg-[#FAFAFA]"
                >
                  Create with AI
                </button>
              </div>
            </div>

            <div className="flex items-center justify-end border-t border-[#EFEFEF] bg-[#FAFAFA] px-6 py-3.5">
              <button
                type="button"
                disabled={!importText.trim() || busy}
                onClick={handleImportSubmit}
                className="inline-flex items-center gap-2 rounded-[8px] bg-[#3B323F] px-4 py-2 text-[12.5px] font-medium text-white transition-colors hover:bg-[#29252B] disabled:bg-[#EBEBEC] disabled:text-[#A19FA6]"
              >
                {busy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Import questions</span>
              </button>
            </div>
          </div>
        )}

        {/* TAB 3: Create with AI (Screenshots 2 & 3) */}
        {tab === "ai" && (
          <div className="flex-1 overflow-y-auto px-10 py-8">
            <div className="mx-auto max-w-[680px]">
              {/* Top 2-col row */}
              <div className="grid grid-cols-1 sm:grid-cols-[210px_1fr] gap-6 items-center">
                <div>
                  <p className="text-[12px] font-medium text-[#66636A]">
                    Formfield AI
                  </p>
                  <h2 className="mt-1 text-[19px] font-normal leading-[25px] text-[#29252B]">
                    What would you like to create?
                  </h2>
                  <p className="mt-2 text-[11px] text-[#888888]">
                    Template-based demo generator
                  </p>
                </div>

                <form
                  onSubmit={handleAiSubmit}
                  className="flex h-[132px] flex-col justify-between rounded-[12px] border-[1.5px] border-[#9B51E0] bg-white p-3.5 shadow-[0_0_0_4px_rgba(155,81,224,0.12)]"
                >
                  <textarea
                    value={aiPrompt}
                    onChange={(e) => setAiPrompt(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        handleAiSubmit();
                      }
                    }}
                    placeholder="Create and edit..."
                    aria-label="Describe the form you want to create"
                    className="w-full flex-1 resize-none bg-transparent text-[13px] text-[#29252B] placeholder:text-[#8E8A94] focus:outline-none"
                    autoFocus
                  />
                  <div className="flex items-center justify-between text-[#66636A]">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setAiPrompt("Build a lead generation form for my business, FitCo")
                        }
                        title="Insert sample prompt"
                        className="rounded p-1 hover:bg-[#F5F5F7]"
                      >
                        <Mic className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setAiPrompt("Create a customer satisfaction feedback survey")
                        }
                        title="Insert feedback prompt"
                        className="rounded p-1 hover:bg-[#F5F5F7]"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                      <MoreHorizontal className="h-3.5 w-3.5 opacity-60" />
                    </div>
                    <button
                      type="submit"
                      disabled={!aiPrompt.trim() || busy}
                      aria-label="Generate form"
                      className="inline-flex h-7 w-7 items-center justify-center rounded-[7px] bg-[#3B323F] text-white transition-opacity hover:bg-[#29252B] disabled:bg-[#F1F1F3] disabled:text-[#A19FA6]"
                    >
                      {busy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Send className="h-3.5 w-3.5" />
                      )}
                    </button>
                  </div>
                </form>
              </div>

              <hr className="my-6 border-[#EFEFEF]" />

              {/* 3 Stacked AI Template Cards */}
              <div className="space-y-2.5">
                {AI_TEMPLATES.map((tpl) => {
                  const Icon = tpl.Icon;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      disabled={busy}
                      onClick={() => onGenerateWithAI(tpl.prompt)}
                      className="flex w-full items-center gap-3.5 rounded-[10px] border border-[#E8E8EC] bg-white px-4 py-3 text-left transition-colors hover:border-[#C8A8E9] hover:bg-[#FAF8FD] disabled:opacity-60"
                    >
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] bg-[#EDF5FF] text-[#2563EB]">
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="text-[13px] font-medium text-[#29252B]">
                            {tpl.title}
                          </span>
                          {tpl.badge && (
                            <span className="rounded bg-[#EBF3FE] px-2 py-0.5 text-[10.5px] font-medium text-[#2563EB]">
                              {tpl.badge}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-[12px] text-[#66636A]">
                          {tpl.description}
                        </p>
                      </div>
                      <Sparkles className="h-4 w-4 shrink-0 text-[#A675BD] opacity-0 group-hover:opacity-100" />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
