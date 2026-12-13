"use client";

import React from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { QUESTION_TYPE_LIST } from "./questionTypes";
import { QuestionType } from "@/lib/api";

interface AddContentMenuProps {
  open: boolean;
  onClose: () => void;
  onSelectType: (type: QuestionType, variant?: string) => void;
}

export function AddContentMenu({
  open,
  onClose,
  onSelectType,
}: AddContentMenuProps) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <AnimatePresence>
      {open && (
        <>
          <div
            className="fixed inset-0 z-30"
            onClick={onClose}
            aria-hidden="true"
          />
          <motion.div
            role="menu"
            aria-label="Add question type"
            initial={prefersReducedMotion ? false : { opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className="absolute left-0 top-10 z-40 w-[260px] rounded-[12px] border border-[#E5E5E5] bg-white p-2 shadow-xl"
          >
            <p className="px-2 py-1 text-[11px] font-medium uppercase tracking-wider text-[#666666]">
              Question types
            </p>
            <div className="mt-1 grid grid-cols-1 gap-0.5">
              {QUESTION_TYPE_LIST.map((item) => {
                const Icon = item.Icon;
                return (
                  <button
                    key={`${item.type}-${item.variant || "default"}`}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      onSelectType(item.type, item.variant);
                      onClose();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-left text-[13px] text-[#29252B] transition-colors hover:bg-[#F6F6F6]"
                  >
                    <span
                      className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[6px]"
                      style={{
                        backgroundColor: item.badgeBg,
                        color: item.badgeColor,
                      }}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
