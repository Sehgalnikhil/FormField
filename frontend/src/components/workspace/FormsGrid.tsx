"use client";

import React from "react";
import { FormRecord } from "@/lib/api";
import { FormContextMenu } from "./FormContextMenu";

interface FormsGridProps {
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

export function FormsGrid({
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
}: FormsGridProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
      {forms.map((form) => (
        <div
          key={form.id}
          onClick={() => onOpen(form)}
          className="flex flex-col justify-between rounded-[10px] border border-[#E5E5E5] bg-white p-4 cursor-pointer transition-colors hover:border-[#D0CFD4]"
        >
          <div className="flex items-start justify-between gap-2">
            <span
              className="h-8 w-8 rounded-[7px] flex items-center justify-center text-[12px] font-semibold"
              style={{
                backgroundColor: form.theme?.background || "#3C323F",
                color: form.theme?.textColor || "#FFFFFF",
              }}
            >
              {form.title.charAt(0).toUpperCase()}
            </span>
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

          <div className="mt-4">
            <p className="text-[14px] font-medium text-[#29252B] truncate">
              {form.title}
            </p>
            <div className="mt-2 flex items-center justify-between text-[11.5px] text-[#666666]">
              <span>{form.responseCount} responses</span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10.5px] font-medium ${
                  form.status === "published"
                    ? "bg-[#EFF8F7] text-[#1F7A70]"
                    : "bg-[#F3F3F3] text-[#666666]"
                }`}
              >
                {form.status === "published" ? "Published" : "Draft"}
              </span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
