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
} from "lucide-react";
import { QuestionItem, QuestionType } from "@/lib/api";
import { QUESTION_TYPE_LIST, getQuestionTypeMeta } from "./questionTypes";
import { EditorSelection } from "./LeftPagesPanel";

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
  onUpdateQuestion: (id: string, patch: Partial<QuestionItem>) => void;
  onOpenLogic: () => void;
  onOpenComments: () => void;
  onOpenHelp: () => void;
}

export function RightSettingsPanel({
  question,
  selection,
  onUpdateQuestion,
  onOpenLogic,
  onOpenComments,
  onOpenHelp,
}: RightSettingsPanelProps) {
  const [questionTab, setQuestionTab] = useState<"text" | "video">("text");
  const [typeMenuOpen, setTypeMenuOpen] = useState(false);
  const [mediaInputOpen, setMediaInputOpen] = useState(false);

  if (selection.kind !== "question" || !question) {
    return (
      <aside
        aria-label="Screen settings"
        className="hidden lg:flex flex-col w-[230px] shrink-0 h-full gap-[10px] overflow-y-auto"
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

  const meta = getQuestionTypeMeta(question.type);
  const TypeIcon = meta.Icon;

  const handleTypeChange = (newType: QuestionType) => {
    const patch: Partial<QuestionItem> = { type: newType };
    if (newType === "multiple_choice" && question.options.length === 0) {
      patch.options = ["Choice 1", "Choice 2"];
    } else if (newType === "yes_no") {
      patch.options = ["Yes", "No"];
    } else if (newType === "rating") {
      patch.options = ["1", "2", "3", "4", "5"];
    }
    onUpdateQuestion(question.id, patch);
    setTypeMenuOpen(false);
  };

  return (
    <aside
      aria-label="Question settings"
      className="hidden lg:flex flex-col w-[229px] shrink-0 h-full gap-[10px] overflow-y-auto"
    >
      {/* Upper Question Panel (88px height) */}
      <div className="h-[88px] shrink-0 rounded-[12px] bg-[#F6F6F6] p-3 flex flex-col justify-between">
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
          <p className="mt-2 text-[11px] text-[#666666]">
            Video questions are an optional feature (Coming Soon).
          </p>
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
                    key={t.type}
                    type="button"
                    onClick={() => handleTypeChange(t.type)}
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

        {/* Toggles (36px row height) */}
        <div>
          <ToggleSwitch
            label="Required"
            checked={question.required}
            onChange={(val) => onUpdateQuestion(question.id, { required: val })}
          />

          {question.type === "multiple_choice" && (
            <>
              <ToggleSwitch
                label="Multiple selection"
                checked={!!question.multipleSelection}
                onChange={(val) =>
                  onUpdateQuestion(question.id, { multipleSelection: val })
                }
              />
              <ToggleSwitch
                label="Randomize"
                checked={!!question.randomize}
                onChange={(val) =>
                  onUpdateQuestion(question.id, { randomize: val })
                }
              />
              <ToggleSwitch
                label='"Other" option'
                checked={!!question.otherOption}
                onChange={(val) =>
                  onUpdateQuestion(question.id, { otherOption: val })
                }
              />
              <ToggleSwitch
                label='"None" option'
                checked={!!question.noneOption}
                onChange={(val) =>
                  onUpdateQuestion(question.id, { noneOption: val })
                }
              />
              <ToggleSwitch
                label="Vertical alignment"
                checked={question.verticalAlignment !== false}
                onChange={(val) =>
                  onUpdateQuestion(question.id, { verticalAlignment: val })
                }
              />
            </>
          )}
        </div>

        <hr className="border-[#E5E5E5]" />

        {/* Image or video row */}
        <div>
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] text-[#29252B]">Image or video</span>
            <button
              type="button"
              onClick={() => setMediaInputOpen((o) => !o)}
              aria-label="Add image URL"
              className="inline-flex h-5 w-5 items-center justify-center rounded-[5px] border border-[#E5E5E5] bg-white text-[#666666] hover:text-[#29252B]"
            >
              <Plus className="h-3 w-3" />
            </button>
          </div>
          {mediaInputOpen && (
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
    </aside>
  );
}
