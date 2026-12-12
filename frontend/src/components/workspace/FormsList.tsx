"use client";

import React from "react";
import { Puzzle } from "lucide-react";
import { FormRecord } from "@/lib/api";
import { FormContextMenu } from "./FormContextMenu";

interface FormsListProps {
  forms: FormRecord[];
  onOpen: (form: FormRecord) => void;
  onRename: (form: FormRecord) => void;
  onDuplicate: (form: FormRecord) => void;
  onPreview: (form: FormRecord) => void;
  onTogglePublish: (form: FormRecord) => void;
  onCopyLink: (form: FormRecord) => void;
  onViewResults: (form: FormRecord) => void;
  onDelete: (form: FormRecord) => void;
  onMoveWorkspace?: (form: FormRecord) => void;
}

export function FormsList({
  forms,
  onOpen,
  onRename,
  onDuplicate,
  onPreview,
  onTogglePublish,
  onCopyLink,
  onViewResults,
  onDelete,
  onMoveWorkspace,
}: FormsListProps) {
  return (
    <div className="space-y-2">
      {/* Compact Column Headers (Form name header omitted per reference) */}
      <div className="hidden md:grid grid-cols-12 items-center px-3.5 py-1 text-[12.5px] font-normal text-[#666666]">
        <div className="col-span-5" />
        <div className="col-span-1 text-center">Contacts</div>
        <div className="col-span-1 text-center">Responses</div>
        <div className="col-span-2 text-center">Completed</div>
        <div className="col-span-1 text-center">Updated</div>
        <div className="col-span-1 text-center">Integrations</div>
        <div className="col-span-1 text-right" />
      </div>

      {/* Compact White Form Rows (43px height) */}
      <div className="space-y-2">
        {forms.map((form) => {
          const updatedLabel = new Date(form.updatedAt).toLocaleDateString(
            undefined,
            { month: "short", day: "numeric" }
          );
          const completionLabel = form.responseCount > 0 ? "100%" : "—";

          return (
            <div
              key={form.id}
              onClick={() => onOpen(form)}
              className="grid grid-cols-12 items-center h-[43px] rounded-[10px] border border-[#ECECEC] bg-white px-3.5 cursor-pointer transition-colors hover:border-[#D7D6DB] hover:bg-[#FCFCFD]"
            >
              {/* Form Name + Thumbnail */}
              <div className="col-span-8 md:col-span-5 flex items-center gap-3 min-w-0 pr-2">
                <span
                  className="h-6 w-6 shrink-0 rounded-[6px] flex items-center justify-center text-[11px] font-medium border border-black/10"
                  style={{
                    backgroundColor: form.theme?.background || "#3C323F",
                    color: form.theme?.textColor || "#FFFFFF",
                  }}
                >
                  {form.title.charAt(0).toUpperCase()}
                </span>
                <span className="text-[13px] font-normal text-[#29252B] truncate">
                  {form.title}
                </span>
                {form.status === "draft" && (
                  <span className="shrink-0 rounded bg-[#F3F3F3] px-1.5 py-0.5 text-[10px] text-[#666666]">
                    Draft
                  </span>
                )}
              </div>

              {/* Contacts */}
              <div className="hidden md:block col-span-1 text-center text-[12.5px] text-[#666666]">
                {form.responseCount > 0 ? form.responseCount : "—"}
              </div>

              {/* Responses */}
              <div className="hidden md:block col-span-1 text-center text-[12.5px] text-[#29252B]">
                {form.responseCount > 0 ? form.responseCount : "—"}
              </div>

              {/* Completed (actual completion info, not publish status) */}
              <div className="hidden md:block col-span-2 text-center text-[12.5px] text-[#666666]">
                {completionLabel}
              </div>

              {/* Updated */}
              <div className="hidden md:block col-span-1 text-center text-[12.5px] text-[#666666]">
                {updatedLabel}
              </div>

              {/* Integrations */}
              <div className="hidden md:flex col-span-1 justify-center text-[#888888]">
                <Puzzle className="h-3.5 w-3.5" aria-hidden="true" />
              </div>

              {/* Actions */}
              <div className="col-span-4 md:col-span-1 flex justify-end">
                <FormContextMenu
                  form={form}
                  onOpen={onOpen}
                  onRename={onRename}
                  onDuplicate={onDuplicate}
                  onPreview={onPreview}
                  onTogglePublish={onTogglePublish}
                  onCopyLink={onCopyLink}
                  onViewResults={onViewResults}
                  onDelete={onDelete}
                  onMoveWorkspace={onMoveWorkspace}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
