"use client";

import React, { useEffect, useRef } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Trash2, Star, Calendar, Clock, Upload, PenTool, ChevronDown } from "lucide-react";
import {
  EndingScreen,
  FormTheme,
  QuestionItem,
  WelcomeScreen,
} from "@/lib/api";
import { EditorSelection } from "./LeftPagesPanel";
import { getFormStrings } from "@/lib/formI18n";

interface CentralCanvasProps {
  device: "desktop" | "mobile";
  theme: FormTheme;
  questions: QuestionItem[];
  selection: EditorSelection;
  welcome: WelcomeScreen;
  ending: EndingScreen;
  responseCount?: number;
  onUpdateQuestion: (id: string, patch: Partial<QuestionItem>) => void;
  onSelectQuestion?: (id: string) => void;
  onUpdateChild?: (parentId: string, childId: string, patch: Partial<QuestionItem>) => void;
  onSelectChild?: (childId: string) => void;
  onUpdateWelcome: (patch: Partial<WelcomeScreen>) => void;
  onUpdateEnding: (patch: Partial<EndingScreen>) => void;
}

const COUNTRY_CODES = [
  { code: "+1", label: "🇺🇸 +1" },
  { code: "+44", label: "🇬🇧 +44" },
  { code: "+91", label: "🇮🇳 +91" },
  { code: "+61", label: "🇦🇺 +61" },
  { code: "+1-CA", label: "🇨🇦 +1" },
];

export function CentralCanvas({
  device,
  theme,
  questions,
  selection,
  welcome,
  ending,
  responseCount = 0,
  onUpdateQuestion,
  onSelectQuestion,
  onUpdateChild,
  onSelectChild,
  onUpdateWelcome,
  onUpdateEnding,
}: CentralCanvasProps) {
  const reducedMotion = useReducedMotion();
  const childRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const stageKey =
    selection.kind === "question" ? `q-${selection.id}` : selection.kind;
  const selectedChildId =
    selection.kind === "question" ? selection.childId : undefined;

  useEffect(() => {
    if (selectedChildId && childRefs.current[selectedChildId]) {
      childRefs.current[selectedChildId]?.scrollIntoView({
        block: "nearest",
        behavior: "smooth",
      });
    }
  }, [selectedChildId]);
  const qIndex =
    selection.kind === "question"
      ? questions.findIndex((q) => q.id === selection.id)
      : -1;
  const activeQ = qIndex >= 0 ? questions[qIndex] : null;

  const canvasBg = theme.background || "#FFFFFF";
  const textColor = theme.textColor || "#29252B";
  const accentColor = theme.accentColor || "#3C323F";
  const btnTextColor = theme.buttonTextColor || "#FFFFFF";
  const layoutMode = theme.layoutMode || "universal";
  const t = getFormStrings(theme.language);

  return (
    <div className="flex-1 flex items-center justify-center p-4 overflow-auto">
      <div
        data-form-canvas="true"
        style={{
          backgroundColor: canvasBg,
          color: textColor,
          fontFamily:
            !theme.fontFamily ||
            theme.fontFamily === "Plus Jakarta Sans" ||
            theme.fontFamily === "Inter"
              ? "var(--font-inter), system-ui, -apple-system, sans-serif"
              : theme.fontFamily,
          backgroundImage: theme.backgroundImage
            ? `url(${theme.backgroundImage})`
            : canvasBg.toUpperCase() === "#FFFFFF"
              ? "radial-gradient(circle at 92% 10%, rgba(216,180,254,0.28) 0%, rgba(255,255,255,0) 42%), radial-gradient(circle at 8% 92%, rgba(233,213,255,0.28) 0%, rgba(255,255,255,0) 40%)"
              : undefined,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
        className={`relative border border-[#EAE8F2] rounded-[20px] shadow-[0_12px_40px_rgba(109,40,217,0.08)] transition-all duration-200 flex overflow-y-auto ${
          layoutMode === "classic"
            ? "items-start justify-center"
            : layoutMode === "card"
            ? "items-center justify-center p-4 sm:p-8"
            : "items-center justify-start"
        } ${
          device === "mobile"
            ? "w-[360px] h-[558px]"
            : "w-full max-w-[992px] aspect-[16/9] max-h-[558px]"
        }`}
      >
        {layoutMode === "classic" && selection.kind === "question" ? (
          <div className="w-full max-w-[640px] px-6 py-7 space-y-4">
            <div className="flex items-center justify-between border-b border-current/15 pb-3">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-current/20 px-2.5 py-0.5 text-[11px] font-medium opacity-80">
                Classic mode · All questions on one page
              </span>
              <span className="text-[11px] opacity-65">
                {questions.length} {questions.length === 1 ? "question" : "questions"}
              </span>
            </div>
            {questions.map((qItem, idx) => {
              const isSelected = qItem.id === activeQ?.id;
              return (
                <div
                  key={qItem.id}
                  onClick={() => onSelectQuestion?.(qItem.id)}
                  className={`cursor-pointer rounded-[12px] border p-4 transition-all ${
                    isSelected
                      ? "border-current/45 bg-current/[0.06] shadow-sm"
                      : "border-current/15 bg-current/[0.02] hover:border-current/30"
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    <span
                      style={{ backgroundColor: accentColor, color: btnTextColor }}
                      className="mt-0.5 inline-flex h-[20px] min-w-[20px] items-center justify-center rounded-[4px] px-1 text-[11px] font-semibold shrink-0"
                    >
                      {idx + 1}
                    </span>
                    <div className="flex-1 min-w-0">
                      <input
                        type="text"
                        value={qItem.title}
                        onChange={(e) => onUpdateQuestion(qItem.id, { title: e.target.value })}
                        placeholder="Type your question here..."
                        className="w-full bg-transparent text-[15.5px] font-semibold tracking-[-0.015em] focus:outline-none placeholder:opacity-50"
                      />
                      {qItem.description && (
                        <p className="mt-0.5 text-[12px] italic opacity-75">{qItem.description}</p>
                      )}
                      <div className="mt-2.5 border-b border-current/25 pb-1 text-[12.5px] opacity-55">
                        {qItem.options?.length
                          ? qItem.options.slice(0, 4).join(" · ")
                          : qItem.placeholder || "Respondent answer field..."}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
        <AnimatePresence mode="wait">
          <motion.div
            key={`${layoutMode}-${stageKey}`}
            initial={reducedMotion ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? undefined : { opacity: 0, y: -8 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            className={
              layoutMode === "card"
                ? `w-full max-w-[600px] rounded-[18px] border border-current/15 bg-current/[0.05] px-7 py-8 shadow-xl backdrop-blur-sm ${
                    selection.kind === "welcome" ? "text-center" : "text-left"
                  }`
                : `w-full py-10 ${
                    selection.kind === "welcome"
                      ? "px-8 text-center"
                      : "pl-8 pr-8 sm:pl-[175px] sm:pr-14 text-left"
                  }`
            }
          >
          {layoutMode === "card" && selection.kind === "question" && activeQ && (
            <div className="mb-4 flex items-center justify-between text-[11px] opacity-70">
              <span className="rounded-full border border-current/20 px-2.5 py-0.5 font-medium">
                Card mode · {qIndex + 1} of {questions.length}
              </span>
            </div>
          )}
          {/* Welcome Screen Editor */}
          {selection.kind === "welcome" && (
            <div className="mx-auto max-w-[540px] space-y-3 text-center">
              {welcome.imageUrl && (
                <div className="mb-3 flex justify-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={welcome.imageUrl}
                    alt="Welcome media"
                    className="max-h-36 rounded-[8px] object-cover border border-black/10"
                  />
                </div>
              )}
              <input
                type="text"
                value={welcome.title}
                onChange={(e) => onUpdateWelcome({ title: e.target.value })}
                placeholder="Say hi! Recall information with @"
                aria-label="Welcome heading"
                className="w-full bg-transparent text-center text-[24px] font-normal leading-[1.3] focus:outline-none placeholder:italic placeholder:text-[#6B6B70]"
              />
              <input
                type="text"
                value={welcome.description}
                onChange={(e) =>
                  onUpdateWelcome({ description: e.target.value })
                }
                placeholder="Description (optional)"
                aria-label="Welcome description"
                className="w-full bg-transparent text-center text-[15px] italic opacity-75 focus:outline-none placeholder:italic placeholder:text-[#6B6B70]"
              />
              <div className="pt-3 flex flex-col items-center gap-2.5">
                <button
                  type="button"
                  className="rounded-[8px] px-5 py-2.5 text-[14px] font-medium shadow-2xs"
                  style={{
                    backgroundColor: accentColor,
                    color: btnTextColor,
                  }}
                >
                  {welcome.buttonText || t.start}
                </button>
                {(welcome.showTimeToComplete !== false || welcome.showSubmissions) && (
                  <div className="flex items-center justify-center gap-3 text-[11.5px] opacity-65">
                    {welcome.showTimeToComplete !== false && (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        <span>
                          {questions.length > 0
                            ? `Takes ${Math.max(1, Math.ceil(questions.length * 0.5))} min`
                            : "Takes X minutes"}
                        </span>
                      </span>
                    )}
                    {welcome.showSubmissions && (
                      <span>{responseCount} submissions</span>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Ending Screen Editor */}
          {selection.kind === "ending" && (
            <div className="space-y-4 max-w-[540px]">
              <span className="inline-block rounded bg-[#E5F4F2] px-2 py-0.5 text-[11px] font-medium text-[#1F7A70]">
                Ending Screen A
              </span>
              <input
                type="text"
                value={ending.title}
                onChange={(e) => onUpdateEnding({ title: e.target.value })}
                placeholder="Thank you message..."
                className="w-full bg-transparent text-[26px] font-normal leading-[1.25] focus:outline-none placeholder:italic placeholder:opacity-50"
              />
              <input
                type="text"
                value={ending.description}
                onChange={(e) =>
                  onUpdateEnding({ description: e.target.value })
                }
                placeholder="Subtext (optional)"
                className="w-full bg-transparent text-[16px] opacity-75 focus:outline-none placeholder:italic"
              />
              <div className="pt-2">
                <input
                  type="text"
                  value={ending.buttonText}
                  onChange={(e) =>
                    onUpdateEnding({ buttonText: e.target.value })
                  }
                  placeholder="Button label"
                  className="rounded-[8px] px-5 py-2.5 text-[14px] font-medium focus:outline-none"
                  style={{
                    backgroundColor: accentColor,
                    color: btnTextColor,
                  }}
                />
              </div>
            </div>
          )}

          {/* Question Editor */}
          {activeQ && (
            <div className="space-y-4">
              {/* Top Progress Header inside Canvas */}
              {layoutMode !== "classic" && questions.length > 0 && (
                <div className="flex items-center justify-between gap-4 pb-3">
                  <div className="space-y-1.5">
                    <span className="block text-[11.5px] font-semibold opacity-65">
                      {qIndex + 1} {t.of} {questions.length}
                    </span>
                    <div className="h-1.5 w-28 overflow-hidden rounded-full bg-[#EDE9FE]">
                      <div
                        className="h-full rounded-full bg-[#6D28D9] transition-all duration-300"
                        style={{
                          width: `${Math.round(((qIndex + 1) / questions.length) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                  <span className="rounded-full bg-[#F3EEFF] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#6D28D9]">
                    {Math.round(((qIndex + 1) / questions.length) * 100)}%
                  </span>
                </div>
              )}

              {/* Optional Question Media Preview */}
              {activeQ.mediaUrl && (
                <div className="mb-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={activeQ.mediaUrl}
                    alt="Question attachment"
                    className="max-h-36 rounded-[8px] object-cover border border-black/10"
                  />
                </div>
              )}

              {/* Question Number Badge + Inline Editable Title & Description */}
              <div className="flex items-start gap-2.5">
                <span className="mt-1.5 inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-[6px] bg-[#6D28D9] px-1.5 text-[11.5px] font-semibold text-white shrink-0 shadow-2xs">
                  {qIndex + 1}
                </span>

                <div className="flex-1 min-w-0">
                  <input
                    type="text"
                    value={activeQ.title}
                    onChange={(e) =>
                      onUpdateQuestion(activeQ.id, { title: e.target.value })
                    }
                    placeholder="Your question here. Recall information with @"
                    aria-label="Question title"
                    className="w-full bg-transparent text-[24px] sm:text-[26px] font-semibold tracking-[-0.025em] leading-[1.28] focus:outline-none placeholder:font-normal placeholder:italic placeholder:text-[#6B6B70]"
                  />

                  <input
                    type="text"
                    value={activeQ.description}
                    onChange={(e) =>
                      onUpdateQuestion(activeQ.id, {
                        description: e.target.value,
                      })
                    }
                    placeholder="Description (optional)"
                    aria-label="Question description"
                    className="mt-1.5 w-full bg-transparent text-[15px] font-normal leading-[1.5] focus:outline-none placeholder:italic placeholder:text-[#6B6B70] opacity-80"
                  />

                  {/* Clickable @ Recall Pills for previous questions/fields */}
                  {qIndex > 0 && (
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] opacity-55">Recall:</span>
                      {questions
                        .slice(0, qIndex)
                        .flatMap((prevQ) =>
                          prevQ.children && prevQ.children.length > 0
                            ? prevQ.children
                            : [prevQ]
                        )
                        .filter((f) => f.title.trim())
                        .slice(0, 6)
                        .map((field) => (
                          <button
                            key={field.id}
                            type="button"
                            onClick={() => {
                              const token = `@${field.title.trim()}`;
                              const nextTitle = activeQ.title
                                ? `${activeQ.title.trimEnd()} ${token}`
                                : token;
                              onUpdateQuestion(activeQ.id, { title: nextTitle });
                            }}
                            className="rounded-full border border-current/20 bg-current/[0.04] px-2 py-0.5 text-[11px] opacity-75 hover:opacity-100 hover:bg-current/10 transition-colors"
                          >
                            @{field.title.trim()}
                          </button>
                        ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Type-Specific Inline Answer Controls */}
              <div className="pl-7 pt-5">
                {/* Grouped Nested Children (Contact Info, Address, Question Group) */}
                {activeQ.children && activeQ.children.length > 0 ? (
                  <div className="max-w-[440px] space-y-5">
                    {activeQ.children.map((child, cIdx) => {
                      const isMuted = Boolean(selectedChildId && selectedChildId !== child.id);
                      const isSelectedChild = selectedChildId === child.id;
                      const defaultPh =
                        child.type === "email"
                          ? "name@example.com"
                          : child.variant === "phone"
                          ? "(201) 555-0123"
                          : "Type your answer here...";
                      const shownPlaceholder =
                        child.placeholder?.trim() || defaultPh;

                      return (
                        <div
                          key={child.id}
                          ref={(el) => {
                            childRefs.current[child.id] = el;
                          }}
                          onClick={() => onSelectChild?.(child.id)}
                          className={`rounded-[8px] px-2 py-1.5 -mx-2 cursor-pointer transition-opacity duration-150 ${
                            isMuted
                              ? "opacity-40 hover:opacity-75"
                              : "opacity-100"
                          } ${isSelectedChild ? "bg-black/[0.025]" : ""}`}
                        >
                          <div className="flex items-center gap-1.5 mb-1">
                            <input
                              type="text"
                              value={child.title}
                              onChange={(e) =>
                                onUpdateChild?.(activeQ.id, child.id, {
                                  title: e.target.value,
                                })
                              }
                              onClick={(e) => {
                                e.stopPropagation();
                                onSelectChild?.(child.id);
                              }}
                              placeholder={`Field ${cIdx + 1}`}
                              aria-label={`Field ${cIdx + 1} label`}
                              className="bg-transparent text-[14px] font-medium text-[#0445AF] focus:outline-none min-w-0 flex-1"
                            />
                            {child.required && (
                              <span className="text-[12px] text-[#0445AF]">*</span>
                            )}
                          </div>

                          {child.type === "multiple_choice" &&
                          child.variant === "dropdown" ? (
                            <div className="flex items-center justify-between border-b border-current/25 pb-2 text-[15px] opacity-60">
                              <span>{child.options?.[0] || "Select an option..."}</span>
                              <ChevronDown className="h-4 w-4" />
                            </div>
                          ) : child.variant === "phone" ? (
                            <div className="flex items-center gap-2 border-b border-current/25 pb-2">
                              <select
                                value={child.countryCode || "+1"}
                                onChange={(e) =>
                                  onUpdateChild?.(activeQ.id, child.id, {
                                    countryCode: e.target.value,
                                  })
                                }
                                onClick={(e) => e.stopPropagation()}
                                aria-label="Country code"
                                className="bg-transparent text-[13px] font-medium opacity-75 focus:outline-none"
                              >
                                {COUNTRY_CODES.map((c) => (
                                  <option key={c.code} value={c.code}>
                                    {c.label}
                                  </option>
                                ))}
                              </select>
                              <span className="text-[16px] opacity-45">
                                {shownPlaceholder}
                              </span>
                            </div>
                          ) : (
                            <div className="border-b border-current/25 pb-2 text-[16px] opacity-45">
                              {shownPlaceholder}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <>
                    {(activeQ.type === "multiple_choice" ||
                      activeQ.type === "yes_no") &&
                      activeQ.variant === "dropdown" && (
                        <div className="max-w-sm flex items-center justify-between rounded-[8px] border border-current/25 px-3.5 py-2.5 text-[15px] opacity-65">
                          <span>Select an option ({activeQ.options.length} choices)</span>
                          <ChevronDown className="h-4 w-4" />
                        </div>
                      )}

                    {(activeQ.type === "multiple_choice" ||
                      activeQ.type === "yes_no") &&
                      activeQ.variant === "matrix" && (
                        <div className="max-w-md rounded-[8px] border border-current/20 p-3 text-[13px]">
                          <div className="grid grid-cols-4 gap-2 border-b border-current/15 pb-1.5 font-medium opacity-75">
                            <span>Row</span>
                            {(activeQ.columns?.length ? activeQ.columns : ["Poor", "Good", "Great"]).map((c) => (
                              <span key={c} className="text-center">{c}</span>
                            ))}
                          </div>
                          {activeQ.options.map((r) => (
                            <div key={r} className="grid grid-cols-4 gap-2 py-1.5 border-b border-current/10 last:border-b-0">
                              <span>{r}</span>
                              {(activeQ.columns?.length ? activeQ.columns : ["Poor", "Good", "Great"]).map((c) => (
                                <span key={c} className="flex justify-center">
                                  <span className="h-3.5 w-3.5 rounded-full border border-current/40" />
                                </span>
                              ))}
                            </div>
                          ))}
                        </div>
                      )}

                    {(activeQ.type === "multiple_choice" ||
                      activeQ.type === "yes_no") &&
                      activeQ.variant !== "dropdown" &&
                      activeQ.variant !== "matrix" && (
                      <div>
                        <div
                          className={
                            activeQ.verticalAlignment !== false
                              ? "space-y-[5px]"
                              : "flex flex-wrap gap-[5px]"
                          }
                        >
                          {activeQ.options.map((opt, idx) => {
                            const letter = String.fromCharCode(65 + idx);
                            return (
                              <div
                                key={idx}
                                className="group flex h-[41px] w-[230px] items-center gap-2.5 rounded-[8px] border border-[#C5D1EB] bg-[#EEF2FA] px-2.5 text-[#0445AF]"
                              >
                                <span className="inline-flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-[4px] border border-[#9BB0DE] bg-white text-[11px] font-semibold text-[#0445AF]">
                                  {letter}
                                </span>
                                <input
                                  type="text"
                                  value={opt}
                                  onChange={(e) => {
                                    const next = activeQ.options.map((o, i) =>
                                      i === idx ? e.target.value : o
                                    );
                                    onUpdateQuestion(activeQ.id, { options: next });
                                  }}
                                  className="flex-1 min-w-0 bg-transparent text-[16px] font-normal text-[#0445AF] focus:outline-none"
                                />
                                {activeQ.type === "multiple_choice" &&
                                  activeQ.options.length > 1 && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const next = activeQ.options.filter(
                                          (_, i) => i !== idx
                                        );
                                        onUpdateQuestion(activeQ.id, {
                                          options: next,
                                        });
                                      }}
                                      aria-label="Remove choice"
                                      className="opacity-0 group-hover:opacity-100 text-[#0445AF]/60 hover:text-rose-600"
                                    >
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  )}
                              </div>
                            );
                          })}
                        </div>

                        {activeQ.otherOption && (
                          <div className="mt-[5px] flex h-[41px] w-[230px] items-center rounded-[8px] border border-dashed border-[#C5D1EB] bg-[#EEF2FA]/50 px-3 text-[14px] text-[#0445AF]/80">
                            Other
                          </div>
                        )}
                        {activeQ.noneOption && (
                          <div className="mt-[5px] flex h-[41px] w-[230px] items-center rounded-[8px] border border-dashed border-[#C5D1EB] bg-[#EEF2FA]/50 px-3 text-[14px] text-[#0445AF]/80">
                            None of the above
                          </div>
                        )}

                        {activeQ.type === "multiple_choice" && (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateQuestion(activeQ.id, {
                                options: [
                                  ...activeQ.options,
                                  `Choice ${activeQ.options.length + 1}`,
                                ],
                              })
                            }
                            className={`mt-[30px] inline-block text-[13.5px] font-normal underline underline-offset-2 hover:opacity-80 ${
                              canvasBg.toLowerCase() === "#ffffff" ||
                              canvasBg.toLowerCase() === "#faf9fb"
                                ? "text-[#0445AF]"
                                : "text-current opacity-90"
                            }`}
                          >
                            Add choice
                          </button>
                        )}
                      </div>
                    )}

                    {activeQ.type === "short_text" &&
                      activeQ.variant === "signature" && (
                        <div className="max-w-sm rounded-[10px] border border-current/25 bg-current/[0.03] px-4 py-6 text-center text-[13px] opacity-65">
                          <PenTool className="mx-auto mb-1.5 h-5 w-5" />
                          <span>Signature pad</span>
                        </div>
                      )}

                    {activeQ.type === "short_text" &&
                      activeQ.variant === "file_upload" && (
                        <div className="max-w-sm rounded-[10px] border-2 border-dashed border-current/25 px-4 py-6 text-center text-[13px] opacity-65">
                          <Upload className="mx-auto mb-1.5 h-5 w-5" />
                          <span>Upload a file</span>
                        </div>
                      )}

                    {activeQ.type === "short_text" &&
                      activeQ.variant !== "signature" &&
                      activeQ.variant !== "file_upload" &&
                      activeQ.variant !== "statement" &&
                      activeQ.variant !== "redirect" && (
                        <div className="max-w-sm border-b border-current/25 pb-2 text-[16px] opacity-45">
                          {activeQ.placeholder?.trim() ||
                            (activeQ.variant === "phone"
                              ? "(201) 555-0123"
                              : activeQ.variant === "website"
                              ? "https://example.com"
                              : t.typeAnswer)}
                        </div>
                      )}

                    {activeQ.type === "long_text" && (
                      <div className="max-w-md rounded-[8px] border border-current/20 p-3 text-[15px] opacity-45 min-h-[72px]">
                        {activeQ.placeholder?.trim() || t.longAnswer}
                      </div>
                    )}

                    {activeQ.type === "email" && (
                      <div className="max-w-sm border-b border-current/25 pb-2 text-[16px] opacity-45">
                        {activeQ.placeholder?.trim() || "name@example.com"}
                      </div>
                    )}

                    {activeQ.type === "number" && (
                      <div className="max-w-[180px] border-b border-current/25 pb-2 text-[16px] opacity-45">
                        {activeQ.placeholder?.trim() || "0"}
                      </div>
                    )}

                    {activeQ.type === "date" && (
                      <div className="inline-flex items-center gap-2 border-b border-current/25 pb-2 text-[16px] opacity-55">
                        <Calendar className="h-4 w-4" />
                        <span>MM / DD / YYYY</span>
                      </div>
                    )}

                    {activeQ.type === "rating" && activeQ.variant === "nps" && (
                      <div className="max-w-lg">
                        <div className="grid grid-cols-11 gap-1">
                          {Array.from({ length: 11 }, (_, n) => (
                            <span
                              key={n}
                              className="inline-flex h-9 items-center justify-center rounded-[6px] border border-current/20 text-[12px] opacity-70"
                            >
                              {n}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {activeQ.type === "rating" &&
                      activeQ.variant === "opinion_scale" && (
                        <div className="max-w-md">
                          <div className="flex items-center gap-1.5">
                            {Array.from(
                              {
                                length: Math.max(
                                  2,
                                  (activeQ.scaleMax ?? 7) - (activeQ.scaleMin ?? 1) + 1
                                ),
                              },
                              (_, idx) => (activeQ.scaleMin ?? 1) + idx
                            ).map((n) => (
                              <span
                                key={n}
                                className="inline-flex h-9 flex-1 items-center justify-center rounded-[6px] border border-current/20 text-[12px] opacity-70"
                              >
                                {n}
                              </span>
                            ))}
                          </div>
                          {(activeQ.leftLabel || activeQ.rightLabel) && (
                            <div className="mt-1.5 flex justify-between text-[11px] opacity-55">
                              <span>{activeQ.leftLabel}</span>
                              <span>{activeQ.rightLabel}</span>
                            </div>
                          )}
                        </div>
                      )}

                    {activeQ.type === "rating" &&
                      activeQ.variant !== "nps" &&
                      activeQ.variant !== "opinion_scale" && (
                        <div className="flex items-center gap-2">
                          {[1, 2, 3, 4, 5].map((n) => (
                            <span
                              key={n}
                              className="inline-flex h-10 w-10 items-center justify-center rounded-[7px] border border-current/20 text-[13px] opacity-70"
                            >
                              <Star className="h-4 w-4" />
                            </span>
                          ))}
                        </div>
                      )}
                  </>
                )}
              </div>
            </div>
          )}
          </motion.div>
        </AnimatePresence>
        )}
      </div>
    </div>
  );
}
