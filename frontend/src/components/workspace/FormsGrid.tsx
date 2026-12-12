"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";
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
  const reducedMotion = useReducedMotion();
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
      {forms.map((form, idx) => (
        <motion.div
          key={form.id}
          initial={reducedMotion ? false : { opacity: 0, y: 10, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{
            duration: 0.24,
            delay: Math.min(idx * 0.04, 0.28),
            ease: [0.22, 1, 0.36, 1],
          }}
          whileHover={reducedMotion ? undefined : { y: -3 }}
          whileTap={reducedMotion ? undefined : { scale: 0.99 }}
          onClick={() => onOpen(form)}
          className="flex flex-col justify-between rounded-[12px] border border-[#EAEAEF] bg-white p-4 cursor-pointer transition-colors duration-150 hover:border-[#D5D1DD] hover:shadow-[0_8px_22px_rgba(41,37,43,0.06)]"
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
        </motion.div>
      ))}
    </div>
  );
}
