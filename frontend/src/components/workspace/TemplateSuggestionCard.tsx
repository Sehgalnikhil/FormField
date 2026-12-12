"use client";

import React from "react";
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
  return (
    <div className="relative flex min-h-[100px] flex-col justify-between rounded-[10px] border border-[#ECECEC] bg-[#FAFAFA] px-4 py-3.5 transition-colors hover:border-[#DFD8EA]">
      <button
        type="button"
        onClick={() => onDismiss(template.id)}
        aria-label={`Dismiss ${template.title} suggestion`}
        className="absolute right-2.5 top-2.5 rounded p-0.5 text-[#888888] hover:bg-black/5 hover:text-[#29252B]"
      >
        <X className="h-3.5 w-3.5" />
      </button>

      <div className="flex items-start gap-2.5 pr-6">
        <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#8F43EE]" />
        <p className="text-[13px] leading-[1.4] text-[#29252B] line-clamp-2">
          {template.title}: {template.description}
        </p>
      </div>

      <div className="mt-2.5 pl-6">
        <button
          type="button"
          onClick={() => onCreate(template)}
          disabled={creating}
          className="inline-flex items-center gap-1.5 rounded-[7px] border border-[#E5E5E5] bg-white px-2.5 py-1 text-[12px] font-normal text-[#29252B] hover:bg-[#F3F3F3] disabled:opacity-50 transition-colors"
        >
          {creating && <Loader2 className="h-3 w-3 animate-spin" />}
          <span>Create form</span>
        </button>
      </div>
    </div>
  );
}
