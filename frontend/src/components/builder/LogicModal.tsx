"use client";

import React, { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  X,
  EyeOff,
  Eye,
  GitBranch,
  Calculator,
  ChevronUp,
  ChevronDown,
  Plus,
  Trash2,
} from "lucide-react";
import { QuestionItem } from "@/lib/api";
import { getQuestionTypeMeta } from "./questionTypes";

interface LogicModalProps {
  open: boolean;
  questions: QuestionItem[];
  initialQuestionId?: string;
  onClose: () => void;
  onSave: (updatedQuestions: QuestionItem[]) => void;
}

export function LogicModal({
  open,
  questions,
  initialQuestionId,
  onClose,
  onSave,
}: LogicModalProps) {
  if (!open || questions.length === 0) return null;
  return (
    <LogicModalInner
      key={initialQuestionId || questions[0].id}
      questions={questions}
      initialQuestionId={initialQuestionId}
      onClose={onClose}
      onSave={onSave}
    />
  );
}

function LogicModalInner({
  questions,
  initialQuestionId,
  onClose,
  onSave,
}: Omit<LogicModalProps, "open">) {
  const reducedMotion = useReducedMotion();
  const [draft, setDraft] = useState<QuestionItem[]>(() =>
    JSON.parse(JSON.stringify(questions))
  );
  const [selectedId, setSelectedId] = useState<string>(
    initialQuestionId && questions.some((q) => q.id === initialQuestionId)
      ? initialQuestionId
      : questions[0].id
  );
  const [displayOpen, setDisplayOpen] = useState(true);
  const [branchingOpen, setBranchingOpen] = useState(true);
  const [calcOpen, setCalcOpen] = useState(false);

  const selectedIndex = draft.findIndex((q) => q.id === selectedId);
  const activeQ = selectedIndex >= 0 ? draft[selectedIndex] : draft[0];

  const updateActiveQ = (patch: Partial<QuestionItem>) => {
    setDraft((prev) =>
      prev.map((q) => (q.id === activeQ.id ? { ...q, ...patch } : q))
    );
  };

  const activeMeta = getQuestionTypeMeta(activeQ.type, activeQ.variant);
  const ActiveIcon = activeMeta.Icon;

  const hasChanges = JSON.stringify(draft) !== JSON.stringify(questions);

  return (
    <motion.div
      initial={reducedMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.16 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#29252B]/60 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Logic"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <motion.div
        initial={reducedMotion ? false : { opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        className="flex w-full max-w-[900px] max-h-[86vh] flex-col overflow-hidden rounded-[14px] bg-white text-[#29252B] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between px-6 pt-5 pb-4">
          <div>
            <h2 className="text-[18px] font-medium text-[#29252B]">Logic</h2>
            <p className="mt-0.5 text-[12.5px] text-[#66636A]">
              Set rules to control how respondents view or progress through your form.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close logic modal"
            className="rounded-[6px] p-1.5 text-[#66636A] hover:bg-[#F3F3F5] hover:text-[#29252B]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body: Left question list + Right rule cards */}
        <div className="flex-1 flex min-h-0 overflow-hidden px-6 pb-4 gap-5">
          {/* Left Question List */}
          <div className="w-[210px] shrink-0 overflow-y-auto space-y-1 pr-1">
            {draft.map((q, idx) => {
              const meta = getQuestionTypeMeta(q.type, q.variant);
              const Icon = meta.Icon;
              const isSelected = q.id === activeQ.id;
              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setSelectedId(q.id)}
                  className={`flex w-full items-center gap-2 rounded-[8px] px-2.5 py-2 text-left text-[12.5px] transition-colors ${
                    isSelected
                      ? "bg-[#F3F3F5] font-medium text-[#29252B]"
                      : "text-[#55525B] hover:bg-[#F8F8FA]"
                  }`}
                >
                  <span
                    className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px]"
                    style={{ backgroundColor: meta.badgeBg, color: meta.badgeColor }}
                  >
                    <Icon className="h-3 w-3" />
                  </span>
                  <span className="text-[11px] font-semibold text-[#666666] shrink-0">
                    {idx + 1}
                  </span>
                  <span className="truncate">{q.title || "Untitled question"}</span>
                </button>
              );
            })}
          </div>

          {/* Right Rules Workspace */}
          <div className="flex-1 overflow-y-auto space-y-3.5 pr-1">
            {/* Active Question Title */}
            <div className="flex items-center gap-2 pb-1">
              <span
                className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px]"
                style={{
                  backgroundColor: activeMeta.badgeBg,
                  color: activeMeta.badgeColor,
                }}
              >
                <ActiveIcon className="h-3 w-3" />
              </span>
              <span className="text-[12px] font-semibold text-[#666666]">
                {selectedIndex + 1}
              </span>
              <span className="text-[13.5px] font-medium text-[#29252B] truncate">
                {activeQ.title || "Untitled question"}
              </span>
            </div>

            {/* 1. Question Display */}
            <div className="rounded-[12px] border border-[#E5E5E7] bg-white p-4">
              <button
                type="button"
                onClick={() => setDisplayOpen((o) => !o)}
                className="flex w-full items-center justify-between text-left"
              >
                <span className="flex items-center gap-2 text-[13px] font-medium text-[#29252B]">
                  <EyeOff className="h-4 w-4 text-[#66636A]" />
                  <span>Question display</span>
                </span>
                {displayOpen ? (
                  <ChevronUp className="h-4 w-4 text-[#66636A]" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-[#66636A]" />
                )}
              </button>

              {displayOpen && (
                <div className="mt-3.5 space-y-2.5">
                  {(activeQ.hideRules || []).map((rule, rIdx) => (
                    <div
                      key={rIdx}
                      className="flex flex-wrap items-center gap-2 rounded-[8px] border border-[#EBECEE] bg-[#FAFAFB] p-2.5 text-[12px]"
                    >
                      <span className="text-[#66636A]">Hide if</span>
                      <select
                        value={rule.sourceQuestionId}
                        onChange={(e) => {
                          const next = [...(activeQ.hideRules || [])];
                          next[rIdx] = { ...rule, sourceQuestionId: e.target.value };
                          updateActiveQ({ hideRules: next });
                        }}
                        className="rounded-[6px] border border-[#DCDCE0] bg-white px-2 py-1 text-[12px]"
                      >
                        {draft
                          .filter((q) => q.id !== activeQ.id)
                          .map((q, qIdx) => (
                            <option key={q.id} value={q.id}>
                              Q{qIdx + 1}: {q.title || "Untitled"}
                            </option>
                          ))}
                      </select>
                      <select
                        value={rule.operator}
                        onChange={(e) => {
                          const next = [...(activeQ.hideRules || [])];
                          next[rIdx] = {
                            ...rule,
                            operator: e.target.value as
                              | "is"
                              | "is_not"
                              | "contains"
                              | "not_contains",
                          };
                          updateActiveQ({ hideRules: next });
                        }}
                        className="rounded-[6px] border border-[#DCDCE0] bg-white px-2 py-1 text-[12px]"
                      >
                        <option value="is">is</option>
                        <option value="is_not">is not</option>
                        <option value="contains">contains</option>
                        <option value="not_contains">does not contain</option>
                      </select>
                      <input
                        type="text"
                        value={rule.value}
                        onChange={(e) => {
                          const next = [...(activeQ.hideRules || [])];
                          next[rIdx] = { ...rule, value: e.target.value };
                          updateActiveQ({ hideRules: next });
                        }}
                        placeholder="Answer value..."
                        className="flex-1 min-w-[110px] rounded-[6px] border border-[#DCDCE0] bg-white px-2 py-1 text-[12px]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const next = (activeQ.hideRules || []).filter(
                            (_, i) => i !== rIdx
                          );
                          updateActiveQ({ hideRules: next });
                        }}
                        aria-label="Remove hide rule"
                        className="text-[#888888] hover:text-rose-600 p-1"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}

                  <div className="flex items-center gap-2 text-[12.5px] text-[#55525B]">
                    <span className="font-medium text-[#29252B]">All other cases:</span>
                    <span className="inline-flex items-center gap-1 text-[#66636A]">
                      <Eye className="h-3.5 w-3.5" />
                      Show question
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={draft.length < 2}
                    onClick={() => {
                      const source = draft.find((q) => q.id !== activeQ.id);
                      if (!source) return;
                      updateActiveQ({
                        hideRules: [
                          ...(activeQ.hideRules || []),
                          { sourceQuestionId: source.id, operator: "is", value: "" },
                        ],
                      });
                    }}
                    className="inline-flex items-center gap-1.5 rounded-[7px] border border-[#E2E2E5] bg-white px-3 py-1.5 text-[12px] font-medium text-[#29252B] hover:bg-[#F7F7F8] disabled:opacity-45"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add hide question rule</span>
                  </button>
                </div>
              )}
            </div>

            {/* 2. Branching */}
            <div className="rounded-[12px] border border-[#E5E5E7] bg-white p-4">
              <button
                type="button"
                onClick={() => setBranchingOpen((o) => !o)}
                className="flex w-full items-center justify-between text-left"
              >
                <span className="flex items-center gap-2 text-[13px] font-medium text-[#29252B]">
                  <GitBranch className="h-4 w-4 text-[#66636A]" />
                  <span>Branching</span>
                </span>
                {branchingOpen ? (
                  <ChevronUp className="h-4 w-4 text-[#66636A]" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-[#66636A]" />
                )}
              </button>

              {branchingOpen && (
                <div className="mt-3.5 space-y-3">
                  {(activeQ.logicRules || []).map((rule, rIdx) => (
                    <div
                      key={rIdx}
                      className="flex flex-wrap items-center gap-2 rounded-[8px] border border-[#EBECEE] bg-[#FAFAFB] p-2.5 text-[12px]"
                    >
                      <span className="text-[#66636A]">If answer is</span>
                      {activeQ.options && activeQ.options.length > 0 ? (
                        <select
                          value={rule.answer}
                          onChange={(e) => {
                            const next = [...(activeQ.logicRules || [])];
                            next[rIdx] = { ...rule, answer: e.target.value };
                            updateActiveQ({ logicRules: next });
                          }}
                          className="rounded-[6px] border border-[#DCDCE0] bg-white px-2 py-1 text-[12px]"
                        >
                          <option value="">Select answer...</option>
                          {activeQ.options.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type="text"
                          value={rule.answer}
                          onChange={(e) => {
                            const next = [...(activeQ.logicRules || [])];
                            next[rIdx] = { ...rule, answer: e.target.value };
                            updateActiveQ({ logicRules: next });
                          }}
                          placeholder="Exact answer..."
                          className="rounded-[6px] border border-[#DCDCE0] bg-white px-2 py-1 text-[12px]"
                        />
                      )}
                      <span className="text-[#66636A]">go to</span>
                      <select
                        value={rule.jumpToQuestionId}
                        onChange={(e) => {
                          const next = [...(activeQ.logicRules || [])];
                          next[rIdx] = {
                            ...rule,
                            jumpToQuestionId: e.target.value,
                          };
                          updateActiveQ({ logicRules: next });
                        }}
                        className="flex-1 min-w-[140px] rounded-[6px] border border-[#DCDCE0] bg-white px-2 py-1 text-[12px]"
                      >
                        <option value="__END__">Ending Screen</option>
                        {draft
                          .filter((q) => q.id !== activeQ.id)
                          .map((q, qIdx) => (
                            <option key={q.id} value={q.id}>
                              Q{qIdx + 1}: {q.title || "Untitled"}
                            </option>
                          ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => {
                          const next = (activeQ.logicRules || []).filter(
                            (_, i) => i !== rIdx
                          );
                          updateActiveQ({ logicRules: next });
                        }}
                        aria-label="Remove branching rule"
                        className="text-[#888888] hover:text-rose-600 p-1"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}

                  <div className="flex items-center gap-3">
                    <span className="text-[12.5px] font-medium text-[#29252B] shrink-0">
                      Always go to
                    </span>
                    <select
                      value={activeQ.alwaysGoTo || ""}
                      onChange={(e) => updateActiveQ({ alwaysGoTo: e.target.value })}
                      className="flex-1 rounded-[8px] border border-[#DCDCE0] bg-white px-3 py-1.5 text-[12.5px] text-[#29252B] focus:border-[#3C323F] focus:outline-none"
                    >
                      <option value="">Select a question or ending</option>
                      <option value="__END__">Ending Screen</option>
                      {draft
                        .filter((q) => q.id !== activeQ.id)
                        .map((q, qIdx) => (
                          <option key={q.id} value={q.id}>
                            {qIdx + 1}. {q.title || "Untitled question"}
                          </option>
                        ))}
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      updateActiveQ({
                        logicRules: [
                          ...(activeQ.logicRules || []),
                          {
                            answer: activeQ.options?.[0] || "",
                            jumpToQuestionId: "__END__",
                          },
                        ],
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-[7px] border border-[#E2E2E5] bg-white px-3 py-1.5 text-[12px] font-medium text-[#29252B] hover:bg-[#F7F7F8]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add branching rule</span>
                  </button>
                </div>
              )}
            </div>

            {/* 3. Calculations */}
            <div className="rounded-[12px] border border-[#E5E5E7] bg-white p-4">
              <button
                type="button"
                onClick={() => setCalcOpen((o) => !o)}
                className="flex w-full items-center justify-between text-left"
              >
                <span className="flex items-center gap-2 text-[13px] font-medium text-[#29252B]">
                  <Calculator className="h-4 w-4 text-[#66636A]" />
                  <span>Calculations</span>
                </span>
                {calcOpen ? (
                  <ChevronUp className="h-4 w-4 text-[#66636A]" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-[#66636A]" />
                )}
              </button>

              {calcOpen && (
                <div className="mt-3.5 space-y-2.5">
                  {(activeQ.calculations || []).map((calc, cIdx) => (
                    <div
                      key={cIdx}
                      className="flex flex-wrap items-center gap-2 rounded-[8px] border border-[#EBECEE] bg-[#FAFAFB] p-2.5 text-[12px]"
                    >
                      <span className="text-[#66636A]">If answer is</span>
                      <input
                        type="text"
                        value={calc.answer}
                        onChange={(e) => {
                          const next = [...(activeQ.calculations || [])];
                          next[cIdx] = { ...calc, answer: e.target.value };
                          updateActiveQ({ calculations: next });
                        }}
                        placeholder="Answer..."
                        className="w-[120px] rounded-[6px] border border-[#DCDCE0] bg-white px-2 py-1 text-[12px]"
                      />
                      <select
                        value={calc.operation}
                        onChange={(e) => {
                          const next = [...(activeQ.calculations || [])];
                          next[cIdx] = {
                            ...calc,
                            operation: e.target.value as "add" | "subtract",
                          };
                          updateActiveQ({ calculations: next });
                        }}
                        className="rounded-[6px] border border-[#DCDCE0] bg-white px-2 py-1 text-[12px]"
                      >
                        <option value="add">Add</option>
                        <option value="subtract">Subtract</option>
                      </select>
                      <input
                        type="number"
                        value={calc.amount}
                        onChange={(e) => {
                          const next = [...(activeQ.calculations || [])];
                          next[cIdx] = { ...calc, amount: e.target.value };
                          updateActiveQ({ calculations: next });
                        }}
                        className="w-[70px] rounded-[6px] border border-[#DCDCE0] bg-white px-2 py-1 text-[12px]"
                      />
                      <span className="text-[#66636A]">to score</span>
                      <button
                        type="button"
                        onClick={() => {
                          const next = (activeQ.calculations || []).filter(
                            (_, i) => i !== cIdx
                          );
                          updateActiveQ({ calculations: next });
                        }}
                        aria-label="Remove calculation"
                        className="text-[#888888] hover:text-rose-600 p-1 ml-auto"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      updateActiveQ({
                        calculations: [
                          ...(activeQ.calculations || []),
                          {
                            answer: activeQ.options?.[0] || "",
                            operation: "add",
                            amount: "10",
                          },
                        ],
                      })
                    }
                    className="inline-flex items-center gap-1.5 rounded-[7px] border border-[#E2E2E5] bg-white px-3 py-1.5 text-[12px] font-medium text-[#29252B] hover:bg-[#F7F7F8]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add calculation</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t border-[#EFEFEF] px-6 py-3.5">
          <button
            type="button"
            onClick={() =>
              updateActiveQ({
                hideRules: [],
                logicRules: [],
                alwaysGoTo: "",
                calculations: [],
              })
            }
            className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#B91C1C] hover:opacity-80"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Delete all rules</span>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-[8px] px-3.5 py-1.5 text-[12.5px] font-medium text-[#55525B] hover:bg-[#F3F3F5]"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!hasChanges}
              onClick={() => {
                onSave(draft);
                onClose();
              }}
              className="rounded-[8px] bg-[#3C323F] px-4 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#29252B] disabled:bg-[#EFEFF2] disabled:text-[#A19FA6]"
            >
              Save
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
