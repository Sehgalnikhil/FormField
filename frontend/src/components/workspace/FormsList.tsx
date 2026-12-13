"use client";

import React from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { Puzzle } from "lucide-react";
import { FormRecord } from "@/lib/api";
import { FormContextMenu } from "./FormContextMenu";

const THUMB_PALETTE = [
  { bg: "#F3EAFB", fg: "#7C3AED" },
  { bg: "#FCE7F3", fg: "#BE185D" },
  { bg: "#E6F0FA", fg: "#1D4ED8" },
  { bg: "#E6F4EE", fg: "#137A63" },
  { bg: "#FEF3C7", fg: "#B45309" },
  { bg: "#3C323F", fg: "#FFFFFF" },
];

function getThumbColors(form: FormRecord) {
  const bg = (form.theme?.background || "").toUpperCase();
  if (bg && bg !== "#FFFFFF" && bg !== "#FAF9FB") {
    return { bg: form.theme.background, fg: form.theme.textColor || "#FFFFFF" };
  }
  let hash = 0;
  for (let i = 0; i < form.id.length; i += 1) {
    hash = (hash * 31 + form.id.charCodeAt(i)) % THUMB_PALETTE.length;
  }
  return THUMB_PALETTE[Math.abs(hash) % THUMB_PALETTE.length];
}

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
  const reducedMotion = useReducedMotion();
  return (
    <div className="space-y-2">
      {/* Compact Column Headers */}
      <div className="hidden md:grid grid-cols-12 items-center px-3.5 py-1 text-[12px] font-medium tracking-[0.01em] text-[#7A7580]">
        <div className="col-span-5" />
        <div className="col-span-1 text-center">Contacts</div>
        <div className="col-span-1 text-center">Responses</div>
        <div className="col-span-2 text-center">Completed</div>
        <div className="col-span-1 text-center">Updated</div>
        <div className="col-span-1 text-center">Integrations</div>
        <div className="col-span-1 text-right" />
      </div>

      {/* Form Rows */}
      <div className="space-y-2">
        {forms.map((form, idx) => {
          const updatedLabel = new Date(form.updatedAt).toLocaleDateString(
            undefined,
            { month: "short", day: "numeric" }
          );
          const completionLabel = form.responseCount > 0 ? "100%" : "—";
          const thumb = getThumbColors(form);

          return (
            <motion.div
              key={form.id}
              initial={reducedMotion ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.22,
                delay: Math.min(idx * 0.03, 0.24),
                ease: [0.22, 1, 0.36, 1],
              }}
              whileHover={reducedMotion ? undefined : { x: 2 }}
              onClick={() => onOpen(form)}
              className="group grid grid-cols-12 items-center h-[48px] rounded-[11px] border border-[#EAEAEF] bg-white px-3.5 cursor-pointer transition-all duration-150 hover:border-[#D5D1DD] hover:shadow-[0_3px_12px_rgba(41,37,43,0.04)]"
            >
              {/* Form Name + Thumbnail */}
              <div className="col-span-8 md:col-span-5 flex items-center gap-3 min-w-0 pr-2">
                <span
                  className="h-7 w-7 shrink-0 rounded-[7px] flex items-center justify-center text-[11.5px] font-semibold border border-black/5 shadow-2xs"
                  style={{
                    backgroundColor: thumb.bg,
                    color: thumb.fg,
                  }}
                >
                  {form.title.charAt(0).toUpperCase()}
                </span>
                <span className="text-[14px] font-semibold tracking-[-0.01em] text-[#191919] truncate group-hover:text-black">
                  {form.title}
                </span>
                {form.status === "published" ? (
                  <span className="shrink-0 rounded-full border border-[#C6E3DF] bg-[#EFF8F7] px-2 py-0.5 text-[10.5px] font-semibold text-[#1F7A70]">
                    Live
                  </span>
                ) : (
                  <span className="shrink-0 rounded-full bg-[#F3F2F5] px-2 py-0.5 text-[10.5px] font-semibold text-[#6B6670]">
                    Draft
                  </span>
                )}
              </div>

              {/* Contacts */}
              <div className="hidden md:block col-span-1 text-center text-[13px] font-medium tabular-nums text-[#555555]">
                {form.responseCount > 0 ? form.responseCount : "—"}
              </div>

              {/* Responses */}
              <div className="hidden md:block col-span-1 text-center text-[13px] font-semibold tabular-nums text-[#191919]">
                {form.responseCount > 0 ? form.responseCount : "—"}
              </div>

              {/* Completed */}
              <div className="hidden md:block col-span-2 text-center text-[13px] font-semibold tabular-nums text-[#191919]">
                {completionLabel}
              </div>

              {/* Updated */}
              <div className="hidden md:block col-span-1 text-center text-[12.5px] font-medium tabular-nums text-[#6B6670]">
                {updatedLabel}
              </div>

              {/* Integrations */}
              <div className="hidden md:flex col-span-1 justify-center">
                <Link
                  href={`/builder/${form.id}?tab=connect`}
                  onClick={(e) => e.stopPropagation()}
                  title="Configure form integrations"
                  aria-label={`Configure integrations for ${form.title}`}
                  className="rounded-md p-1.5 text-[#88858E] hover:bg-[#F3F2F5] hover:text-[#29252B] transition-colors"
                >
                  <Puzzle className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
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
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
