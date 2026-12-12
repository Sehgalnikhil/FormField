"use client";

import React from "react";

interface ResponseUsageIndicatorProps {
  totalResponses: number;
  demoLimit?: number;
  onAction: () => void;
}

export function ResponseUsageIndicator({
  totalResponses,
  demoLimit = 100,
  onAction,
}: ResponseUsageIndicatorProps) {
  const pct = Math.min(100, Math.round((totalResponses / demoLimit) * 100));

  return (
    <div className="border-t border-[#E5E5E5] pt-3.5 space-y-2.5">
      <div className="flex items-center justify-between text-[12px] text-[#666666]">
        <span>Responses collected</span>
        <span className="font-medium text-[#29252B]">
          {totalResponses} / {demoLimit}
        </span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-[#EBEBEB] overflow-hidden">
        <div
          className="h-full rounded-full bg-[#3C323F] transition-all duration-300"
          style={{ width: `${Math.max(4, pct)}%` }}
        />
      </div>
      <button
        type="button"
        onClick={onAction}
        className="w-full rounded-[7px] border border-[#E5E5E5] bg-white py-1.5 text-[12px] font-medium text-[#29252B] hover:bg-[#F6F6F6] transition-colors"
      >
        Increase response limit
      </button>
    </div>
  );
}
