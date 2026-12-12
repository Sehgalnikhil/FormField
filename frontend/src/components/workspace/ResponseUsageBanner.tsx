"use client";

import React from "react";
import { Sparkles, X } from "lucide-react";

interface ResponseUsageBannerProps {
  totalResponses: number;
  visible: boolean;
  onDismiss: () => void;
  onAction: () => void;
}

export function ResponseUsageBanner({
  totalResponses,
  visible,
  onDismiss,
  onAction,
}: ResponseUsageBannerProps) {
  if (!visible) return null;

  return (
    <div
      role="status"
      className="mx-4 mb-1 flex min-h-[50px] items-center justify-between gap-3 rounded-[12px] border border-[#C6E3DF] bg-[#EFF8F7] px-4 py-2 text-[13px] text-[#29252B]"
    >
      <div className="w-4 hidden sm:block" />

      <div className="flex flex-wrap items-center justify-center gap-2.5 text-center">
        <Sparkles className="h-4 w-4 text-[#1F7A70] shrink-0" aria-hidden="true" />
        <span>
          <span className="font-medium">{totalResponses}</span> responses collected ·{" "}
          <span className="text-[#4F6865]">
            Demo plan allowance: 100 responses/month (illustrative)
          </span>
        </span>
        <button
          type="button"
          onClick={onAction}
          className="rounded-[7px] bg-[#3C323F] px-3 py-1.5 text-[12px] font-medium text-white hover:bg-[#29252B] transition-colors"
        >
          View demo plans
        </button>
      </div>

      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss response usage banner"
        className="rounded p-1 text-[#556B68] hover:bg-black/5 hover:text-[#29252B]"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
