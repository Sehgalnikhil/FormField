"use client";

import React from "react";
import { Trash2, Star, Calendar } from "lucide-react";
import {
  EndingScreen,
  FormTheme,
  QuestionItem,
  WelcomeScreen,
} from "@/lib/api";
import { EditorSelection } from "./LeftPagesPanel";

interface CentralCanvasProps {
  device: "desktop" | "mobile";
  theme: FormTheme;
  questions: QuestionItem[];
  selection: EditorSelection;
  welcome: WelcomeScreen;
  ending: EndingScreen;
  onUpdateQuestion: (id: string, patch: Partial<QuestionItem>) => void;
  onUpdateWelcome: (patch: Partial<WelcomeScreen>) => void;
  onUpdateEnding: (patch: Partial<EndingScreen>) => void;
}

export function CentralCanvas({
  device,
  theme,
  questions,
  selection,
  welcome,
  ending,
  onUpdateQuestion,
  onUpdateWelcome,
  onUpdateEnding,
}: CentralCanvasProps) {
  const qIndex =
    selection.kind === "question"
      ? questions.findIndex((q) => q.id === selection.id)
      : -1;
  const activeQ = qIndex >= 0 ? questions[qIndex] : null;

  const canvasBg = theme.background || "#FFFFFF";
  const textColor = theme.textColor || "#29252B";
  const accentColor = theme.accentColor || "#3C323F";
  const btnTextColor = theme.buttonTextColor || "#FFFFFF";

  return (
    <div className="flex-1 flex items-center justify-center p-4 overflow-auto">
      <div
        style={{
          backgroundColor: canvasBg,
          color: textColor,
          fontFamily: theme.fontFamily || "inherit",
          backgroundImage: theme.backgroundImage
            ? `url(${theme.backgroundImage})`
            : undefined,
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
        className={`border border-[#E5E5E5] rounded-none transition-all duration-200 flex items-center justify-start overflow-y-auto ${
          device === "mobile"
            ? "w-[360px] h-[558px]"
            : "w-full max-w-[992px] aspect-[16/9] max-h-[558px]"
        }`}
      >
        <div className="w-full py-10 pl-8 pr-8 sm:pl-[175px] sm:pr-14 text-left">
          {/* Welcome Screen Editor */}
          {selection.kind === "welcome" && (
            <div className="space-y-4 max-w-[540px]">
              <span className="inline-block rounded bg-[#FEF3C7] px-2 py-0.5 text-[11px] font-medium text-[#B45309]">
                Welcome Screen
              </span>
              <input
                type="text"
                value={welcome.title}
                onChange={(e) => onUpdateWelcome({ title: e.target.value })}
                placeholder="Welcome heading..."
                className="w-full bg-transparent text-[26px] font-normal leading-[1.25] focus:outline-none placeholder:italic placeholder:opacity-50"
              />
              <input
                type="text"
                value={welcome.description}
                onChange={(e) =>
                  onUpdateWelcome({ description: e.target.value })
                }
                placeholder="Description (optional)"
                className="w-full bg-transparent text-[16px] opacity-75 focus:outline-none placeholder:italic"
              />
              <div className="pt-2">
                <input
                  type="text"
                  value={welcome.buttonText}
                  onChange={(e) =>
                    onUpdateWelcome({ buttonText: e.target.value })
                  }
                  className="rounded-[8px] px-5 py-2.5 text-[14px] font-medium focus:outline-none"
                  style={{
                    backgroundColor: accentColor,
                    color: btnTextColor,
                  }}
                />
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
            <div className="space-y-2">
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
                <span className="mt-2 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-[3px] bg-[#0445AF] px-1 text-[11px] font-semibold text-white shrink-0">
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
                    className="w-full bg-transparent text-[24px] font-normal leading-[1.3] focus:outline-none placeholder:italic placeholder:text-[#6B6B70]"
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
                    className="mt-1 w-full bg-transparent text-[16px] font-normal italic focus:outline-none placeholder:italic placeholder:text-[#6B6B70] opacity-80"
                  />
                </div>
              </div>

              {/* Type-Specific Inline Answer Controls */}
              <div className="pl-7 pt-5">
                {(activeQ.type === "multiple_choice" ||
                  activeQ.type === "yes_no") && (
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

                {activeQ.type === "short_text" && (
                  <div className="max-w-sm border-b border-current/25 pb-2 text-[16px] opacity-45">
                    Type your answer here...
                  </div>
                )}

                {activeQ.type === "long_text" && (
                  <div className="max-w-md rounded-[8px] border border-current/20 p-3 text-[15px] opacity-45 min-h-[72px]">
                    Type your long answer here...
                  </div>
                )}

                {activeQ.type === "email" && (
                  <div className="max-w-sm border-b border-current/25 pb-2 text-[16px] opacity-45">
                    name@example.com
                  </div>
                )}

                {activeQ.type === "number" && (
                  <div className="max-w-[180px] border-b border-current/25 pb-2 text-[16px] opacity-45">
                    0
                  </div>
                )}

                {activeQ.type === "date" && (
                  <div className="inline-flex items-center gap-2 border-b border-current/25 pb-2 text-[16px] opacity-55">
                    <Calendar className="h-4 w-4" />
                    <span>MM / DD / YYYY</span>
                  </div>
                )}

                {activeQ.type === "rating" && (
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
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
