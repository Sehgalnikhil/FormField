"use client";

import React from "react";
import Link from "next/link";
import { Tag, X } from "lucide-react";

interface BrandKitModalProps {
  open: boolean;
  onClose: () => void;
}

export function BrandKitModal({ open, onClose }: BrandKitModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Create brand kits"
    >
      <div className="relative flex min-h-[470px] w-full max-w-[780px] flex-col items-center justify-center rounded-[14px] bg-white p-8 text-center shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Brand kit modal"
          className="absolute right-4 top-4 rounded-[6px] p-1.5 text-[#666666] hover:bg-[#F3F3F3] hover:text-[#29252B]"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Line-art Door & Key Illustration */}
        <svg
          width="96"
          height="96"
          viewBox="0 0 96 96"
          fill="none"
          aria-hidden="true"
          className="mb-3"
        >
          <rect x="44" y="18" width="28" height="44" fill="#CFECE6" />
          <path
            d="M44 18V62M44 18L62 24V68L44 62"
            stroke="#29252B"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <circle cx="57" cy="44" r="2.2" stroke="#29252B" strokeWidth="1.4" />
          <path
            d="M24 38C28 36 33 38 36 41L48 44M24 52C30 54 37 52 43 49"
            stroke="#29252B"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
          <path
            d="M78 28L84 25M80 38H87M78 48L84 51"
            stroke="#29252B"
            strokeWidth="1.3"
            strokeLinecap="round"
          />
        </svg>

        <h2 className="text-[19px] font-normal text-[#29252B]">
          Create brand kits
        </h2>
        <p className="mt-2 max-w-[360px] text-[13px] leading-[19px] text-[#666666]">
          Organize your brand assets to ensure your team delivers a consistent
          brand experience
        </p>

        <Link
          href="/workspace/settings?tab=billing"
          onClick={onClose}
          className="mt-5 inline-flex items-center gap-2 rounded-[7px] bg-[#137A63] px-4 py-2 text-[12.5px] font-medium text-white hover:bg-[#0F6350] transition-colors"
        >
          <Tag className="h-3.5 w-3.5" />
          <span>Upgrade plan</span>
        </Link>

        <p className="mt-4 max-w-[380px] text-[11.5px] leading-[16px] text-[#137A63]">
          Available on these demo plans: Plus, Business, Business Pro, Talent,
          Growth Flow, Growth Custom
        </p>
      </div>
    </div>
  );
}
