"use client";

import React from "react";
import { RefreshCw, Download } from "lucide-react";

interface ContactsEmptyStateProps {
  onImport: () => void;
  onAddIndividually: () => void;
}

export function ContactsEmptyState({
  onImport,
  onAddIndividually,
}: ContactsEmptyStateProps) {
  return (
    <div className="flex-1 rounded-[12px] bg-white flex items-center justify-center p-6 min-h-[380px]">
      <div className="max-w-sm text-center">
        <h2 className="text-[18px] font-normal tracking-[-0.01em] text-[#29252B]">
          Ready to build your contact list?
        </h2>
        <p className="mt-1.5 text-[12.5px] text-[#666666]">
          Create contacts automatically from forms.
        </p>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          <button
            type="button"
            disabled
            title="No eligible form sync configured (Coming Soon)"
            className="inline-flex h-[32px] items-center gap-1.5 rounded-[7px] border border-[#E5E5E5] bg-[#FAFAFA] px-3 text-[12px] font-medium text-[#A3A0A6] cursor-not-allowed"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Sync from forms</span>
          </button>

          <button
            type="button"
            onClick={onImport}
            className="inline-flex h-[32px] items-center gap-1.5 rounded-[7px] border border-[#E5E5E5] bg-white px-3 text-[12px] font-medium text-[#29252B] transition-colors hover:bg-[#FAFAFA] active:scale-[0.99]"
          >
            <Download className="h-3.5 w-3.5 text-[#666666]" />
            <span>Import contacts</span>
          </button>
        </div>

        <p className="mt-3 text-[12px] text-[#666666]">
          Or,{" "}
          <button
            type="button"
            onClick={onAddIndividually}
            className="underline underline-offset-2 text-[#29252B] hover:text-[#3C323F]"
          >
            add individually.
          </button>
        </p>
      </div>
    </div>
  );
}
