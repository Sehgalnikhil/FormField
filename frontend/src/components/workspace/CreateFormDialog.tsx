"use client";

import React, { useState } from "react";
import { X, FilePlus2, Sparkles, Loader2 } from "lucide-react";

interface CreateFormDialogProps {
  open: boolean;
  creating: boolean;
  onClose: () => void;
  onCreate: (opts: { mode: "scratch" | "template"; title: string; templateKey?: string }) => Promise<void>;
}

const TEMPLATES = [
  { key: "request-intake", label: "Request intake form" },
  { key: "project-kickoff", label: "Project kickoff form" },
  { key: "customer-feedback", label: "Customer feedback survey" },
];

export function CreateFormDialog({
  open,
  creating,
  onClose,
  onCreate,
}: CreateFormDialogProps) {
  const [mode, setMode] = useState<"scratch" | "template">("scratch");
  const [title, setTitle] = useState("");
  const [templateKey, setTemplateKey] = useState(TEMPLATES[0].key);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const fallbackTitle =
      mode === "template"
        ? TEMPLATES.find((t) => t.key === templateKey)?.label || "New Form"
        : "Untitled Form";
    await onCreate({
      mode,
      title: title.trim() || fallbackTitle,
      templateKey: mode === "template" ? templateKey : undefined,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-form-title"
    >
      <div className="w-full max-w-md rounded-[12px] border border-[#E5E5E5] bg-white p-5 shadow-xl text-[#29252B]">
        <div className="flex items-center justify-between border-b border-[#E5E5E5] pb-3">
          <h2 id="create-form-title" className="text-[16px] font-semibold">
            Create a new form
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close create form dialog"
            className="rounded p-1 text-[#666666] hover:bg-[#F6F6F6]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setMode("scratch")}
              className={`flex flex-col items-start rounded-[8px] border p-3 text-left transition-colors ${
                mode === "scratch"
                  ? "border-[#3C323F] bg-[#F6F6F6]"
                  : "border-[#E5E5E5] hover:bg-[#FAFAFA]"
              }`}
            >
              <FilePlus2 className="h-4 w-4 text-[#3C323F] mb-1.5" />
              <span className="text-[13px] font-medium">Start from scratch</span>
              <span className="text-[11px] text-[#666666]">
                Blank form in builder
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMode("template")}
              className={`flex flex-col items-start rounded-[8px] border p-3 text-left transition-colors ${
                mode === "template"
                  ? "border-[#3C323F] bg-[#F6F6F6]"
                  : "border-[#E5E5E5] hover:bg-[#FAFAFA]"
              }`}
            >
              <Sparkles className="h-4 w-4 text-[#8F43EE] mb-1.5" />
              <span className="text-[13px] font-medium">Start from template</span>
              <span className="text-[11px] text-[#666666]">
                Pre-filled questions
              </span>
            </button>
          </div>

          {mode === "template" && (
            <div>
              <label className="block text-[12px] font-medium text-[#666666] mb-1">
                Template
              </label>
              <select
                value={templateKey}
                onChange={(e) => setTemplateKey(e.target.value)}
                className="w-full rounded-[7px] border border-[#E5E5E5] bg-white px-3 py-2 text-[13px] focus:border-[#3C323F] focus:outline-none"
              >
                {TEMPLATES.map((t) => (
                  <option key={t.key} value={t.key}>
                    {t.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label
              htmlFor="new-form-title"
              className="block text-[12px] font-medium text-[#666666] mb-1"
            >
              Form title
            </label>
            <input
              id="new-form-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                mode === "template"
                  ? TEMPLATES.find((t) => t.key === templateKey)?.label
                  : "e.g., Customer Onboarding Form"
              }
              className="w-full rounded-[7px] border border-[#E5E5E5] px-3 py-2 text-[13px] focus:border-[#3C323F] focus:outline-none"
              autoFocus
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-[7px] border border-[#E5E5E5] bg-white px-3.5 py-1.5 text-[12.5px] font-medium text-[#29252B] hover:bg-[#F6F6F6]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={creating}
              className="inline-flex items-center gap-1.5 rounded-[7px] bg-[#3C323F] px-4 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#29252B] disabled:opacity-50"
            >
              {creating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>Create</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
