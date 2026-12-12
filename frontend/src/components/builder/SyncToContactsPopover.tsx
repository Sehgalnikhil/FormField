"use client";

import React, { useEffect } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { Users, ArrowRight } from "lucide-react";

interface SyncToContactsPopoverProps {
  open: boolean;
  onClose: () => void;
}

export function SyncToContactsPopover({
  open,
  onClose,
}: SyncToContactsPopoverProps) {
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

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
            role="tooltip"
            initial={prefersReducedMotion ? false : { opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 top-[42px] z-40 w-[214px] h-[214px] rounded-[12px] bg-[#29222B] p-4 text-white shadow-xl flex flex-col justify-between"
          >
            {/* Upward arrow */}
            <div className="absolute -top-1.5 right-6 h-3 w-3 rotate-45 bg-[#29222B]" />

            {/* Independently created product demonstration illustration */}
            <div className="rounded-[8px] border border-white/15 bg-white/[0.06] p-2.5 space-y-2">
              <div className="flex items-center justify-between text-[10px] text-[#C8A8E9]">
                <span>Form response</span>
                <ArrowRight className="h-3 w-3" />
                <span>Contact</span>
              </div>
              <div className="flex items-center gap-2 rounded bg-white/10 px-2 py-1.5">
                <Users className="h-3.5 w-3.5 text-[#D9F959]" />
                <div className="space-y-1 flex-1">
                  <div className="h-1.5 w-3/4 rounded bg-white/60" />
                  <div className="h-1.5 w-1/2 rounded bg-white/30" />
                </div>
              </div>
            </div>

            <div>
              <p className="text-[12.5px] font-medium text-white">
                Sync responses to Contacts
              </p>
              <p className="mt-1 text-[11px] leading-[1.4] text-white/75">
                Automatically create and update contact records when forms are
                submitted (Demo preview).
              </p>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
