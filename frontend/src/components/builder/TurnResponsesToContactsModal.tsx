"use client";

import React, { useMemo, useState } from "react";
import { AlertTriangle, Trash2, Plus, X, Mail, User, Phone, Building2, Globe, MapPin } from "lucide-react";
import { QuestionItem } from "@/lib/api";

export const CONTACT_PROPERTY_OPTIONS: Array<{
  id: string;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "email", label: "Email", Icon: Mail },
  { id: "first_name", label: "First name", Icon: User },
  { id: "last_name", label: "Last name", Icon: User },
  { id: "phone", label: "Phone number", Icon: Phone },
  { id: "company", label: "Company", Icon: Building2 },
  { id: "website", label: "Website", Icon: Globe },
  { id: "address", label: "Address", Icon: MapPin },
];

export interface PropertyMappingRow {
  rowId: string;
  questionId: string;
  property: string;
}

interface TurnResponsesToContactsModalProps {
  open: boolean;
  questions: QuestionItem[];
  syncEnabled: boolean;
  onClose: () => void;
  onSave: (syncEnabled: boolean, mappings: Array<{ questionId: string; property: string }>) => void;
}

function flattenQuestions(questions: QuestionItem[]): Array<{ id: string; label: string; contactProperty?: string; type: string }> {
  const flat: Array<{ id: string; label: string; contactProperty?: string; type: string }> = [];
  questions.forEach((q, idx) => {
    if (q.children && q.children.length > 0) {
      q.children.forEach((child, cIdx) => {
        const letter = String.fromCharCode(65 + cIdx);
        flat.push({
          id: child.id,
          label: `${idx + 1}${letter}. ${child.title || "Untitled field"}`,
          contactProperty: child.contactProperty,
          type: child.type,
        });
      });
    } else {
      flat.push({
        id: q.id,
        label: `${idx + 1}. ${q.title || "Untitled question"}`,
        contactProperty: q.contactProperty,
        type: q.type,
      });
    }
  });
  return flat;
}

export function TurnResponsesToContactsModal(props: TurnResponsesToContactsModalProps) {
  if (!props.open) return null;
  return <TurnResponsesToContactsModalInner {...props} />;
}

function TurnResponsesToContactsModalInner({
  questions,
  syncEnabled,
  onClose,
  onSave,
}: TurnResponsesToContactsModalProps) {
  const flat = useMemo(() => flattenQuestions(questions), [questions]);

  const [syncDraft, setSyncDraft] = useState<boolean>(syncEnabled);
  const [rows, setRows] = useState<PropertyMappingRow[]>(() => {
    const initial: PropertyMappingRow[] = [];
    flat.forEach((item, i) => {
      if (item.contactProperty) {
        initial.push({
          rowId: `map-${i}-${item.id}`,
          questionId: item.id,
          property: item.contactProperty,
        });
      } else if (item.type === "email" && !initial.some((r) => r.property === "email")) {
        initial.push({
          rowId: `map-${i}-${item.id}`,
          questionId: item.id,
          property: "email",
        });
      }
    });
    if (initial.length === 0) {
      initial.push({ rowId: "map-default-0", questionId: "", property: "email" });
    }
    return initial;
  });

  const validQuestionIds = useMemo(() => new Set(flat.map((f) => f.id)), [flat]);
  const hasMissingField = rows.some(
    (r) => !r.questionId || !validQuestionIds.has(r.questionId)
  );
  const hasEmailMapped = rows.some(
    (r) => r.property === "email" && r.questionId && validQuestionIds.has(r.questionId)
  );
  const showMappingIssue = syncDraft && (hasMissingField || !hasEmailMapped);

  const handleAddRow = () => {
    const usedProps = new Set(rows.map((r) => r.property));
    const nextProp =
      CONTACT_PROPERTY_OPTIONS.find((p) => !usedProps.has(p.id))?.id || "first_name";
    setRows((prev) => [
      ...prev,
      {
        rowId: `map-${Date.now()}-${prev.length}`,
        questionId: "",
        property: nextProp,
      },
    ]);
  };

  const handleSave = () => {
    const cleaned = rows
      .filter((r) => r.questionId && validQuestionIds.has(r.questionId) && r.property)
      .map((r) => ({ questionId: r.questionId, property: r.property }));
    onSave(syncDraft, cleaned);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#29252B]/65 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Turn responses into contacts"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[660px] rounded-[14px] bg-white text-[#29252B] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 pt-5 pb-3">
          <h2 className="text-[19px] font-medium tracking-[-0.01em] text-[#29252B]">
            Turn responses into contacts
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-[6px] p-1.5 text-[#66636A] hover:bg-[#F3F3F3] hover:text-[#29252B]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="px-6 py-3 space-y-5 max-h-[72vh] overflow-y-auto">
          {/* Sync to contacts toggle */}
          <div className="flex items-start justify-between gap-6">
            <div>
              <h3 className="text-[14px] font-semibold text-[#29252B]">
                Sync to contacts
              </h3>
              <p className="mt-1 text-[12.5px] leading-[1.45] text-[#66636A]">
                Create and update contacts automatically from new responses.
                Your form data becomes available in Contacts across your workspace.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={syncDraft}
              aria-label="Sync to contacts"
              onClick={() => setSyncDraft((v) => !v)}
              className={`mt-0.5 relative inline-flex h-[20px] w-[36px] shrink-0 items-center rounded-full transition-colors ${
                syncDraft ? "bg-[#29252B]" : "bg-[#D4D4D8]"
              }`}
            >
              <span
                className={`inline-block h-[16px] w-[16px] transform rounded-full bg-white shadow-xs transition-transform ${
                  syncDraft ? "translate-x-[18px]" : "translate-x-[2px]"
                }`}
              />
            </button>
          </div>

          {/* Property mapping */}
          <div>
            <h3 className="text-[14px] font-semibold text-[#29252B]">
              Property mapping
            </h3>
            <p className="mt-1 text-[12.5px] leading-[1.45] text-[#66636A]">
              Match each question to a contact property to organize your form
              data. Mapping updates take effect immediately on publish.
            </p>

            {/* Amber Property Mapping Issue Banner */}
            {showMappingIssue && (
              <div className="mt-3.5 flex items-start gap-3 rounded-[10px] border border-[#E5C98B] bg-[#FFFBEB] px-4 py-3 text-[12.5px] text-[#5C4613]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#B45309]" />
                <div>
                  <p className="font-semibold text-[#29252B]">
                    Property mapping issue
                  </p>
                  <p className="mt-0.5 leading-[1.45] text-[#555046]">
                    {!hasEmailMapped
                      ? "Map an Email question to sync new respondents into Contacts, or delete unused mapping rows."
                      : "One or more mapped fields are not selected or no longer exist. Map another form field or delete the row."}
                  </p>
                </div>
              </div>
            )}

            {/* Mapping Table */}
            <div className="mt-4 space-y-2.5">
              <div className="grid grid-cols-12 gap-3 text-[12px] font-medium text-[#29252B]">
                <div className="col-span-6">Questions</div>
                <div className="col-span-5">Contact properties</div>
                <div className="col-span-1" />
              </div>

              {rows.map((row) => (
                <div key={row.rowId} className="grid grid-cols-12 items-center gap-3">
                  <div className="col-span-6">
                    <select
                      value={row.questionId}
                      onChange={(e) => {
                        const val = e.target.value;
                        setRows((prev) =>
                          prev.map((r) =>
                            r.rowId === row.rowId ? { ...r, questionId: val } : r
                          )
                        );
                      }}
                      className="h-[36px] w-full rounded-[8px] border border-[#D4D4D8] bg-white px-2.5 text-[12.5px] text-[#29252B] focus:border-[#3B323F] focus:outline-none"
                    >
                      <option value="">Select form question</option>
                      {flat.map((q) => (
                        <option key={q.id} value={q.id}>
                          {q.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="col-span-5">
                    <select
                      value={row.property}
                      onChange={(e) => {
                        const val = e.target.value;
                        setRows((prev) =>
                          prev.map((r) =>
                            r.rowId === row.rowId ? { ...r, property: val } : r
                          )
                        );
                      }}
                      className="h-[36px] w-full rounded-[8px] border border-[#D4D4D8] bg-white px-2.5 text-[12.5px] text-[#29252B] focus:border-[#3B323F] focus:outline-none"
                    >
                      {CONTACT_PROPERTY_OPTIONS.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="col-span-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() =>
                        setRows((prev) => prev.filter((r) => r.rowId !== row.rowId))
                      }
                      aria-label="Delete property mapping"
                      className="rounded-[6px] p-1.5 text-[#D94F4F] hover:bg-rose-50 transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}

              <button
                type="button"
                onClick={handleAddRow}
                className="mt-1 inline-flex items-center gap-1.5 rounded-[7px] px-1.5 py-1 text-[12.5px] font-medium text-[#29252B] hover:bg-[#F5F5F7] transition-colors"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Map a new property</span>
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2.5 border-t border-[#EFEFEF] px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            className="h-[34px] rounded-[8px] px-4 text-[12.5px] font-medium text-[#29252B] hover:bg-[#F3F3F3] transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="h-[34px] rounded-[8px] bg-[#3B323F] px-4 text-[12.5px] font-medium text-white hover:bg-[#29252B] transition-colors"
          >
            Update
          </button>
        </div>
      </div>
    </div>
  );
}
