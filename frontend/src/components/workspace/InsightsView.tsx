"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Plus,
  BarChart3,
  Download,
  ExternalLink,
  Sparkles,
  TrendingUp,
  FileText,
  CheckCircle2,
  X,
} from "lucide-react";
import { FormRecord } from "@/lib/api";

interface CustomChart {
  id: string;
  title: string;
  formIds: string[];
}

interface InsightsViewProps {
  forms: FormRecord[];
}

export function InsightsView({ forms }: InsightsViewProps) {
  const [activeNav, setActiveNav] = useState<"overview" | "performance" | "themes">(
    "overview"
  );
  const [dateRange, setDateRange] = useState<"7d" | "30d" | "all">("30d");
  const [addChartOpen, setAddChartOpen] = useState(false);
  const [chartTitle, setChartTitle] = useState("");
  const [selectedFormIds, setSelectedFormIds] = useState<string[]>(() =>
    forms.slice(0, 3).map((f) => f.id)
  );
  const [customCharts, setCustomCharts] = useState<CustomChart[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const totalResponses = useMemo(
    () => forms.reduce((acc, f) => acc + (f.responseCount || 0), 0),
    [forms]
  );

  const publishedCount = useMemo(
    () => forms.filter((f) => f.status === "published").length,
    [forms]
  );

  const avgQuestions = useMemo(() => {
    if (forms.length === 0) return 0;
    const sum = forms.reduce((acc, f) => acc + (f.questions?.length || 0), 0);
    return Math.round((sum / forms.length) * 10) / 10;
  }, [forms]);

  const maxResponses = useMemo(
    () => Math.max(1, ...forms.map((f) => f.responseCount || 0)),
    [forms]
  );

  const handleExportCsv = () => {
    const header = "id,title,status,questions,responses,updatedAt";
    const rows = forms.map(
      (f) =>
        `"${f.id}","${f.title.replace(/"/g, '""')}",${f.status},${
          f.questions?.length || 0
        },${f.responseCount || 0},"${f.updatedAt}"`
    );
    const csv = [header, ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "formfield-workspace-insights.csv";
    a.click();
    URL.revokeObjectURL(url);
    showToast("Exported workspace insights CSV");
  };

  const handleAddChart = (e: React.FormEvent) => {
    e.preventDefault();
    const ids = selectedFormIds.length > 0 ? selectedFormIds : forms.slice(0, 2).map((f) => f.id);
    setCustomCharts((prev) => [
      {
        id: `chart-${Date.now()}`,
        title: chartTitle.trim() || "Custom form comparison",
        formIds: ids,
      },
      ...prev,
    ]);
    setChartTitle("");
    setAddChartOpen(false);
    showToast("Added comparison chart");
  };

  const toggleFormSelection = (id: string) => {
    setSelectedFormIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id].slice(0, 5)
    );
  };

  return (
    <div className="flex-1 flex min-h-0 bg-[#F6F6F6] border-t border-[#E5E5E5]/60 rounded-b-[12px]">
      {/* Secondary Sidebar */}
      <aside className="hidden md:flex w-[230px] shrink-0 flex-col justify-between border-r border-[#E5E5E5] bg-[#F6F6F6] p-3">
        <div>
          <button
            type="button"
            onClick={() => setAddChartOpen(true)}
            className="flex w-full items-center justify-center gap-1.5 rounded-[8px] bg-[#3C323F] px-3 py-2 text-[13px] font-medium text-white hover:bg-[#29252B] transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add chart</span>
          </button>

          <div className="my-3 h-px bg-[#E5E5E5]" />

          <p className="px-2 pb-1.5 text-[11px] font-medium uppercase tracking-wider text-[#666666]">
            Dashboards
          </p>
          <div className="space-y-0.5">
            {[
              { id: "overview", label: "Workspace overview" },
              { id: "performance", label: "Form performance" },
              { id: "themes", label: "Smart insights (Demo)" },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() =>
                  setActiveNav(item.id as "overview" | "performance" | "themes")
                }
                className={`flex w-full items-center justify-between rounded-[7px] px-2.5 py-1.5 text-[13px] transition-colors ${
                  activeNav === item.id
                    ? "bg-[#EBEBEB] font-medium text-[#29252B]"
                    : "text-[#555555] hover:bg-[#EFEFEF]"
                }`}
              >
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="border-t border-[#E5E5E5] pt-3 px-1">
          <p className="text-[11px] font-medium text-[#666666]">Reporting window</p>
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value as "7d" | "30d" | "all")}
            className="mt-1.5 w-full rounded-[7px] border border-[#E5E5E5] bg-white px-2.5 py-1.5 text-[12.5px] text-[#29252B] focus:border-[#3C323F] focus:outline-none"
          >
            <option value="7d">Last 7 days</option>
            <option value="30d">Last 30 days</option>
            <option value="all">All time</option>
          </select>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto px-[20px] sm:px-[30px] py-4">
        <div className="mx-auto max-w-[1100px]">
          {/* Header */}
          <div className="flex h-[58px] items-center justify-between border-b border-[#E5E5E5] pb-3.5">
            <h1 className="text-[24px] font-semibold text-[#29252B] tracking-[-0.025em]">
              Insights
            </h1>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleExportCsv}
                className="flex items-center gap-1.5 rounded-[9px] border border-[#E5E5E5] bg-white px-3.5 py-1.5 text-[12.5px] font-semibold text-[#29252B] hover:bg-[#FAFAFA] transition-colors"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export CSV</span>
              </button>
              <button
                type="button"
                onClick={() => setAddChartOpen(true)}
                className="flex items-center gap-1.5 rounded-[9px] bg-[#6D28D9] px-3.5 py-1.5 text-[12.5px] font-semibold text-white shadow-[0_2px_8px_rgba(109,40,217,0.24)] hover:bg-[#5B21B6] transition-all active:scale-[0.98]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add chart</span>
              </button>
            </div>
          </div>

          {/* Summary Metrics */}
          <div className="mt-5 grid grid-cols-2 gap-3.5 lg:grid-cols-4">
            <div className="rounded-[14px] border border-[#EAEAEF] bg-white px-4 py-4 shadow-[0_2px_10px_rgba(25,25,25,0.03)]">
              <p className="text-[12.5px] font-medium text-[#666666]">Total responses</p>
              <p className="mt-1.5 text-[26px] font-bold tracking-[-0.025em] tabular-nums text-[#29252B]">
                {totalResponses}
              </p>
              <p className="mt-1 text-[11.5px] font-semibold text-[#137A7F]">
                Live from SQLite
              </p>
            </div>
            <div className="rounded-[14px] border border-[#EAEAEF] bg-white px-4 py-4 shadow-[0_2px_10px_rgba(25,25,25,0.03)]">
              <p className="text-[12.5px] font-medium text-[#666666]">Published forms</p>
              <p className="mt-1.5 text-[26px] font-bold tracking-[-0.025em] tabular-nums text-[#29252B]">
                {publishedCount} / {forms.length}
              </p>
              <p className="mt-1 text-[11.5px] text-[#666666]">Active in workspace</p>
            </div>
            <div className="rounded-[14px] border border-[#EAEAEF] bg-white px-4 py-4 shadow-[0_2px_10px_rgba(25,25,25,0.03)]">
              <p className="text-[12.5px] font-medium text-[#666666]">Avg. questions / form</p>
              <p className="mt-1.5 text-[26px] font-bold tracking-[-0.025em] tabular-nums text-[#29252B]">
                {avgQuestions}
              </p>
              <p className="mt-1 text-[11.5px] text-[#666666]">Across all forms</p>
            </div>
            <div className="rounded-[14px] border border-[#EAEAEF] bg-white px-4 py-4 shadow-[0_2px_10px_rgba(25,25,25,0.03)]">
              <p className="text-[12.5px] font-medium text-[#666666]">Completion rate (est.)</p>
              <p className="mt-1.5 text-[26px] font-bold tracking-[-0.025em] tabular-nums text-[#29252B]">
                {totalResponses > 0 ? "84%" : "0%"}
              </p>
              <p className="mt-1 text-[11.5px] text-[#666666]">Demo benchmark</p>
            </div>
          </div>

          {/* Custom Charts */}
          {customCharts.map((chart) => {
            const chartForms = forms.filter((f) => chart.formIds.includes(f.id));
            const localMax = Math.max(
              1,
              ...chartForms.map((f) => f.responseCount || 0)
            );
            return (
              <div
                key={chart.id}
                className="mt-4 rounded-[12px] border border-[#E5E5E5] bg-white p-5"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-[14px] font-medium text-[#29252B]">
                    {chart.title}
                  </h2>
                  <button
                    type="button"
                    onClick={() =>
                      setCustomCharts((prev) => prev.filter((c) => c.id !== chart.id))
                    }
                    className="text-[12px] text-[#666666] hover:text-[#29252B]"
                  >
                    Remove
                  </button>
                </div>
                <div className="mt-4 space-y-2.5">
                  {chartForms.map((f) => (
                    <div key={f.id} className="flex items-center gap-3">
                      <span className="w-40 truncate text-[12.5px] text-[#29252B]">
                        {f.title}
                      </span>
                      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#F1F1F1]">
                        <div
                          className="h-full rounded-full bg-[#6D28D9]"
                          style={{
                            width: `${Math.max(
                              6,
                              Math.round(((f.responseCount || 0) / localMax) * 100)
                            )}%`,
                          }}
                        />
                      </div>
                      <span className="w-16 text-right text-[12px] font-medium text-[#29252B]">
                        {f.responseCount || 0}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}

          {/* Cross-Form Response Comparison */}
          {(activeNav === "overview" || activeNav === "performance") && (
            <div className="mt-4 rounded-[12px] border border-[#E5E5E5] bg-white p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-[#3C323F]" />
                  <h2 className="text-[14px] font-medium text-[#29252B]">
                    Responses by form
                  </h2>
                </div>
                <span className="text-[12px] text-[#666666]">
                  Click any form to inspect individual responses
                </span>
              </div>

              {forms.length === 0 ? (
                <p className="py-10 text-center text-[13px] text-[#666666]">
                  No forms available yet.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {forms.map((f) => {
                    const pct = Math.round(
                      ((f.responseCount || 0) / maxResponses) * 100
                    );
                    return (
                      <div
                        key={f.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-[8px] border border-[#F0F0F0] px-3.5 py-2.5 hover:bg-[#FAFAFA]"
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-2.5">
                          <FileText className="h-4 w-4 shrink-0 text-[#666666]" />
                          <div className="min-w-0">
                            <Link
                              href={`/results/${f.id}`}
                              className="truncate text-[13px] font-medium text-[#29252B] hover:underline"
                            >
                              {f.title}
                            </Link>
                            <p className="text-[11.5px] text-[#777777]">
                              {f.questions?.length || 0} questions ·{" "}
                              {f.status === "published" ? "Published" : "Draft"}
                            </p>
                          </div>
                        </div>

                        <div className="flex w-full sm:w-64 items-center gap-3">
                          <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#EFEFEF]">
                            <div
                              className="h-full rounded-full bg-[#3C323F]"
                              style={{ width: `${Math.max(4, pct)}%` }}
                            />
                          </div>
                          <span className="w-16 text-right text-[12.5px] font-medium text-[#29252B]">
                            {f.responseCount || 0}
                          </span>
                          <Link
                            href={`/results/${f.id}`}
                            className="rounded-[6px] p-1 text-[#666666] hover:bg-[#EFEFEF] hover:text-[#29252B]"
                            title="Open form results"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </Link>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Smart Insights (Demo) */}
          {(activeNav === "overview" || activeNav === "themes") && (
            <div className="mt-4 rounded-[12px] border border-[#E5E5E5] bg-white p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#8F43EE]" />
                  <h2 className="text-[14px] font-medium text-[#29252B]">
                    Smart insights & sentiment summary
                  </h2>
                  <span className="rounded-full bg-[#F4EDFC] px-2 py-0.5 text-[11px] font-medium text-[#8F43EE]">
                    Demo
                  </span>
                </div>
                <TrendingUp className="h-4 w-4 text-[#137A7F]" />
              </div>

              <div className="mt-3 grid gap-3 sm:grid-cols-3">
                <div className="rounded-[8px] border border-[#EFEFEF] bg-[#FAFAFA] p-3">
                  <p className="text-[12px] font-medium text-[#29252B]">
                    Top engagement driver
                  </p>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-[#666666]">
                    {forms[0]?.title || "Lead generation"} leads workspace volume with{" "}
                    {forms[0]?.responseCount || 0} submissions.
                  </p>
                </div>
                <div className="rounded-[8px] border border-[#EFEFEF] bg-[#FAFAFA] p-3">
                  <p className="text-[12px] font-medium text-[#29252B]">
                    Sentiment distribution
                  </p>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-[#666666]">
                    78% Positive · 16% Neutral · 6% Constructive (illustrative).
                  </p>
                </div>
                <div className="rounded-[8px] border border-[#EFEFEF] bg-[#FAFAFA] p-3">
                  <p className="text-[12px] font-medium text-[#29252B]">
                    Drop-off recommendation
                  </p>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-[#666666]">
                    Forms with {avgQuestions || 4} or fewer questions show higher completion.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Add Chart Modal */}
      {addChartOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleAddChart}
            className="w-full max-w-md rounded-[12px] border border-[#E5E5E5] bg-white p-5 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-[#29252B]">
                Add comparison chart
              </h2>
              <button
                type="button"
                onClick={() => setAddChartOpen(false)}
                className="rounded-[6px] p-1 text-[#666666] hover:bg-[#F3F3F3]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-[12px] font-medium text-[#29252B]">
                  Chart title
                </label>
                <input
                  type="text"
                  value={chartTitle}
                  onChange={(e) => setChartTitle(e.target.value)}
                  placeholder="e.g., Q4 Campaign Comparison"
                  className="mt-1 w-full rounded-[7px] border border-[#E5E5E5] px-3 py-2 text-[13px] focus:border-[#3C323F] focus:outline-none"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#29252B]">
                  Select up to 5 forms
                </label>
                <div className="mt-1.5 max-h-44 space-y-1.5 overflow-y-auto rounded-[8px] border border-[#E5E5E5] p-2">
                  {forms.map((f) => (
                    <label
                      key={f.id}
                      className="flex cursor-pointer items-center gap-2 rounded-[6px] px-2 py-1 text-[12.5px] hover:bg-[#F6F6F6]"
                    >
                      <input
                        type="checkbox"
                        checked={selectedFormIds.includes(f.id)}
                        onChange={() => toggleFormSelection(f.id)}
                      />
                      <span className="truncate text-[#29252B]">{f.title}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddChartOpen(false)}
                className="rounded-[7px] border border-[#E5E5E5] px-3 py-1.5 text-[12.5px] text-[#29252B] hover:bg-[#F6F6F6]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-[7px] bg-[#3C323F] px-3.5 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#29252B]"
              >
                Add chart
              </button>
            </div>
          </form>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-[8px] bg-[#29252B] px-3.5 py-2 text-[12.5px] text-white shadow-lg">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
