"use client";

import React from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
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
  const reducedMotion = useReducedMotion();
  const pct = Math.min(100, Math.max(4, Math.round((totalResponses / 100) * 100)));

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          role="status"
          initial={reducedMotion ? false : { opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={reducedMotion ? undefined : { opacity: 0, height: 0, marginBottom: 0 }}
          transition={{ duration: 0.2 }}
          className="mx-4 mb-1.5 flex min-h-[50px] items-center justify-between gap-3 rounded-[14px] border border-[#E2E0EC] bg-gradient-to-r from-[#FAF8FF] via-[#F4F9F8] to-[#F0FDFA] px-4 py-2 text-[#191919] shadow-[0_2px_10px_rgba(25,25,25,0.03)]"
        >
          <div className="w-5 hidden sm:block" />

          <div className="flex flex-wrap items-center justify-center gap-3 text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#047857]">
              <Sparkles className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>{totalResponses} / 100</span>
            </span>

            <div className="flex items-center gap-2.5">
              <span className="text-[13.5px] font-semibold tracking-[-0.01em] text-[#191919]">
                {totalResponses} responses collected
              </span>
              <span className="hidden md:inline-block h-1.5 w-20 overflow-hidden rounded-full bg-[#E2E8F0]">
                <motion.span
                  initial={reducedMotion ? false : { width: 0 }}
                  animate={{ width: `${pct}%` }}
                  transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                  className="block h-full rounded-full bg-gradient-to-r from-[#7C3AED] to-[#0D9488]"
                />
              </span>
              <span className="text-[13px] font-medium text-[#5B6470]">
                Demo plan allowance (100/mo)
              </span>
            </div>

            <button
              type="button"
              onClick={onAction}
              className="rounded-[9px] bg-[#191919] px-3.5 py-1.5 text-[12.5px] font-semibold text-white shadow-2xs transition-all hover:bg-[#3C323F] active:scale-[0.98]"
            >
              View demo plans
            </button>
          </div>

          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss response usage banner"
            className="rounded-lg p-1.5 text-[#6B6670] transition-colors hover:bg-black/5 hover:text-[#191919]"
          >
            <X className="h-4 w-4" />
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
