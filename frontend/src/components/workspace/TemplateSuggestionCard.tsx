"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Sparkles, X, Loader2 } from "lucide-react";

export interface TemplateSuggestion {
  id: string;
  title: string;
  description: string;
}

interface TemplateSuggestionCardProps {
  template: TemplateSuggestion;
  creating: boolean;
  onCreate: (template: TemplateSuggestion) => void;
  onDismiss: (id: string) => void;
}

export function TemplateSuggestionCard({
  template,
  creating,
  onCreate,
  onDismiss,
}: TemplateSuggestionCardProps) {
  const reducedMotion = useReducedMotion();
  return (
    <motion.div
      initial={reducedMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={reducedMotion ? undefined : { y: -2 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      className="relative flex min-h-[104px] flex-col justify-between rounded-[12px] border border-[#EAEAEF] bg-[#FAFAFC] px-4 py-3.5 transition-colors duration-150 hover:border-[#D9C8F0] hover:bg-white hover:shadow-[0_6px_18px_rgba(143,67,238,0.07)]"
    >
      <button
        type="button"
        onClick={() => onDismiss(template.id)}
        aria-label={`Dismiss ${template.title} suggestion`}
        className="absolute right-2.5 top-2.5 rounded p-0.5 text-[#8E8A94] hover:bg-black/5 hover:text-[#29252B]"
      >
        <X className="h-3.5 w-3.5" />
      </button>

      <div className="flex items-start gap-2.5 pr-6">
        <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] bg-[#F3EAFB] text-[#8F43EE]">
          <Sparkles className="h-3.5 w-3.5" />
        </span>
        <p className="text-[13px] leading-[1.45] text-[#55525B] line-clamp-2">
          <span className="font-medium text-[#29252B]">{template.title}:</span>{" "}
          {template.description}
        </p>
      </div>

      <div className="mt-3 pl-8.5">
        <button
          type="button"
          onClick={() => onCreate(template)}
          disabled={creating}
          className="inline-flex items-center gap-1.5 rounded-[7px] border border-[#E2E1E6] bg-white px-3 py-1 text-[12px] font-medium text-[#29252B] shadow-2xs hover:border-[#3C323F] hover:bg-[#3C323F] hover:text-white disabled:opacity-50 transition-colors"
        >
          {creating && <Loader2 className="h-3 w-3 animate-spin" />}
          <span>Create form</span>
        </button>
      </div>
    </motion.div>
  );
}
