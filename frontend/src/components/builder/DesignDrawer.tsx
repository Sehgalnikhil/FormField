"use client";

import React, { useState } from "react";
import { X, Upload } from "lucide-react";
import { FormTheme } from "@/lib/api";
import { MediaGalleryModal } from "./MediaGalleryModal";

interface DesignDrawerProps {
  open: boolean;
  theme: FormTheme;
  onChange: (patch: Partial<FormTheme>) => void;
  onClose: () => void;
}

const PRESETS = [
  { name: "Violet Night (Default)", background: "#1F1A24", textColor: "#FAF9FB", accentColor: "#FFFFFF", buttonTextColor: "#191919" },
  { name: "Clean White", background: "#FFFFFF", textColor: "#29252B", accentColor: "#3C323F", buttonTextColor: "#FFFFFF" },
  { name: "Dark Plum", background: "#2A222B", textColor: "#FAF9FB", accentColor: "#9B51E0", buttonTextColor: "#FAF9FB" },
  { name: "FitCo Olive", background: "#5E4F0E", textColor: "#FAF9FB", accentColor: "#D9F959", buttonTextColor: "#2A222B" },
  { name: "Forest", background: "#1F3F35", textColor: "#FAF9FB", accentColor: "#D9F959", buttonTextColor: "#2A222B" },
];

const FONTS = [
  "Inter",
  "Plus Jakarta Sans",
  "Newsreader",
  "Georgia",
];

export function DesignDrawer({
  open,
  theme,
  onChange,
  onClose,
}: DesignDrawerProps) {
  const [mediaOpen, setMediaOpen] = useState(false);
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/30"
      role="dialog"
      aria-modal="true"
      aria-label="Design settings"
    >
      <div className="w-full max-w-[320px] h-full bg-white border-l border-[#E5E5E5] p-5 overflow-y-auto shadow-xl">
        <div className="flex items-center justify-between pb-3 border-b border-[#E5E5E5]">
          <h2 className="text-[15px] font-semibold text-[#29252B]">Design</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close design settings"
            className="rounded p-1 text-[#666666] hover:bg-[#F6F6F6]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-5 text-[12.5px]">
          <div>
            <p className="font-medium text-[#666666] mb-2">Theme Presets</p>
            <div className="grid grid-cols-2 gap-2">
              {PRESETS.map((p) => (
                <button
                  key={p.name}
                  type="button"
                  onClick={() => onChange(p)}
                  className="flex items-center gap-2 rounded-[8px] border border-[#E5E5E5] p-2 text-left hover:border-[#3C323F]"
                >
                  <span
                    className="h-4 w-4 rounded-full border border-black/15 shrink-0"
                    style={{ backgroundColor: p.background }}
                  />
                  <span className="truncate">{p.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <p className="font-medium text-[#666666]">Custom Colors</p>
            <label className="flex items-center justify-between">
              <span>Background</span>
              <input
                type="color"
                value={theme.background || "#FFFFFF"}
                onChange={(e) => onChange({ background: e.target.value })}
                className="h-7 w-10 cursor-pointer rounded border border-[#E5E5E5]"
              />
            </label>
            <label className="flex items-center justify-between">
              <span>Question text</span>
              <input
                type="color"
                value={theme.textColor || "#29252B"}
                onChange={(e) => onChange({ textColor: e.target.value })}
                className="h-7 w-10 cursor-pointer rounded border border-[#E5E5E5]"
              />
            </label>
            <label className="flex items-center justify-between">
              <span>Button / Accent</span>
              <input
                type="color"
                value={theme.accentColor || "#3C323F"}
                onChange={(e) => onChange({ accentColor: e.target.value })}
                className="h-7 w-10 cursor-pointer rounded border border-[#E5E5E5]"
              />
            </label>
            <label className="flex items-center justify-between">
              <span>Button text</span>
              <input
                type="color"
                value={theme.buttonTextColor || "#FFFFFF"}
                onChange={(e) => onChange({ buttonTextColor: e.target.value })}
                className="h-7 w-10 cursor-pointer rounded border border-[#E5E5E5]"
              />
            </label>
          </div>

          <div>
            <label className="block font-medium text-[#666666] mb-1.5">
              Font family
            </label>
            <select
              value={theme.fontFamily || "Plus Jakarta Sans"}
              onChange={(e) => onChange({ fontFamily: e.target.value })}
              className="w-full rounded-[8px] border border-[#E5E5E5] bg-white px-3 py-2 text-[12.5px]"
            >
              {FONTS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block font-medium text-[#666666]">
                Background image
              </label>
              {theme.backgroundImage && (
                <button
                  type="button"
                  onClick={() => onChange({ backgroundImage: "" })}
                  className="text-[11px] text-rose-600 hover:underline"
                >
                  Remove
                </button>
              )}
            </div>
            <div className="flex gap-2">
              <input
                type="url"
                value={theme.backgroundImage || ""}
                onChange={(e) => onChange({ backgroundImage: e.target.value })}
                placeholder="https://... or upload"
                className="flex-1 min-w-0 rounded-[8px] border border-[#E5E5E5] px-3 py-2 text-[12.5px]"
              />
              <button
                type="button"
                onClick={() => setMediaOpen(true)}
                aria-label="Open media gallery"
                className="inline-flex items-center gap-1 rounded-[8px] border border-[#E5E5E5] bg-[#F7F7F8] px-2.5 py-2 text-[12px] font-medium text-[#29252B] hover:bg-[#EBEBEF] shrink-0"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>Upload</span>
              </button>
            </div>
            {theme.backgroundImage && (
              <div className="mt-2.5">
                <span className="block text-[11.5px] text-[#666666] mb-1">
                  Background contrast overlay
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(["none", "dark", "light"] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => onChange({ bgOverlay: mode })}
                      className={`rounded-[7px] border py-1 text-[11.5px] capitalize ${
                        (theme.bgOverlay || "none") === mode
                          ? "border-[#3C323F] bg-[#3C323F] text-white"
                          : "border-[#E5E5E5] bg-white text-[#29252B]"
                      }`}
                    >
                      {mode}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <MediaGalleryModal
        open={mediaOpen}
        onClose={() => setMediaOpen(false)}
        onSelect={(url) => onChange({ backgroundImage: url })}
      />
    </div>
  );
}
