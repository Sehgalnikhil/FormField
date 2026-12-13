"use client";

import React, { useState } from "react";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Sliders,
  ChevronDown,
  ChevronUp,
  Plus,
  Lightbulb,
  Flag,
  Copy,
  Trash2,
  GripVertical,
  Mic,
  Send,
} from "lucide-react";
import { QuestionItem, QuestionType } from "@/lib/api";
import { getQuestionTypeMeta } from "./questionTypes";
import { AddContentMenu } from "./AddContentMenu";

export type EditorSelection =
  | { kind: "question"; id: string; childId?: string }
  | { kind: "welcome" }
  | { kind: "ending" };

interface SortableQuestionRowProps {
  question: QuestionItem;
  index: number;
  subLetter?: string;
  selected: boolean;
  selectedChildId?: string;
  hasChildren?: boolean;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
  canDelete: boolean;
  onSelect: () => void;
  onSelectChild?: (childId: string) => void;
  onReorderChild?: (fromIdx: number, toIdx: number) => void;
  onDeleteChild?: (childId: string) => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

function SortableQuestionRow({
  question,
  index,
  subLetter,
  selected,
  selectedChildId,
  hasChildren,
  isCollapsed,
  onToggleCollapse,
  canDelete,
  onSelect,
  onSelectChild,
  onReorderChild,
  onDeleteChild,
  onDuplicate,
  onDelete,
}: SortableQuestionRowProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: question.id });
  const meta = getQuestionTypeMeta(question.type, question.variant);
  const Icon = meta.Icon;

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.6 : 1,
  };

  return (
    <div ref={setNodeRef} style={style}>
      <div
        onClick={onSelect}
        className={`group flex items-center justify-between gap-1.5 rounded-[8px] py-1.5 cursor-pointer transition-colors ${
          subLetter ? "pl-3 pr-2" : "px-2"
        } ${
          selected && !selectedChildId
            ? "bg-[#F3EEFF] border border-[#DDD6FE] text-[#191919] font-semibold"
            : "text-[#191919] hover:bg-[#EFEFEF] border border-transparent"
        }`}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <button
            type="button"
            {...attributes}
            {...listeners}
            onClick={(e) => e.stopPropagation()}
            aria-label={`Reorder question ${index + 1}`}
            className="cursor-grab active:cursor-grabbing text-[#999999] opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
          >
            <GripVertical className="h-3 w-3" />
          </button>

          {hasChildren && onToggleCollapse ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleCollapse();
              }}
              aria-label={isCollapsed ? "Expand group" : "Collapse group"}
              className="rounded p-0.5 text-[#666666] hover:bg-black/5 shrink-0"
            >
              <ChevronDown
                className={`h-3 w-3 transition-transform ${
                  isCollapsed ? "-rotate-90" : ""
                }`}
              />
            </button>
          ) : null}

          <span
            className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px]"
            style={{ backgroundColor: meta.badgeBg, color: meta.badgeColor }}
          >
            <Icon className="h-3 w-3" />
          </span>

          <span className="text-[11px] font-semibold text-[#666666] shrink-0">
            {subLetter || index + 1}
          </span>

          <span className="truncate text-[13px] font-medium tracking-[-0.01em]">
            {question.title.trim() || "Untitled question"}
          </span>
        </div>

        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDuplicate();
            }}
            aria-label="Duplicate question"
            className="rounded p-0.5 text-[#666666] hover:bg-black/5 hover:text-[#29252B]"
          >
            <Copy className="h-3 w-3" />
          </button>
          {canDelete && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              aria-label="Delete question"
              className="rounded p-0.5 text-[#666666] hover:bg-rose-50 hover:text-rose-600"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          )}
        </div>
      </div>

      {/* Nested child fields (Contact Info, Address, Question Group) */}
      {hasChildren && !isCollapsed && question.children && (
        <div className="mt-0.5 space-y-0.5 pl-4">
          {question.children.map((child, cIdx) => {
            const cMeta = getQuestionTypeMeta(child.type, child.variant);
            const CIcon = cMeta.Icon;
            const cLetter = String.fromCharCode(65 + (cIdx % 26));
            const isChildSelected = selected && selectedChildId === child.id;
            return (
              <div
                key={child.id}
                onClick={() => onSelectChild?.(child.id)}
                className={`group/child flex items-center justify-between gap-1 rounded-[7px] px-2 py-1 cursor-pointer transition-colors ${
                  isChildSelected
                    ? "bg-[#F3EEFF] text-[#191919] font-semibold"
                    : "text-[#191919] hover:bg-[#EFEFEF]"
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px]"
                    style={{ backgroundColor: cMeta.badgeBg, color: cMeta.badgeColor }}
                  >
                    <CIcon className="h-3 w-3" />
                  </span>
                  <span className="text-[11px] font-semibold text-[#666666] shrink-0">
                    {cLetter}
                  </span>
                  <span className="truncate text-[12.5px] font-medium">
                    {child.title.trim() || "Untitled field"}
                  </span>
                </div>
                <div className="flex items-center gap-0.5 opacity-0 group-hover/child:opacity-100 transition-opacity shrink-0">
                  {cIdx > 0 && onReorderChild && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onReorderChild(cIdx, cIdx - 1);
                      }}
                      aria-label={`Move ${child.title} up`}
                      className="rounded p-0.5 text-[#666666] hover:bg-black/5"
                    >
                      <ChevronUp className="h-2.5 w-2.5" />
                    </button>
                  )}
                  {cIdx < (question.children?.length || 0) - 1 && onReorderChild && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onReorderChild(cIdx, cIdx + 1);
                      }}
                      aria-label={`Move ${child.title} down`}
                      className="rounded p-0.5 text-[#666666] hover:bg-black/5"
                    >
                      <ChevronDown className="h-2.5 w-2.5" />
                    </button>
                  )}
                  {(question.children?.length || 0) > 1 && onDeleteChild && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteChild(child.id);
                      }}
                      aria-label={`Remove ${child.title}`}
                      className="rounded p-0.5 text-[#666666] hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-2.5 w-2.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

export type LayoutMode = "universal" | "classic" | "card";
export type FormMode = "universal" | "lead_qualification" | "knowledge_quiz" | "match_quiz";

const LAYOUT_MODE_OPTIONS: Array<{
  id: string;
  label: string;
  desc: string;
  layoutMode?: LayoutMode;
  formMode?: FormMode;
}> = [
  { id: "universal", label: "Universal mode", desc: "Create any form.", layoutMode: "universal", formMode: "universal" },
  { id: "lead_qualification", label: "Lead qualification mode", desc: "Score and prioritize leads.", layoutMode: "universal", formMode: "lead_qualification" },
  { id: "knowledge_quiz", label: "Knowledge quiz mode", desc: "Set correct answers.", layoutMode: "universal", formMode: "knowledge_quiz" },
  { id: "match_quiz", label: "Match quiz mode", desc: "Assign answers to endings.", layoutMode: "universal", formMode: "match_quiz" },
  { id: "classic", label: "Classic mode", desc: "All questions on one page.", layoutMode: "classic", formMode: "universal" },
  { id: "card", label: "Card mode", desc: "Elevated card per question.", layoutMode: "card", formMode: "universal" },
];

interface LeftPagesPanelProps {
  questions: QuestionItem[];
  selection: EditorSelection;
  welcomeEnabled: boolean;
  layoutMode?: LayoutMode;
  formMode?: FormMode;
  onChangeLayoutMode?: (mode: LayoutMode) => void;
  onChangeFormMode?: (mode: FormMode) => void;
  onSelect: (sel: EditorSelection) => void;
  onAddQuestion: (type: QuestionType) => void;
  onOpenAddModal?: () => void;
  onDuplicateQuestion: (id: string) => void;
  onDeleteQuestion: (id: string) => void;
  onReorderQuestions: (activeId: string, overId: string) => void;
  onReorderChild?: (parentId: string, fromIdx: number, toIdx: number) => void;
  onDeleteChild?: (parentId: string, childId: string) => void;
  onEnableWelcome: () => void;
  onOpenAiModal: () => void;
}

export function LeftPagesPanel({
  questions,
  selection,
  welcomeEnabled,
  layoutMode = "universal",
  formMode = "universal",
  onChangeLayoutMode,
  onChangeFormMode,
  onSelect,
  onAddQuestion,
  onOpenAddModal,
  onDuplicateQuestion,
  onDeleteQuestion,
  onReorderQuestions,
  onReorderChild,
  onDeleteChild,
  onEnableWelcome,
  onOpenAiModal,
}: LeftPagesPanelProps) {
  const [modeMenuOpen, setModeMenuOpen] = useState(false);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const activeModeId =
    formMode && formMode !== "universal" ? formMode : layoutMode;
  const activeModeOption =
    LAYOUT_MODE_OPTIONS.find((m) => m.id === activeModeId) || LAYOUT_MODE_OPTIONS[0];

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (over && active.id !== over.id) {
      onReorderQuestions(String(active.id), String(over.id));
    }
  };

  return (
    <aside
      aria-label="Pages and Endings"
      className="hidden md:flex flex-col w-[229px] shrink-0 h-full gap-[10px] overflow-hidden"
    >
      {/* Universal mode selector (43px height) */}
      <div className="relative shrink-0">
        <button
          type="button"
          onClick={() => setModeMenuOpen((o) => !o)}
          className="flex h-[43px] w-full items-center justify-between rounded-[12px] bg-[#F6F6F6] px-3 text-[13px] font-semibold text-[#29252B] hover:bg-[#EFEFEF] transition-colors"
        >
          <span className="flex items-center gap-2">
            <Sliders className="h-3.5 w-3.5 text-[#666666]" />
            <span>{activeModeOption.label}</span>
          </span>
          <ChevronDown className="h-3.5 w-3.5 text-[#666666]" />
        </button>

        {modeMenuOpen && (
          <div className="absolute left-0 top-[48px] z-30 w-[240px] rounded-[10px] border border-[#E5E5E5] bg-white p-1.5 shadow-xl text-[12.5px]">
            {LAYOUT_MODE_OPTIONS.map((m) => {
              const selected = m.id === activeModeId;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    if (m.layoutMode) onChangeLayoutMode?.(m.layoutMode);
                    if (m.formMode) onChangeFormMode?.(m.formMode);
                    setModeMenuOpen(false);
                  }}
                  className={`w-full rounded-[7px] px-2.5 py-2 text-left transition-colors ${
                    selected ? "bg-[#F3F0F5] font-medium text-[#29252B]" : "hover:bg-[#F6F6F6]"
                  }`}
                >
                  <div>{m.label}</div>
                  <div className="text-[11px] font-normal text-[#66636A]">{m.desc}</div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Pages Panel */}
      <div className="flex-1 flex flex-col justify-between rounded-[12px] bg-[#F6F6F6] p-3 min-h-0 overflow-y-auto">
        <div>
          <p className="text-[11.5px] font-semibold uppercase tracking-wider text-[#666666] mb-2 px-1">
            Pages
          </p>

          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={questions.map((q) => q.id)}
              strategy={verticalListSortingStrategy}
            >
              <div className="space-y-1">
                {(() => {
                  const groupCounters: Record<string, number> = {};
                  return questions.map((q, idx) => {
                    const gid = q.groupId || "";
                    const isGroupStart =
                      Boolean(gid) && (idx === 0 || questions[idx - 1]?.groupId !== gid);
                    let subLetter: string | undefined;
                    if (gid) {
                      const pos = groupCounters[gid] ?? 0;
                      groupCounters[gid] = pos + 1;
                      subLetter = String.fromCharCode(65 + (pos % 26));
                    }
                    const isCollapsed = Boolean(gid && collapsedGroups[gid]);
                    return (
                      <React.Fragment key={q.id}>
                        {isGroupStart && (
                          <button
                            type="button"
                            onClick={() =>
                              setCollapsedGroups((prev) => ({
                                ...prev,
                                [gid]: !prev[gid],
                              }))
                            }
                            className="mt-1 flex w-full items-center justify-between rounded-[7px] px-2 py-1 text-left text-[12px] font-medium text-[#29252B] hover:bg-[#EBEBEB] transition-colors"
                          >
                            <span className="flex items-center gap-1.5 truncate">
                              <ChevronDown
                                className={`h-3 w-3 shrink-0 text-[#666666] transition-transform ${
                                  isCollapsed ? "-rotate-90" : ""
                                }`}
                              />
                              <span className="truncate">
                                {q.groupTitle || "Question Group"}
                              </span>
                            </span>
                          </button>
                        )}
                        {!isCollapsed && (
                          <SortableQuestionRow
                            question={q}
                            index={idx}
                            subLetter={subLetter}
                            selected={selection.kind === "question" && selection.id === q.id}
                            selectedChildId={
                              selection.kind === "question" && selection.id === q.id
                                ? selection.childId
                                : undefined
                            }
                            hasChildren={Boolean(q.children && q.children.length > 0)}
                            isCollapsed={Boolean(collapsedGroups[q.id])}
                            onToggleCollapse={() =>
                              setCollapsedGroups((prev) => ({
                                ...prev,
                                [q.id]: !prev[q.id],
                              }))
                            }
                            canDelete={questions.length > 1}
                            onSelect={() => onSelect({ kind: "question", id: q.id })}
                            onSelectChild={(childId) =>
                              onSelect({ kind: "question", id: q.id, childId })
                            }
                            onReorderChild={
                              onReorderChild
                                ? (fromIdx, toIdx) => onReorderChild(q.id, fromIdx, toIdx)
                                : undefined
                            }
                            onDeleteChild={
                              onDeleteChild
                                ? (childId) => onDeleteChild(q.id, childId)
                                : undefined
                            }
                            onDuplicate={() => onDuplicateQuestion(q.id)}
                            onDelete={() => onDeleteQuestion(q.id)}
                          />
                        )}
                      </React.Fragment>
                    );
                  });
                })()}
              </div>
            </SortableContext>
          </DndContext>

          <div className="relative mt-2">
            <button
              type="button"
              onClick={() => {
                if (onOpenAddModal) {
                  onOpenAddModal();
                } else {
                  setAddMenuOpen((o) => !o);
                }
              }}
              className="flex h-[32px] w-full items-center justify-center gap-1.5 rounded-[8px] border border-[#E5E5E5] bg-[#F6F6F6] px-2 text-[12.5px] font-normal text-[#29252B] hover:bg-[#EBEBEB] transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add content</span>
            </button>
            {!onOpenAddModal && (
              <AddContentMenu
                open={addMenuOpen}
                onClose={() => setAddMenuOpen(false)}
                onSelectType={onAddQuestion}
              />
            )}
          </div>
        </div>

        {/* Welcome Screen Control at bottom of Pages */}
        <div className="pt-3 mt-3">
          {welcomeEnabled ? (
            <button
              type="button"
              onClick={() => onSelect({ kind: "welcome" })}
              className={`flex w-full items-center justify-between rounded-[8px] px-2.5 py-2 text-[12.5px] transition-colors ${
                selection.kind === "welcome"
                  ? "bg-[#EBEBEB] font-medium text-[#29252B]"
                  : "bg-white/70 text-[#29252B] hover:bg-[#EBEBEB]"
              }`}
            >
              <span className="flex items-center gap-2">
                <Lightbulb className="h-3.5 w-3.5 text-[#D97706]" />
                <span>Welcome screen</span>
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onEnableWelcome}
              className="flex w-full items-center justify-between rounded-[8px] border border-dashed border-[#D0CFD4] bg-white/50 px-2.5 py-2 text-[12px] text-[#666666] hover:border-[#29252B]/40 hover:text-[#29252B] transition-colors"
            >
              <span className="flex items-center gap-1.5">
                <Lightbulb className="h-3.5 w-3.5 text-[#666666]" />
                <span>Add Welcome Screen</span>
              </span>
              <span className="inline-flex h-4 w-4 items-center justify-center rounded border border-[#D4D2D6] bg-white">
                <Plus className="h-2.5 w-2.5" />
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Small resize handle divider */}
      <div className="flex justify-center py-0.5 shrink-0" aria-hidden="true">
        <div className="h-1 w-8 rounded-full bg-[#E5E5E5]" />
      </div>

      {/* Endings Panel (~240px height) */}
      <div className="h-[210px] xl:h-[240px] rounded-[12px] bg-[#F6F6F6] p-3 shrink-0 flex flex-col">
        <div className="flex items-center justify-between mb-2 px-0.5">
          <span className="text-[13px] font-medium text-[#29252B]">Endings</span>
          <button
            type="button"
            onClick={() => onSelect({ kind: "ending" })}
            aria-label="Edit ending screen"
            className="inline-flex h-5 w-5 items-center justify-center rounded-[5px] border border-[#E5E5E5] bg-white text-[#666666] hover:text-[#29252B]"
          >
            <Plus className="h-3 w-3" />
          </button>
        </div>

        <button
          type="button"
          onClick={() => onSelect({ kind: "ending" })}
          className={`flex w-full items-center justify-between rounded-[8px] px-2.5 py-2 text-[13px] transition-colors ${
            selection.kind === "ending"
              ? "bg-[#EBEBEB] font-medium text-[#29252B]"
              : "hover:bg-[#EBEBEB]/70 text-[#29252B]"
          }`}
        >
          <span className="flex items-center gap-2">
            <span className="inline-flex h-5 w-5 items-center justify-center rounded-[5px] bg-[#E5F4F2] text-[#1F7A70]">
              <Flag className="h-3 w-3" />
            </span>
            <span className="text-[11px] font-semibold text-[#666666]">A</span>
            <span>Ending screen</span>
          </span>
        </button>
      </div>

      {/* Bottom-left Collapsed AI Composer */}
      <button
        type="button"
        onClick={onOpenAiModal}
        className="flex h-[44px] w-full items-center justify-between rounded-[12px] border border-[#E6DAF5] bg-white px-3 text-left shadow-[0_2px_10px_rgba(143,67,238,0.08)] transition-colors hover:border-[#C8A8E9] shrink-0"
      >
        <span className="flex items-center gap-2 text-[13px] text-[#666666] truncate">
          <Mic className="h-3.5 w-3.5 text-[#666666] shrink-0" />
          <span className="truncate">Ask Formfield AI</span>
        </span>
        <span className="inline-flex h-6 w-6 items-center justify-center rounded-[6px] bg-[#F4EDFC] text-[#8F43EE] shrink-0">
          <Send className="h-3 w-3" />
        </span>
      </button>
    </aside>
  );
}
