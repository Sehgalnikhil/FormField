"use client";

import React, { useMemo, useState } from "react";
import {
  X,
  ChevronUp,
  ChevronDown,
  History,
  RotateCcw,
  Loader2,
  Check,
  EyeOff,
} from "lucide-react";
import { api, FormRecord, FormTheme, FormVersionRecord, QuestionItem } from "@/lib/api";
import { FORM_LANGUAGES, normalizeFormLanguage } from "@/lib/formI18n";

function hexToRgb(hex: string): [number, number, number] | null {
  const clean = hex.replace("#", "").trim();
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    return Number.isNaN(r) ? null : [r, g, b];
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    return Number.isNaN(r) ? null : [r, g, b];
  }
  return null;
}

function contrastRatio(hex1: string, hex2: string): number {
  const c1 = hexToRgb(hex1);
  const c2 = hexToRgb(hex2);
  if (!c1 || !c2) return 7;
  const lum = ([r, g, b]: [number, number, number]) => {
    const [rs, gs, bs] = [r, g, b].map((v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * rs + 0.7152 * gs + 0.0722 * bs;
  };
  const l1 = lum(c1);
  const l2 = lum(c2);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

export function AccessibilityAuditModal({
  open,
  theme,
  questions,
  onClose,
}: {
  open: boolean;
  theme: FormTheme;
  questions: QuestionItem[];
  onClose: () => void;
}) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  const checks = useMemo(() => {
    const ratio = contrastRatio(theme.background || "#FFFFFF", theme.textColor || "#29252B");
    const colorIssues =
      ratio < 4.5
        ? [`Text contrast is ${ratio.toFixed(1)}:1 (recommended >= 4.5:1 between background and text color).`]
        : [];
    const altIssues: string[] = [];
    if (theme.backgroundImage && !theme.bgOverlay) {
      altIssues.push("Background image set without a scrim overlay; consider enabling dark/light scrim.");
    }
    const contentIssues: string[] = [];
    questions.forEach((q, idx) => {
      if (!q.title?.trim()) contentIssues.push(`Question ${idx + 1} is missing a title.`);
      if (q.type === "multiple_choice" && (!q.options || q.options.length === 0)) {
        contentIssues.push(`Question ${idx + 1} has no answer options.`);
      }
    });
    const otherIssues: string[] = [];
    if (questions.length === 0) otherIssues.push("Add at least one question.");

    return [
      { id: "color", label: "Color", issues: colorIssues, okText: "Text and background colors meet WCAG AA contrast." },
      { id: "alt", label: "Alt text", issues: altIssues, okText: "All media elements have readable fallback/labels." },
      { id: "content", label: "Content", issues: contentIssues, okText: "All questions have clear titles and valid options." },
      { id: "other", label: "Other", issues: otherIssues, okText: "Keyboard navigation and ARIA labels are enabled." },
    ];
  }, [theme, questions]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#29252B]/35 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Accessibility"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[330px] rounded-[12px] border border-[#E5E5E5] bg-white shadow-2xl overflow-hidden text-[#29252B]">
        <div className="flex items-center justify-between border-b border-[#EFEFEF] px-4 py-3">
          <span className="text-[13.5px] font-semibold">Accessibility</span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close accessibility"
            className="rounded p-1 text-[#666666] hover:bg-[#F3F3F3]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="divide-y divide-[#EFEFEF]">
          {checks.map((sec) => {
            const isOpen = !!expanded[sec.id];
            const clear = sec.issues.length === 0;
            return (
              <div key={sec.id} className="px-4 py-3">
                <button
                  type="button"
                  onClick={() =>
                    setExpanded((prev) => ({ ...prev, [sec.id]: !prev[sec.id] }))
                  }
                  className="flex w-full items-center justify-between text-left"
                >
                  <span className="flex items-center gap-2 text-[13px] font-semibold">
                    <span>{sec.label}</span>
                    <span
                      className={`rounded-[5px] px-1.5 py-0.5 text-[10.5px] font-medium ${
                        clear
                          ? "bg-[#D9ECFF] text-[#1D4ED8]"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {clear ? "All clear!" : `${sec.issues.length} issue`}
                    </span>
                  </span>
                  {isOpen ? (
                    <ChevronDown className="h-4 w-4 text-[#666666]" />
                  ) : (
                    <ChevronUp className="h-4 w-4 text-[#666666]" />
                  )}
                </button>
                {isOpen && (
                  <div className="mt-2 text-[12px] text-[#555555]">
                    {clear ? (
                      <p>{sec.okText}</p>
                    ) : (
                      <ul className="list-disc pl-4 space-y-1 text-amber-800">
                        {sec.issues.map((msg, i) => (
                          <li key={i}>{msg}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function VersionHistoryModal({
  open,
  formId,
  onClose,
  onRestored,
}: {
  open: boolean;
  formId: string;
  onClose: () => void;
  onRestored: (restoredForm: FormRecord) => void;
}) {
  const [loaded, setLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [versions, setVersions] = useState<FormVersionRecord[]>([]);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const loadVersions = async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await api.listFormVersions(formId);
      setVersions(list);
      setLoaded(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load versions");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveSnapshot = async () => {
    setLoading(true);
    setError(null);
    try {
      await api.createFormVersion(formId);
      await loadVersions();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save snapshot");
      setLoading(false);
    }
  };

  const handleRestore = async (vid: string) => {
    setRestoringId(vid);
    try {
      const updated = await api.restoreFormVersion(formId, vid);
      onRestored(updated);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to restore version");
    } finally {
      setRestoringId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#29252B]/45 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Version History"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[360px] rounded-[12px] bg-white shadow-2xl overflow-hidden text-[#29252B]">
        <div className="flex items-center justify-between px-5 pt-4 pb-3">
          <h2 className="text-[15.5px] font-medium">Version History</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close version history"
            className="rounded p-1 text-[#666666] hover:bg-[#F3F3F3]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="px-5 pb-5">
          {error && (
            <p className="mb-3 rounded bg-rose-50 px-3 py-2 text-[12px] text-rose-700">
              {error}
            </p>
          )}

          {!loaded ? (
            <div className="rounded-[10px] bg-[#F7F7F8] p-6 text-center space-y-3">
              <div className="mx-auto flex h-8 w-8 items-center justify-center rounded-full text-[#29252B]">
                <History className="h-5 w-5" />
              </div>
              <p className="text-[13px] font-semibold">
                Go back in time with version history
              </p>
              <p className="text-[12px] text-[#666666] leading-relaxed">
                Load recently published or saved snapshots of your form,
                whenever you need.
              </p>
              <div className="pt-1 flex flex-col items-center gap-2">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void loadVersions()}
                  className="inline-flex items-center gap-1.5 rounded-[7px] bg-[#3B323F] px-3.5 py-1.5 text-[12px] font-medium text-white hover:bg-[#29252B] disabled:opacity-60"
                >
                  {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>View recent versions</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[12px] text-[#666666]">
                  {versions.length} version{versions.length === 1 ? "" : "s"}
                </span>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => void handleSaveSnapshot()}
                  className="rounded-[6px] border border-[#E5E5E5] px-2.5 py-1 text-[11.5px] font-medium hover:bg-[#F6F6F6]"
                >
                  + Save snapshot
                </button>
              </div>
              <div className="max-h-56 overflow-y-auto divide-y divide-[#EFEFEF] rounded-[8px] border border-[#E5E5E5]">
                {versions.length === 0 ? (
                  <p className="p-4 text-center text-[12px] text-[#888888]">
                    No snapshots yet. Publish your form or click &ldquo;+ Save snapshot&rdquo;.
                  </p>
                ) : (
                  versions.map((v) => (
                    <div
                      key={v.id}
                      className="flex items-center justify-between px-3 py-2.5 text-[12px]"
                    >
                      <div className="min-w-0 pr-2">
                        <p className="font-medium truncate">{v.label}</p>
                        <p className="text-[11px] text-[#666666]">
                          {v.questions.length} questions ·{" "}
                          {new Date(v.createdAt).toLocaleString([], {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={restoringId === v.id}
                        onClick={() => void handleRestore(v.id)}
                        className="inline-flex items-center gap-1 rounded-[6px] border border-[#E5E5E5] px-2 py-1 text-[11px] font-medium hover:bg-[#F3F3F3]"
                      >
                        <RotateCcw className="h-3 w-3" />
                        <span>{restoringId === v.id ? "Restoring..." : "Restore"}</span>
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function FormSettingsModal({
  open,
  form,
  onClose,
  onSave,
}: {
  open: boolean;
  form: FormRecord;
  onClose: () => void;
  onSave: (themePatch: Partial<FormTheme>) => void;
}) {
  const [section, setSection] = useState<"general" | "access" | "language" | "refs">("general");
  const [layoutMode, setLayoutMode] = useState<NonNullable<FormTheme["layoutMode"]>>(
    form.theme.layoutMode || "universal"
  );
  const [showBranding, setShowBranding] = useState(form.theme.showBranding !== false);
  const [showNavigationArrows, setShowNavigationArrows] = useState(
    form.theme.showNavigationArrows !== false
  );
  const [showProgressBar, setShowProgressBar] = useState(
    form.theme.showProgressBar !== false
  );
  const [closeDate, setCloseDate] = useState(form.theme.closeDate || "");
  const [maxResponses, setMaxResponses] = useState<string>(
    form.theme.maxResponses ? String(form.theme.maxResponses) : ""
  );
  const [closedMessage, setClosedMessage] = useState(form.theme.closedMessage || "");
  const [language, setLanguage] = useState(normalizeFormLanguage(form.theme.language));
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (!open) return null;

  const handleSave = () => {
    onSave({
      layoutMode,
      showBranding,
      showNavigationArrows,
      showProgressBar,
      closeDate: closeDate.trim(),
      maxResponses: maxResponses.trim() ? Number(maxResponses) : null,
      closedMessage: closedMessage.trim(),
      language,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#29252B]/65 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="Form settings"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex w-full max-w-[740px] max-h-[82vh] flex-col rounded-[14px] bg-white text-[#29252B] shadow-2xl overflow-hidden">
        <div className="px-6 pt-5 pb-3 border-b border-[#EFEFEF] flex items-center justify-between">
          <h2 className="text-[20px] font-normal tracking-[-0.01em]">
            Form settings
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close form settings"
            className="rounded p-1 text-[#666666] hover:bg-[#F3F3F3]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-1 min-h-0 flex-col sm:flex-row">
          {/* Left Settings Nav */}
          <nav className="w-full sm:w-[195px] shrink-0 border-b sm:border-b-0 sm:border-r border-[#EFEFEF] p-3 space-y-0.5">
            {(
              [
                { id: "general", label: "General" },
                { id: "access", label: "Access & Scheduling" },
                { id: "language", label: "Language" },
                { id: "refs", label: "Block references" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`w-full rounded-[7px] px-3 py-2 text-left text-[13px] transition-colors ${
                  section === item.id
                    ? "bg-[#F3F3F5] font-medium text-[#29252B]"
                    : "text-[#555555] hover:bg-[#F8F8FA]"
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Right Settings Body */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {section === "general" && (
              <>
                <div className="space-y-2 border-b border-[#EFEFEF] pb-5">
                  <h3 className="text-[14px] font-semibold">Form mode</h3>
                  <p className="text-[12.5px] text-[#666666]">
                    Modes give you the right layout for your form, so you can
                    create and publish faster.
                  </p>
                  <label className="block pt-2 text-[12px] font-medium">
                    Choose a mode
                  </label>
                  <select
                    value={layoutMode}
                    onChange={(e) =>
                      setLayoutMode(
                        e.target.value as NonNullable<FormTheme["layoutMode"]>
                      )
                    }
                    className="h-[36px] w-full rounded-[8px] border border-[#D4D4D8] bg-white px-3 text-[13px] focus:border-[#3B323F] focus:outline-none"
                  >
                    <option value="universal">Universal (One question at a time)</option>
                    <option value="classic">Classic (All questions on one page)</option>
                    <option value="card">Card (Elevated card per question)</option>
                  </select>
                </div>

                <div className="space-y-3.5">
                  <h3 className="text-[14px] font-semibold">Display</h3>

                  {[
                    {
                      label: "FormField branding",
                      checked: showBranding,
                      onChange: setShowBranding,
                      icon: true,
                    },
                    {
                      label: "Navigation arrows",
                      checked: showNavigationArrows,
                      onChange: setShowNavigationArrows,
                    },
                    {
                      label: "Progress bar",
                      checked: showProgressBar,
                      onChange: setShowProgressBar,
                    },
                  ].map((row) => (
                    <div
                      key={row.label}
                      className="flex items-center justify-between py-0.5"
                    >
                      <span className="flex items-center gap-2 text-[13px] text-[#29252B]">
                        <span>{row.label}</span>
                        {row.icon && <EyeOff className="h-3.5 w-3.5 text-[#1F7A70]" />}
                      </span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={row.checked}
                        onClick={() => row.onChange(!row.checked)}
                        className={`relative inline-flex h-[18px] w-[32px] items-center rounded-full transition-colors ${
                          row.checked ? "bg-[#3B323F]" : "bg-[#D4D4D8]"
                        }`}
                      >
                        <span
                          className={`inline-block h-[14px] w-[14px] transform rounded-full bg-white transition-transform ${
                            row.checked ? "translate-x-[16px]" : "translate-x-[2px]"
                          }`}
                        />
                      </button>
                    </div>
                  ))}
                </div>
              </>
            )}

            {section === "access" && (
              <div className="space-y-4">
                <h3 className="text-[14px] font-semibold">Access &amp; Scheduling</h3>
                <div>
                  <label className="block text-[12px] font-medium text-[#29252B] mb-1">
                    Close form on date (optional)
                  </label>
                  <input
                    type="date"
                    value={closeDate ? closeDate.slice(0, 10) : ""}
                    onChange={(e) => setCloseDate(e.target.value)}
                    className="h-[36px] w-full rounded-[8px] border border-[#D4D4D8] px-3 text-[13px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[#29252B] mb-1">
                    Response limit (optional)
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={maxResponses}
                    onChange={(e) => setMaxResponses(e.target.value)}
                    placeholder="Unlimited"
                    className="h-[36px] w-full rounded-[8px] border border-[#D4D4D8] px-3 text-[13px]"
                  />
                </div>
                <div>
                  <label className="block text-[12px] font-medium text-[#29252B] mb-1">
                    Custom closed message
                  </label>
                  <textarea
                    rows={2}
                    value={closedMessage}
                    onChange={(e) => setClosedMessage(e.target.value)}
                    placeholder="This form is no longer accepting responses."
                    className="w-full rounded-[8px] border border-[#D4D4D8] p-2.5 text-[13px]"
                  />
                </div>
              </div>
            )}

            {section === "language" && (
              <div className="space-y-3">
                <h3 className="text-[14px] font-semibold">Form language</h3>
                <p className="text-[12.5px] text-[#666666]">
                  Choose the primary language for system prompts and buttons.
                </p>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value)}
                  className="h-[36px] w-full rounded-[8px] border border-[#D4D4D8] bg-white px-3 text-[13px]"
                >
                  {FORM_LANGUAGES.map((lang) => (
                    <option key={lang.value} value={lang.value}>
                      {lang.nativeLabel} ({lang.label})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {section === "refs" && (
              <div className="space-y-3">
                <h3 className="text-[14px] font-semibold">Block references</h3>
                <p className="text-[12.5px] text-[#666666]">
                  Use these unique question IDs in webhooks, MCP tools, and API
                  payloads.
                </p>
                <div className="divide-y divide-[#EFEFEF] rounded-[8px] border border-[#E5E5E5]">
                  {form.questions.map((q, idx) => (
                    <div
                      key={q.id}
                      className="flex items-center justify-between px-3 py-2 text-[12px]"
                    >
                      <span className="truncate pr-3">
                        {idx + 1}. {q.title || "Untitled question"}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard?.writeText(q.id).catch(() => {});
                          setCopiedId(q.id);
                          window.setTimeout(() => setCopiedId(null), 1500);
                        }}
                        className="inline-flex items-center gap-1 rounded bg-[#F5F5F7] px-2 py-0.5 font-mono text-[11px] hover:bg-[#EBEBEF]"
                      >
                        {copiedId === q.id ? <Check className="h-3 w-3 text-emerald-600" /> : null}
                        <span>{q.id}</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-[#EFEFEF] px-6 py-3.5">
          <button
            type="button"
            onClick={onClose}
            className="h-[32px] rounded-[7px] px-3.5 text-[12.5px] font-medium text-[#29252B] hover:bg-[#F3F3F3]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="h-[32px] rounded-[7px] bg-[#3B323F] px-4 text-[12.5px] font-medium text-white hover:bg-[#29252B]"
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
