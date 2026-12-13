"use client";

import React, { useState } from "react";
import {
  HelpCircle,
  Type,
  Video,
  ChevronDown,
  Plus,
  GitBranch,
  MessageSquare,
  Lightbulb,
} from "lucide-react";
import { EndingScreen, QuestionItem, QuestionType, WelcomeScreen } from "@/lib/api";
import { QUESTION_TYPE_LIST, getQuestionTypeMeta } from "./questionTypes";
import { EditorSelection } from "./LeftPagesPanel";
import { MediaGalleryModal } from "./MediaGalleryModal";

function ToggleSwitch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (val: boolean) => void;
  label: string;
}) {
  return (
    <div className="flex h-[36px] items-center justify-between">
      <span className="text-[13px] text-[#29252B]">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-[14px] w-[25px] shrink-0 items-center rounded-full transition-colors duration-150 ${
          checked ? "bg-[#3C323F]" : "bg-[#C7C5C9]"
        }`}
      >
        <span
          className={`inline-block h-[10px] w-[10px] rounded-full bg-white shadow-2xs transition-transform duration-150 ${
            checked ? "translate-x-[13px]" : "translate-x-[2px]"
          }`}
        />
      </button>
    </div>
  );
}

interface RightSettingsPanelProps {
  question: QuestionItem | null;
  selection: EditorSelection;
  welcome?: WelcomeScreen;
  ending?: EndingScreen;
  onUpdateWelcome?: (patch: Partial<WelcomeScreen>) => void;
  onUpdateEnding?: (patch: Partial<EndingScreen>) => void;
  onOpenSettings?: () => void;
  onUpdateQuestion: (id: string, patch: Partial<QuestionItem>) => void;
  onUpdateChild?: (parentId: string, childId: string, patch: Partial<QuestionItem>) => void;
  onAddChild?: (parentId: string) => void;
  onDeleteChild?: (parentId: string, childId: string) => void;
  onSelectChild?: (childId: string) => void;
  onOpenLogic: () => void;
  onOpenComments: () => void;
  onOpenHelp: () => void;
}

export function RightSettingsPanel({
  question,
  selection,
  welcome,
  ending,
  onUpdateWelcome,
  onUpdateEnding,
  onOpenSettings,
  onUpdateQuestion,
  onUpdateChild,
  onAddChild,
  onDeleteChild,
  onSelectChild,
  onOpenLogic,
  onOpenComments,
  onOpenHelp,
}: RightSettingsPanelProps) {
  const [panelTab, setPanelTab] = useState<"question" | "form">("question");
  const [questionTab, setQuestionTab] = useState<"text" | "video">("text");
  const [typeMenuOpen, setTypeMenuOpen] = useState(false);
  const [mediaModalTarget, setMediaModalTarget] = useState<"welcome" | "question" | null>(null);

  if (selection.kind === "welcome" && welcome && onUpdateWelcome) {
    const btnLen = (welcome.buttonText || "").length;
    return (
      <aside
        aria-label="Welcome Screen settings"
        className="hidden lg:flex flex-col w-[229px] shrink-0 h-full gap-[10px] overflow-y-auto"
      >
        {/* Top Welcome Screen Selector Pill */}
        <div className="shrink-0 rounded-[12px] bg-[#F6F6F6] p-3">
          <div className="flex h-[34px] w-full items-center justify-between rounded-[8px] border border-[#E2E2E4] bg-white px-2.5 text-[12.5px] font-medium text-[#29252B]">
            <span className="flex items-center gap-2">
              <span className="inline-flex h-5 w-5 items-center justify-center rounded-[5px] bg-[#F1F1F3] text-[#555555]">
                <Lightbulb className="h-3 w-3" />
              </span>
              <span>Welcome Screen</span>
            </span>
            <ChevronDown className="h-3.5 w-3.5 text-[#666666]" />
          </div>
        </div>

        {/* Welcome Screen Settings */}
        <div className="flex-1 min-h-[420px] rounded-[12px] bg-[#F6F6F6] p-3 space-y-2">
          <ToggleSwitch
            label="Time to complete"
            checked={welcome.showTimeToComplete !== false}
            onChange={(val) => onUpdateWelcome({ showTimeToComplete: val })}
          />
          <ToggleSwitch
            label="Number of submissions"
            checked={Boolean(welcome.showSubmissions)}
            onChange={(val) => onUpdateWelcome({ showSubmissions: val })}
          />

          <div className="pt-1">
            <label className="block text-[12px] text-[#666666] mb-1">
              Button
            </label>
            <input
              type="text"
              maxLength={24}
              value={welcome.buttonText}
              onChange={(e) => onUpdateWelcome({ buttonText: e.target.value })}
              placeholder="Start"
              className="w-full rounded-[7px] border border-[#DCDCE0] bg-white px-2.5 py-1.5 text-[12.5px] text-[#29252B] focus:border-[#3C323F] focus:outline-none"
            />
            <p className="mt-1 text-right text-[11px] text-[#888888]">
              {btnLen}/24
            </p>
          </div>

          <hr className="border-[#E5E5E5]" />

          <div>
            <div className="flex items-center justify-between">
              <span className="text-[12.5px] text-[#29252B]">Image or video</span>
              <button
                type="button"
                onClick={() => setMediaModalTarget("welcome")}
                aria-label="Add welcome media"
                className="inline-flex h-6 w-6 items-center justify-center rounded-[5px] border border-[#DCDCE0] bg-white text-[#555555] hover:bg-[#F3F3F3]"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
            {Boolean(welcome.imageUrl) && (
              <div className="mt-2 space-y-1.5">
                <input
                  type="url"
                  value={welcome.imageUrl || ""}
                  onChange={(e) => onUpdateWelcome({ imageUrl: e.target.value })}
                  placeholder="https://example.com/image.jpg"
                  className="w-full rounded-[6px] border border-[#DCDCE0] bg-white px-2.5 py-1.5 text-[11.5px] focus:border-[#3C323F] focus:outline-none"
                />
                {welcome.imageUrl && (
                  <button
                    type="button"
                    onClick={() => onUpdateWelcome({ imageUrl: "" })}
                    className="text-[11px] text-rose-600 hover:underline"
                  >
                    Remove media
                  </button>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Bottom Logic & Comments Panels */}
        <button
          type="button"
          onClick={onOpenLogic}
          className="flex h-[44px] shrink-0 items-center justify-between rounded-[12px] bg-[#F6F6F6] px-3 text-[13px] text-[#29252B] hover:bg-[#EFEFEF] transition-colors"
        >
          <span className="flex items-center gap-2">
            <GitBranch className="h-3.5 w-3.5 text-[#666666]" />
            <span>Logic</span>
          </span>
          <Plus className="h-3.5 w-3.5 text-[#666666]" />
        </button>

        <button
          type="button"
          onClick={onOpenComments}
          className="flex h-[44px] shrink-0 items-center justify-between rounded-[12px] bg-[#F6F6F6] px-3 text-[13px] text-[#29252B] hover:bg-[#EFEFEF] transition-colors"
        >
          <span className="flex items-center gap-2">
            <MessageSquare className="h-3.5 w-3.5 text-[#666666]" />
            <span>Comments</span>
          </span>
        </button>

        <MediaGalleryModal
          open={mediaModalTarget === "welcome"}
          onClose={() => setMediaModalTarget(null)}
          onSelect={(url) => onUpdateWelcome({ imageUrl: url })}
        />
      </aside>
    );
  }

  if (selection.kind !== "question" || !question) {
    return (
      <aside
        aria-label="Screen settings"
        className="hidden lg:flex flex-col w-[229px] shrink-0 h-full gap-[10px] overflow-y-auto"
      >
        <div className="rounded-[12px] bg-[#F6F6F6] p-3.5 text-[12.5px] text-[#666666]">
          <p className="font-medium text-[#29252B] mb-1">
            {selection.kind === "welcome" ? "Welcome Screen" : "Ending Screen"}
          </p>
          <p>Edit the heading, description, and button directly on the canvas.</p>
        </div>
      </aside>
    );
  }

  const selectedChild =
    selection.kind === "question" && selection.childId && question.children
      ? question.children.find((c) => c.id === selection.childId) || null
      : null;

  const isParentGroup =
    Boolean(question.children && question.children.length > 0) && !selectedChild;

  const activeItem = selectedChild || question;
  const updateActive = (patch: Partial<QuestionItem>) => {
    if (selectedChild && onUpdateChild) {
      onUpdateChild(question.id, selectedChild.id, patch);
    } else {
      onUpdateQuestion(question.id, patch);
    }
  };

  const meta = getQuestionTypeMeta(activeItem.type, activeItem.variant);
  const TypeIcon = meta.Icon;

  const handleTypeChange = (newType: QuestionType, newVariant?: string) => {
    const patch: Partial<QuestionItem> = {
      type: newType,
      variant: newVariant || "",
    };
    if (newVariant === "dropdown" && activeItem.options.length === 0) {
      patch.options = ["Option 1", "Option 2", "Option 3"];
    } else if (newType === "multiple_choice" && activeItem.options.length === 0) {
      patch.options = ["Choice 1", "Choice 2"];
    } else if (newType === "yes_no") {
      patch.options = ["Yes", "No"];
    } else if (newType === "rating") {
      patch.options = ["1", "2", "3", "4", "5"];
    }
    updateActive(patch);
    setTypeMenuOpen(false);
  };

  return (
    <aside
      aria-label="Question settings"
      className="hidden lg:flex flex-col w-[229px] shrink-0 h-full gap-[10px] overflow-y-auto"
    >
      {/* Top Question | Form & Endings Switcher */}
      <div className="grid grid-cols-2 border-b border-[#E5E5E5] bg-white px-1 shrink-0">
        <button
          type="button"
          onClick={() => setPanelTab("question")}
          className={`py-2 text-[12.5px] font-semibold border-b-2 transition-colors ${
            panelTab === "question"
              ? "border-[#6D28D9] text-[#6D28D9]"
              : "border-transparent text-[#6B6670] hover:text-[#191919]"
          }`}
        >
          Question
        </button>
        <button
          type="button"
          onClick={() => setPanelTab("form")}
          className={`py-2 text-[12.5px] font-semibold border-b-2 transition-colors ${
            panelTab === "form"
              ? "border-[#6D28D9] text-[#6D28D9]"
              : "border-transparent text-[#6B6670] hover:text-[#191919]"
          }`}
        >
          Form &amp; Endings
        </button>
      </div>

      {panelTab === "form" ? (
        <div className="flex-1 rounded-[12px] bg-[#F6F6F6] p-3 space-y-3 text-[12.5px]">
          <p className="font-semibold text-[#29252B]">Thank You Screen</p>
          <div>
            <label className="block text-[11px] text-[#666666] mb-1">
              Ending title
            </label>
            <input
              type="text"
              value={ending?.title || "Thank you for your response!"}
              onChange={(e) => onUpdateEnding?.({ title: e.target.value })}
              className="w-full rounded-[7px] border border-[#E2E2E4] bg-white px-2.5 py-1.5 text-[12px]"
            />
          </div>
          <div>
            <label className="block text-[11px] text-[#666666] mb-1">
              Ending description
            </label>
            <textarea
              rows={2}
              value={ending?.description || ""}
              onChange={(e) => onUpdateEnding?.({ description: e.target.value })}
              className="w-full rounded-[7px] border border-[#E2E2E4] bg-white p-2 text-[12px]"
            />
          </div>
          <div>
            <label className="block text-[11px] text-[#666666] mb-1">
              Button label
            </label>
            <input
              type="text"
              value={ending?.buttonText || "Submit another"}
              onChange={(e) => onUpdateEnding?.({ buttonText: e.target.value })}
              className="w-full rounded-[7px] border border-[#E2E2E4] bg-white px-2.5 py-1.5 text-[12px]"
            />
          </div>
          {onOpenSettings && (
            <button
              type="button"
              onClick={onOpenSettings}
              className="w-full rounded-[7px] border border-[#E2E2E4] bg-white py-1.5 text-[12px] font-medium text-[#29252B] hover:bg-[#EFEFEF]"
            >
              Open Form Settings
            </button>
          )}
        </div>
      ) : (
      <>
      {/* Upper Question Panel */}
      <div className="min-h-[88px] shrink-0 rounded-[12px] bg-[#F6F6F6] p-3 flex flex-col justify-between">
        <div className="flex items-center justify-between mb-2.5">
          <span className="text-[12.5px] font-medium text-[#29252B]">
            Question
          </span>
          <button
            type="button"
            onClick={onOpenHelp}
            aria-label="Question help"
            className="text-[#666666] hover:text-[#29252B]"
          >
            <HelpCircle className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1 rounded-[8px] bg-[#EBEBEB] p-0.5">
          <button
            type="button"
            onClick={() => setQuestionTab("text")}
            className={`flex items-center justify-center gap-1.5 rounded-[6px] py-1.5 text-[12px] transition-all ${
              questionTab === "text"
                ? "bg-white font-medium text-[#29252B] shadow-2xs"
                : "text-[#666666] hover:text-[#29252B]"
            }`}
          >
            <Type className="h-3.5 w-3.5" />
            <span>Text</span>
          </button>
          <button
            type="button"
            onClick={() => setQuestionTab("video")}
            className={`flex items-center justify-center gap-1.5 rounded-[6px] py-1.5 text-[12px] transition-all ${
              questionTab === "video"
                ? "bg-white font-medium text-[#29252B] shadow-2xs"
                : "text-[#666666] hover:text-[#29252B]"
            }`}
          >
            <Video className="h-3.5 w-3.5" />
            <span>Video</span>
          </button>
        </div>

        {questionTab === "video" && (
          <div className="mt-2.5 space-y-1">
            <input
              type="url"
              value={activeItem.mediaUrl || ""}
              onChange={(e) => updateActive({ mediaUrl: e.target.value })}
              placeholder="Paste video or image URL..."
              aria-label="Question video URL"
              className="w-full rounded-[7px] border border-[#DCDCE0] bg-white px-2.5 py-1.5 text-[11.5px] text-[#29252B] focus:border-[#6D28D9] focus:outline-none"
            />
          </div>
        )}
      </div>

      {/* Answer Settings Panel (expands to fill remaining height ~607px) */}
      <div className="flex-1 min-h-[460px] rounded-[12px] bg-[#F6F6F6] p-3 space-y-3">
        <p className="text-[13px] font-medium text-[#29252B]">Answer</p>

        {/* Question-type Dropdown */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setTypeMenuOpen((o) => !o)}
            aria-expanded={typeMenuOpen}
            className="flex h-[34px] w-full items-center justify-between rounded-[8px] border border-[#E5E5E5] bg-white px-2.5 text-[12.5px] text-[#29252B] hover:border-[#D0CFD4]"
          >
            <span className="flex items-center gap-2 truncate">
              <span
                className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px]"
                style={{
                  backgroundColor: meta.badgeBg,
                  color: meta.badgeColor,
                }}
              >
                <TypeIcon className="h-3 w-3" />
              </span>
              <span className="truncate">{meta.label}</span>
            </span>
            <ChevronDown className="h-3.5 w-3.5 text-[#666666] shrink-0" />
          </button>

          {typeMenuOpen && (
            <div className="absolute left-0 top-[38px] z-30 w-full rounded-[10px] border border-[#E5E5E5] bg-white p-1 shadow-lg">
              {QUESTION_TYPE_LIST.map((t) => {
                const Icon = t.Icon;
                return (
                  <button
                    key={`${t.type}-${t.variant || "default"}`}
                    type="button"
                    onClick={() => handleTypeChange(t.type, t.variant)}
                    className="flex w-full items-center gap-2 rounded-[6px] px-2 py-1.5 text-left text-[12px] text-[#29252B] hover:bg-[#F6F6F6]"
                  >
                    <span
                      className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px]"
                      style={{
                        backgroundColor: t.badgeBg,
                        color: t.badgeColor,
                      }}
                    >
                      <Icon className="h-3 w-3" />
                    </span>
                    <span className="truncate">{t.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <hr className="border-[#E5E5E5]" />

        {/* Group-level Nested Fields Manager (when parent Contact Info / Address / Question Group is selected) */}
        {isParentGroup && question.children ? (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-medium text-[#29252B]">
                Fields ({question.children.length})
              </span>
              {onAddChild && (
                <button
                  type="button"
                  onClick={() => onAddChild(question.id)}
                  className="inline-flex items-center gap-1 rounded-[5px] border border-[#DCDCE0] bg-white px-2 py-0.5 text-[11px] font-medium text-[#29252B] hover:bg-[#F3F3F3]"
                >
                  <Plus className="h-3 w-3" />
                  <span>Add field</span>
                </button>
              )}
            </div>
            <div className="space-y-1">
              {question.children.map((child, idx) => (
                <div
                  key={child.id}
                  onClick={() => onSelectChild?.(child.id)}
                  className="flex items-center justify-between rounded-[7px] border border-[#E5E5E5] bg-white px-2.5 py-1.5 text-[12px] cursor-pointer hover:border-[#C5C3C8]"
                >
                  <span className="truncate">
                    <span className="mr-1.5 font-semibold text-[#666666]">
                      {String.fromCharCode(65 + (idx % 26))}
                    </span>
                    {child.title || "Untitled field"}
                  </span>
                  {question.children && question.children.length > 1 && onDeleteChild && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteChild(question.id, child.id);
                      }}
                      aria-label={`Remove ${child.title}`}
                      className="text-[#888888] hover:text-rose-600 text-[13px] leading-none px-1"
                    >
                      ×
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-1">
            <ToggleSwitch
              label="Required"
              checked={activeItem.required}
              onChange={(val) => updateActive({ required: val })}
            />

            {/* Description / Help text */}
            <div className="pt-1 pb-1">
              <label className="block text-[11.5px] font-medium text-[#666666] mb-1">
                Help text (description)
              </label>
              <textarea
                rows={2}
                value={activeItem.description || ""}
                onChange={(e) => updateActive({ description: e.target.value })}
                placeholder="Optional instructions or help text..."
                aria-label="Help text"
                className="w-full resize-none rounded-[6px] border border-[#E5E5E5] bg-white px-2 py-1.5 text-[12px] text-[#29252B] placeholder:text-[#8E8A94] focus:border-[#6D28D9] focus:outline-none"
              />
            </div>

            {/* Short Text / Long Text / Email / Phone / Website properties */}
            {(activeItem.type === "short_text" ||
              activeItem.type === "long_text" ||
              activeItem.type === "email" ||
              activeItem.type === "number") &&
              activeItem.variant !== "signature" &&
              activeItem.variant !== "file_upload" &&
              activeItem.variant !== "scheduler" &&
              activeItem.variant !== "statement" &&
              activeItem.variant !== "redirect" && (
                <>
                  {/* Contact property mapping */}
                  <div className="pt-1 pb-1">
                    <label className="block text-[11.5px] text-[#666666] mb-1">
                      Contact property
                    </label>
                    <select
                      value={activeItem.contactProperty || ""}
                      onChange={(e) =>
                        updateActive({ contactProperty: e.target.value })
                      }
                      aria-label="Contact property"
                      className="w-full rounded-[6px] border border-[#E5E5E5] bg-white px-2 py-1 text-[12px] text-[#29252B] focus:border-[#3C323F] focus:outline-none"
                    >
                      <option value="">None</option>
                      <option value="first_name">First name</option>
                      <option value="last_name">Last name</option>
                      <option value="email">Email</option>
                      <option value="phone">Phone</option>
                      <option value="company">Company</option>
                    </select>
                  </div>

                  {/* Country code for Phone */}
                  {activeItem.variant === "phone" && (
                    <div className="pt-1 pb-1">
                      <label className="block text-[11.5px] text-[#666666] mb-1">
                        Default country
                      </label>
                      <select
                        value={activeItem.countryCode || "+1"}
                        onChange={(e) =>
                          updateActive({ countryCode: e.target.value })
                        }
                        aria-label="Default country"
                        className="w-full rounded-[6px] border border-[#E5E5E5] bg-white px-2 py-1 text-[12px] text-[#29252B] focus:border-[#3C323F] focus:outline-none"
                      >
                        <option value="+1">United States (+1)</option>
                        <option value="+44">United Kingdom (+44)</option>
                        <option value="+91">India (+91)</option>
                        <option value="+61">Australia (+61)</option>
                        <option value="+1-CA">Canada (+1)</option>
                      </select>
                    </div>
                  )}

                  {/* Max characters */}
                  {(activeItem.type === "short_text" ||
                    activeItem.type === "long_text") &&
                    activeItem.variant !== "phone" && (
                      <>
                        <ToggleSwitch
                          label="Max characters"
                          checked={Boolean(activeItem.maxLengthEnabled)}
                          onChange={(val) =>
                            updateActive({
                              maxLengthEnabled: val,
                              maxLength: activeItem.maxLength || 100,
                            })
                          }
                        />
                        {activeItem.maxLengthEnabled && (
                          <div className="pb-1.5">
                            <input
                              type="number"
                              min={1}
                              max={5000}
                              value={activeItem.maxLength ?? 100}
                              onChange={(e) =>
                                updateActive({
                                  maxLength: Math.max(1, Number(e.target.value) || 1),
                                })
                              }
                              aria-label="Maximum character limit"
                              className="w-full rounded-[6px] border border-[#E5E5E5] bg-white px-2.5 py-1 text-[12px] focus:border-[#3C323F] focus:outline-none"
                            />
                          </div>
                        )}
                      </>
                    )}

                  {/* Custom placeholder */}
                  <ToggleSwitch
                    label="Custom placeholder"
                    checked={Boolean(
                      activeItem.customPlaceholder || activeItem.placeholder
                    )}
                    onChange={(val) =>
                      updateActive({
                        customPlaceholder: val,
                        placeholder: val ? activeItem.placeholder || "" : "",
                      })
                    }
                  />
                  {(activeItem.customPlaceholder || activeItem.placeholder) && (
                    <div className="pb-1.5">
                      <input
                        type="text"
                        value={activeItem.placeholder || ""}
                        onChange={(e) =>
                          updateActive({
                            customPlaceholder: true,
                            placeholder: e.target.value,
                          })
                        }
                        placeholder="Enter placeholder..."
                        aria-label="Custom placeholder text"
                        className="w-full rounded-[6px] border border-[#E5E5E5] bg-white px-2.5 py-1 text-[12px] focus:border-[#3C323F] focus:outline-none"
                      />
                    </div>
                  )}

                  {activeItem.type === "short_text" && (
                    <ToggleSwitch
                      label="Autofill"
                      checked={Boolean(activeItem.autofill)}
                      onChange={(val) => updateActive({ autofill: val })}
                    />
                  )}

                  {activeItem.type === "email" && (
                    <p className="pt-1 text-[11px] text-[#666666]">
                      Email format validation is active automatically.
                    </p>
                  )}
                  {activeItem.variant === "phone" && (
                    <p className="pt-1 text-[11px] text-[#666666]">
                      International phone validation (7–15 digits) is active.
                    </p>
                  )}
                </>
              )}

            {/* Opinion Scale settings */}
            {activeItem.type === "rating" &&
              activeItem.variant === "opinion_scale" && (
                <div className="pt-2 space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] text-[#666666]">Min</label>
                      <select
                        value={activeItem.scaleMin ?? 1}
                        onChange={(e) =>
                          updateActive({ scaleMin: Number(e.target.value) })
                        }
                        className="w-full rounded-[6px] border border-[#E5E5E5] bg-white px-2 py-1 text-[12px]"
                      >
                        <option value={0}>0</option>
                        <option value={1}>1</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] text-[#666666]">Max</label>
                      <select
                        value={activeItem.scaleMax ?? 7}
                        onChange={(e) =>
                          updateActive({ scaleMax: Number(e.target.value) })
                        }
                        className="w-full rounded-[6px] border border-[#E5E5E5] bg-white px-2 py-1 text-[12px]"
                      >
                        {[5, 6, 7, 8, 9, 10].map((n) => (
                          <option key={n} value={n}>
                            {n}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <input
                    type="text"
                    value={activeItem.leftLabel || ""}
                    onChange={(e) => updateActive({ leftLabel: e.target.value })}
                    placeholder="Left label"
                    className="w-full rounded-[6px] border border-[#E5E5E5] bg-white px-2 py-1 text-[11.5px]"
                  />
                  <input
                    type="text"
                    value={activeItem.rightLabel || ""}
                    onChange={(e) => updateActive({ rightLabel: e.target.value })}
                    placeholder="Right label"
                    className="w-full rounded-[6px] border border-[#E5E5E5] bg-white px-2 py-1 text-[11.5px]"
                  />
                </div>
              )}

            {/* Matrix columns editor */}
            {activeItem.type === "multiple_choice" &&
              activeItem.variant === "matrix" && (
                <div className="pt-2 space-y-1.5">
                  <label className="block text-[11.5px] text-[#666666]">
                    Columns (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={(activeItem.columns?.length
                      ? activeItem.columns
                      : ["Poor", "Good", "Great"]
                    ).join(", ")}
                    onChange={(e) =>
                      updateActive({
                        columns: e.target.value
                          .split(",")
                          .map((s) => s.trim())
                          .filter(Boolean),
                      })
                    }
                    className="w-full rounded-[6px] border border-[#E5E5E5] bg-white px-2 py-1 text-[11.5px]"
                  />
                </div>
              )}

            {activeItem.type === "multiple_choice" &&
              activeItem.variant !== "matrix" && (
                <>
                  <ToggleSwitch
                    label="Multiple selection"
                    checked={!!activeItem.multipleSelection}
                    onChange={(val) => updateActive({ multipleSelection: val })}
                  />
                  <ToggleSwitch
                    label="Randomize"
                    checked={!!activeItem.randomize}
                    onChange={(val) => updateActive({ randomize: val })}
                  />
                  <ToggleSwitch
                    label='"Other" option'
                    checked={!!activeItem.otherOption}
                    onChange={(val) => updateActive({ otherOption: val })}
                  />
                  <ToggleSwitch
                    label='"None" option'
                    checked={!!activeItem.noneOption}
                    onChange={(val) => updateActive({ noneOption: val })}
                  />
                  <ToggleSwitch
                    label="Vertical alignment"
                    checked={activeItem.verticalAlignment !== false}
                    onChange={(val) => updateActive({ verticalAlignment: val })}
                  />
                </>
              )}
          </div>
        )}

        <hr className="border-[#E5E5E5]" />

        {/* Image or video row */}
        <div>
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] text-[#29252B]">Image or video</span>
            <button
              type="button"
              onClick={() => setMediaModalTarget("question")}
              aria-label="Add image or video"
              className="inline-flex h-5 w-5 items-center justify-center rounded-[5px] border border-[#E5E5E5] bg-white text-[#666666] hover:text-[#29252B]"
            >
              <Plus className="h-3 w-3" />
            </button>
          </div>
          {Boolean(question.mediaUrl) && (
            <div className="mt-2 space-y-1.5">
              <input
                type="url"
                value={question.mediaUrl || ""}
                onChange={(e) =>
                  onUpdateQuestion(question.id, { mediaUrl: e.target.value })
                }
                placeholder="https://... image URL"
                className="w-full rounded-[6px] border border-[#E5E5E5] bg-white px-2.5 py-1.5 text-[11.5px] focus:border-[#3C323F] focus:outline-none"
              />
              {question.mediaUrl && (
                <button
                  type="button"
                  onClick={() => onUpdateQuestion(question.id, { mediaUrl: "" })}
                  className="text-[11px] text-rose-600 hover:underline"
                >
                  Remove media
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Logic Panel (44px height) */}
      <button
        type="button"
        onClick={onOpenLogic}
        className="flex h-[44px] w-full shrink-0 items-center justify-between rounded-[12px] bg-[#F6F6F6] px-3 text-[13px] font-medium text-[#29252B] hover:bg-[#EFEFEF] transition-colors"
      >
        <span className="flex items-center gap-2">
          <GitBranch className="h-3.5 w-3.5 text-[#666666]" />
          <span>Logic</span>
        </span>
        <span className="inline-flex h-5 w-5 items-center justify-center rounded-[5px] border border-[#E5E5E5] bg-white text-[#666666]">
          <Plus className="h-3 w-3" />
        </span>
      </button>

      {/* Comments Panel (44px height) */}
      <button
        type="button"
        onClick={onOpenComments}
        className="flex h-[44px] w-full shrink-0 items-center justify-between rounded-[12px] bg-[#F6F6F6] px-3 text-[13px] font-medium text-[#29252B] hover:bg-[#EFEFEF] transition-colors"
      >
        <span className="flex items-center gap-2">
          <span className="inline-flex h-5 w-5 items-center justify-center rounded-[5px] bg-[#E5F4F2] text-[#1F7A70]">
            <MessageSquare className="h-3 w-3" />
          </span>
          <span>Comments</span>
        </span>
      </button>

      <MediaGalleryModal
        open={mediaModalTarget === "question"}
        onClose={() => setMediaModalTarget(null)}
        onSelect={(url) => onUpdateQuestion(question.id, { mediaUrl: url })}
      />
      </>
      )}
    </aside>
  );
}
