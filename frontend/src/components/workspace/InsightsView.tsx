"use client";

import React, { useEffect, useMemo, useState } from "react";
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
  Clock,
  Eye,
  ArrowUpDown,
  Pencil,
  Activity,
} from "lucide-react";
import { api, FormAnalytics, FormRecord, FormResponseRecord, readSessionCache, writeSessionCache } from "@/lib/api";

interface CustomChart {
  id: string;
  title: string;
  formIds: string[];
}

interface InsightsViewProps {
  forms: FormRecord[];
}

interface FormMetricsEntry {
  responses: FormResponseRecord[];
  analytics?: FormAnalytics;
}

type PerfSortKey = "responses" | "completionRate" | "views" | "avgDuration";

function formatDuration(seconds: number): string {
  if (!seconds || seconds <= 0) return "—";
  const rounded = Math.round(seconds);
  if (rounded < 60) return `${rounded}s`;
  const mins = Math.floor(rounded / 60);
  const secs = rounded % 60;
  return `${mins}m ${secs}s`;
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
  const [metricsByForm, setMetricsByForm] = useState<Record<string, FormMetricsEntry>>(
    () => readSessionCache<Record<string, FormMetricsEntry>>("formfield_cache_insights_metrics") || {}
  );
  const [metricsLoaded, setMetricsLoaded] = useState(
    () => Boolean(readSessionCache<Record<string, FormMetricsEntry>>("formfield_cache_insights_metrics"))
  );
  const [nowMs] = useState(() => Date.now());
  const [perfSort, setPerfSort] = useState<PerfSortKey>("responses");
  const [selectedPerfFormId, setSelectedPerfFormId] = useState<string>(() => forms[0]?.id || "");
  const metricsLoading = forms.length > 0 && !metricsLoaded;

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  useEffect(() => {
    if (forms.length === 0) return;
    let cancelled = false;
    api
      .getWorkspaceAnalytics()
      .then((res) => {
        if (cancelled) return;
        setMetricsByForm(res.metricsByForm);
        writeSessionCache("formfield_cache_insights_metrics", res.metricsByForm);
      })
      .catch(() => {
        // Fallback to per-form responses if batch endpoint is unavailable
        Promise.allSettled(
          forms.map(async (f) => {
            const res = await api.getFormResponses(f.id);
            return { id: f.id, res };
          })
        ).then((results) => {
          if (cancelled) return;
          const map: Record<string, FormMetricsEntry> = {};
          for (const r of results) {
            if (r.status === "fulfilled") {
              map[r.value.id] = r.value.res;
            }
          }
          setMetricsByForm(map);
          writeSessionCache("formfield_cache_insights_metrics", map);
        });
      })
      .finally(() => {
        if (!cancelled) setMetricsLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, [forms]);

  const effectiveSelectedPerfFormId = useMemo(() => {
    if (selectedPerfFormId && forms.some((f) => f.id === selectedPerfFormId)) {
      return selectedPerfFormId;
    }
    return forms[0]?.id || "";
  }, [forms, selectedPerfFormId]);

  const cutoffMs = useMemo(() => {
    if (dateRange === "all") return 0;
    const days = dateRange === "7d" ? 7 : 30;
    return nowMs - days * 24 * 60 * 60 * 1000;
  }, [dateRange, nowMs]);

  const formStats = useMemo(() => {
    return forms.map((f) => {
      const entry = metricsByForm[f.id];
      const allResponses = entry?.responses || [];
      const filteredResponses =
        cutoffMs === 0
          ? allResponses
          : allResponses.filter((r) => {
              const ts = Date.parse(r.submittedAt);
              return Number.isNaN(ts) || ts >= cutoffMs;
            });
      const responseCount = entry ? filteredResponses.length : f.responseCount || 0;
      const analytics = entry?.analytics;
      const totalViews = analytics?.totalViews ?? responseCount;
      const completedCount = analytics?.completedCount ?? responseCount;
      const partialCount = analytics?.partialCount ?? 0;
      const completionRate =
        analytics?.completionRate ??
        (totalViews > 0 ? Math.round((completedCount / totalViews) * 100) : 0);
      const avgDurationSec = analytics?.avgDurationSec ?? 0;
      return {
        form: f,
        responseCount,
        totalViews,
        completedCount,
        partialCount,
        completionRate,
        avgDurationSec,
        viewsByQuestion: analytics?.viewsByQuestion || {},
        latestSubmittedAt: filteredResponses[0]?.submittedAt || null,
      };
    });
  }, [forms, metricsByForm, cutoffMs]);

  const totalResponses = useMemo(
    () => formStats.reduce((acc, s) => acc + s.responseCount, 0),
    [formStats]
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

  const workspaceCompletionRate = useMemo(() => {
    const views = formStats.reduce((acc, s) => acc + s.totalViews, 0);
    const completed = formStats.reduce((acc, s) => acc + s.completedCount, 0);
    if (views > 0) return Math.round((completed / views) * 100);
    const rates = formStats.filter((s) => s.completionRate > 0).map((s) => s.completionRate);
    if (rates.length === 0) return 0;
    return Math.round(rates.reduce((a, b) => a + b, 0) / rates.length);
  }, [formStats]);

  const workspaceAvgDurationSec = useMemo(() => {
    const withDur = formStats.filter((s) => s.avgDurationSec > 0);
    if (withDur.length === 0) return 0;
    return Math.round(
      withDur.reduce((acc, s) => acc + s.avgDurationSec, 0) / withDur.length
    );
  }, [formStats]);

  const maxResponses = useMemo(
    () => Math.max(1, ...formStats.map((s) => s.responseCount)),
    [formStats]
  );

  const sortedPerfStats = useMemo(() => {
    const copy = [...formStats];
    copy.sort((a, b) => {
      if (perfSort === "completionRate") return b.completionRate - a.completionRate;
      if (perfSort === "views") return b.totalViews - a.totalViews;
      if (perfSort === "avgDuration") return b.avgDurationSec - a.avgDurationSec;
      return b.responseCount - a.responseCount;
    });
    return copy;
  }, [formStats, perfSort]);

  const selectedPerfStat = useMemo(
    () => formStats.find((s) => s.form.id === effectiveSelectedPerfFormId) || formStats[0] || null,
    [formStats, effectiveSelectedPerfFormId]
  );

  const questionTypeBreakdown = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const f of forms) {
      for (const q of f.questions || []) {
        const label = q.type
          .split("_")
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(" ");
        counts[label] = (counts[label] || 0) + 1;
      }
    }
    return Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6);
  }, [forms]);

  const handleExportCsv = () => {
    const header = "id,title,status,questions,responses,views,completionRate,avgDurationSec,updatedAt";
    const rows = formStats.map(
      (s) =>
        `"${s.form.id}","${s.form.title.replace(/"/g, '""')}",${s.form.status},${
          s.form.questions?.length || 0
        },${s.responseCount},${s.totalViews},${s.completionRate}%,${Math.round(
          s.avgDurationSec
        )},"${s.form.updatedAt}"`
    );
    const csv = [header, ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `formfield-insights-${dateRange}.csv`;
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

  const topForm = useMemo(() => {
    if (formStats.length === 0) return null;
    return [...formStats].sort((a, b) => b.responseCount - a.responseCount)[0];
  }, [formStats]);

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
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E5E5E5] pb-3.5">
            <div>
              <h1 className="text-[24px] font-semibold text-[#29252B] tracking-[-0.025em]">
                {activeNav === "overview"
                  ? "Workspace overview"
                  : activeNav === "performance"
                  ? "Form performance"
                  : "Smart insights"}
              </h1>
              <p className="text-[12.5px] text-[#666666]">
                {activeNav === "overview"
                  ? "Cross-workspace submission volume, question mix, and active forms."
                  : activeNav === "performance"
                  ? "Per-form views, completion rates, average duration, and question drop-off."
                  : "Automated highlights and sentiment patterns across your workspace."}
              </p>
            </div>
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

          {/* Mobile Dashboard Switcher */}
          <div className="mt-3 flex md:hidden items-center gap-1.5 overflow-x-auto pb-1">
            {[
              { id: "overview", label: "Workspace overview" },
              { id: "performance", label: "Form performance" },
              { id: "themes", label: "Smart insights" },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() =>
                  setActiveNav(item.id as "overview" | "performance" | "themes")
                }
                className={`shrink-0 rounded-full px-3 py-1 text-[12px] font-medium ${
                  activeNav === item.id
                    ? "bg-[#29252B] text-white"
                    : "border border-[#E5E5E5] bg-white text-[#555555]"
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {/* Summary Metrics */}
          <div className="mt-5 grid grid-cols-2 gap-3.5 lg:grid-cols-4">
            <div className="rounded-[14px] border border-[#EAEAEF] bg-white px-4 py-4 shadow-[0_2px_10px_rgba(25,25,25,0.03)]">
              <p className="text-[12.5px] font-medium text-[#666666]">
                Total responses ({dateRange === "all" ? "all" : dateRange})
              </p>
              <p className="mt-1.5 text-[26px] font-bold tracking-[-0.025em] tabular-nums text-[#29252B]">
                {totalResponses}
              </p>
              <p className="mt-1 text-[11.5px] font-semibold text-[#137A7F]">
                {metricsLoading ? "Syncing analytics..." : "Live from SQLite"}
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
              <p className="text-[12.5px] font-medium text-[#666666]">Completion rate</p>
              <p className="mt-1.5 text-[26px] font-bold tracking-[-0.025em] tabular-nums text-[#29252B]">
                {workspaceCompletionRate}%
              </p>
              <p className="mt-1 text-[11.5px] text-[#666666]">
                Avg time: {formatDuration(workspaceAvgDurationSec)}
              </p>
            </div>
          </div>

          {/* Custom Charts */}
          {customCharts.map((chart) => {
            const chartForms = formStats.filter((s) => chart.formIds.includes(s.form.id));
            const localMax = Math.max(1, ...chartForms.map((s) => s.responseCount));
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
                  {chartForms.map((s) => (
                    <div key={s.form.id} className="flex items-center gap-3">
                      <span className="w-40 truncate text-[12.5px] text-[#29252B]">
                        {s.form.title}
                      </span>
                      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#F1F1F1]">
                        <div
                          className="h-full rounded-full bg-[#6D28D9]"
                          style={{
                            width: `${Math.max(
                              6,
                              Math.round((s.responseCount / localMax) * 100)
                            )}%`,
                          }}
                        />
                      </div>
                      <span className="w-16 text-right text-[12px] font-medium text-[#29252B]">
                        {s.responseCount}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}

          {/* WORKSPACE OVERVIEW DASHBOARD */}
          {activeNav === "overview" && (
            <div className="mt-4 grid gap-4 lg:grid-cols-3">
              <div className="lg:col-span-2 rounded-[14px] border border-[#E5E5E5] bg-white p-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <BarChart3 className="h-4 w-4 text-[#6D28D9]" />
                    <h2 className="text-[14.5px] font-semibold text-[#29252B]">
                      Responses by form
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveNav("performance")}
                    className="text-[12px] font-medium text-[#6D28D9] hover:underline"
                  >
                    View performance breakdown →
                  </button>
                </div>

                {formStats.length === 0 ? (
                  <p className="py-10 text-center text-[13px] text-[#666666]">
                    No forms available yet.
                  </p>
                ) : (
                  <div className="mt-4 space-y-2.5">
                    {formStats.map((s) => {
                      const pct = Math.round((s.responseCount / maxResponses) * 100);
                      return (
                        <div
                          key={s.form.id}
                          className="flex flex-wrap items-center justify-between gap-3 rounded-[9px] border border-[#F0F0F0] px-3.5 py-2.5 hover:bg-[#FAFAFA]"
                        >
                          <div className="flex min-w-0 flex-1 items-center gap-2.5">
                            <FileText className="h-4 w-4 shrink-0 text-[#666666]" />
                            <div className="min-w-0">
                              <Link
                                href={`/results/${s.form.id}`}
                                className="truncate text-[13px] font-medium text-[#29252B] hover:underline"
                              >
                                {s.form.title}
                              </Link>
                              <p className="text-[11.5px] text-[#777777]">
                                {s.form.questions?.length || 0} questions ·{" "}
                                {s.form.status === "published" ? "Published" : "Draft"}
                              </p>
                            </div>
                          </div>

                          <div className="flex w-full sm:w-56 items-center gap-3">
                            <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#EFEFEF]">
                              <div
                                className="h-full rounded-full bg-[#3C323F]"
                                style={{ width: `${Math.max(4, pct)}%` }}
                              />
                            </div>
                            <span className="w-10 text-right text-[12.5px] font-semibold tabular-nums text-[#29252B]">
                              {s.responseCount}
                            </span>
                            <Link
                              href={`/results/${s.form.id}`}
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

              {/* Workspace Question Mix & Health */}
              <div className="rounded-[14px] border border-[#E5E5E5] bg-white p-5 space-y-4">
                <div className="flex items-center gap-2">
                  <Activity className="h-4 w-4 text-[#137A7F]" />
                  <h2 className="text-[14.5px] font-semibold text-[#29252B]">
                    Question type mix
                  </h2>
                </div>
                {questionTypeBreakdown.length === 0 ? (
                  <p className="text-[12.5px] text-[#666666]">No questions configured yet.</p>
                ) : (
                  <div className="space-y-2.5">
                    {questionTypeBreakdown.map(([label, count]) => {
                      const maxQ = questionTypeBreakdown[0]?.[1] || 1;
                      return (
                        <div key={label} className="space-y-1">
                          <div className="flex items-center justify-between text-[12px]">
                            <span className="font-medium text-[#29252B]">{label}</span>
                            <span className="tabular-nums text-[#666666]">{count}</span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#F1F1F4]">
                            <div
                              className="h-full rounded-full bg-[#8F43EE]"
                              style={{ width: `${Math.round((count / maxQ) * 100)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
                {topForm && (
                  <div className="rounded-[10px] border border-[#EAEAEF] bg-[#FAFAFB] p-3">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#666666]">
                      Top performing form
                    </p>
                    <p className="mt-1 truncate text-[13px] font-semibold text-[#29252B]">
                      {topForm.form.title}
                    </p>
                    <p className="mt-0.5 text-[12px] text-[#666666]">
                      {topForm.responseCount} responses · {topForm.completionRate}% completion
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* FORM PERFORMANCE DASHBOARD */}
          {activeNav === "performance" && (
            <div className="mt-4 space-y-4">
              <div className="rounded-[14px] border border-[#E5E5E5] bg-white p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="h-4 w-4 text-[#6D28D9]" />
                    <h2 className="text-[14.5px] font-semibold text-[#29252B]">
                      Per-form conversion &amp; timing
                    </h2>
                  </div>
                  <div className="flex items-center gap-2 text-[12px]">
                    <ArrowUpDown className="h-3.5 w-3.5 text-[#666666]" />
                    <span className="text-[#666666]">Sort by:</span>
                    <select
                      value={perfSort}
                      onChange={(e) => setPerfSort(e.target.value as PerfSortKey)}
                      className="rounded-[7px] border border-[#E5E5E5] bg-white px-2.5 py-1 text-[12px] font-medium text-[#29252B] focus:outline-none"
                    >
                      <option value="responses">Responses</option>
                      <option value="completionRate">Completion rate</option>
                      <option value="views">Total views</option>
                      <option value="avgDuration">Avg. time</option>
                    </select>
                  </div>
                </div>

                {sortedPerfStats.length === 0 ? (
                  <p className="py-10 text-center text-[13px] text-[#666666]">
                    No forms available yet.
                  </p>
                ) : (
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-[#EFEFEF] text-[11.5px] font-semibold uppercase tracking-wider text-[#666666]">
                          <th className="py-2.5 pr-3">Form</th>
                          <th className="py-2.5 px-3 text-right">
                            <span className="inline-flex items-center gap-1">
                              <Eye className="h-3 w-3" /> Views
                            </span>
                          </th>
                          <th className="py-2.5 px-3 text-right">Completed</th>
                          <th className="py-2.5 px-3 text-right">Partial</th>
                          <th className="py-2.5 px-3">Completion rate</th>
                          <th className="py-2.5 px-3 text-right">
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3 w-3" /> Avg. time
                            </span>
                          </th>
                          <th className="py-2.5 pl-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F3F3F5] text-[13px]">
                        {sortedPerfStats.map((s) => {
                          const isSelected = selectedPerfStat?.form.id === s.form.id;
                          return (
                            <tr
                              key={s.form.id}
                              onClick={() => setSelectedPerfFormId(s.form.id)}
                              className={`cursor-pointer transition-colors ${
                                isSelected ? "bg-[#F5EEFD]/55" : "hover:bg-[#FAFAFA]"
                              }`}
                            >
                              <td className="py-3 pr-3">
                                <div className="flex items-center gap-2">
                                  <span className="font-medium text-[#29252B] truncate max-w-[220px]">
                                    {s.form.title}
                                  </span>
                                  <span
                                    className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${
                                      s.form.status === "published"
                                        ? "bg-[#EFF8F7] text-[#1F7A70]"
                                        : "bg-[#F3F3F5] text-[#666666]"
                                    }`}
                                  >
                                    {s.form.status === "published" ? "Live" : "Draft"}
                                  </span>
                                </div>
                              </td>
                              <td className="py-3 px-3 text-right tabular-nums text-[#555555]">
                                {s.totalViews}
                              </td>
                              <td className="py-3 px-3 text-right tabular-nums font-semibold text-[#29252B]">
                                {s.responseCount}
                              </td>
                              <td className="py-3 px-3 text-right tabular-nums text-[#666666]">
                                {s.partialCount}
                              </td>
                              <td className="py-3 px-3 min-w-[140px]">
                                <div className="flex items-center gap-2">
                                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#EFEFEF]">
                                    <div
                                      className="h-full rounded-full bg-[#1F7A70]"
                                      style={{ width: `${Math.min(100, s.completionRate)}%` }}
                                    />
                                  </div>
                                  <span className="w-10 text-right text-[12px] font-semibold tabular-nums text-[#29252B]">
                                    {s.completionRate}%
                                  </span>
                                </div>
                              </td>
                              <td className="py-3 px-3 text-right tabular-nums text-[#555555]">
                                {formatDuration(s.avgDurationSec)}
                              </td>
                              <td
                                className="py-3 pl-3 text-right"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <div className="inline-flex items-center gap-1">
                                  <Link
                                    href={`/results/${s.form.id}`}
                                    className="rounded-[6px] border border-[#E5E5E5] bg-white px-2 py-1 text-[11.5px] font-medium text-[#29252B] hover:bg-[#F5F5F7]"
                                  >
                                    Results
                                  </Link>
                                  <Link
                                    href={`/builder/${s.form.id}`}
                                    className="rounded-[6px] p-1 text-[#666666] hover:bg-[#EFEFEF] hover:text-[#29252B]"
                                    title="Edit form"
                                  >
                                    <Pencil className="h-3.5 w-3.5" />
                                  </Link>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Selected Form Question Drop-Off Funnel */}
              {selectedPerfStat && (
                <div className="rounded-[14px] border border-[#E5E5E5] bg-white p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="text-[14.5px] font-semibold text-[#29252B]">
                        Question drop-off funnel · {selectedPerfStat.form.title}
                      </h3>
                      <p className="text-[12px] text-[#666666]">
                        Click any row in the table above to inspect its step-by-step retention.
                      </p>
                    </div>
                    <Link
                      href={`/results/${selectedPerfStat.form.id}`}
                      className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#6D28D9] hover:underline"
                    >
                      Open full results <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  </div>

                  {selectedPerfStat.form.questions.length === 0 ? (
                    <p className="py-6 text-[12.5px] text-[#666666]">
                      This form has no questions yet.
                    </p>
                  ) : (
                    <div className="mt-4 space-y-2.5">
                      {(() => {
                        const baseViews = Math.max(
                          1,
                          selectedPerfStat.totalViews,
                          ...selectedPerfStat.form.questions.map(
                            (q) => selectedPerfStat.viewsByQuestion[q.id] || 0
                          )
                        );
                        return selectedPerfStat.form.questions.map((q, idx) => {
                          const qViews =
                            selectedPerfStat.viewsByQuestion[q.id] ??
                            selectedPerfStat.responseCount;
                          const retentionPct = Math.min(
                            100,
                            Math.round((qViews / baseViews) * 100)
                          );
                          return (
                            <div
                              key={q.id}
                              className="flex flex-wrap items-center gap-3 rounded-[9px] border border-[#F0F0F0] px-3.5 py-2.5"
                            >
                              <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#F5EEFD] text-[11.5px] font-bold text-[#6D28D9]">
                                {idx + 1}
                              </span>
                              <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-[#29252B]">
                                {q.title || "Untitled question"}
                              </span>
                              <div className="flex w-full sm:w-64 items-center gap-2.5">
                                <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#EFEFEF]">
                                  <div
                                    className="h-full rounded-full bg-[#6D28D9]"
                                    style={{ width: `${Math.max(4, retentionPct)}%` }}
                                  />
                                </div>
                                <span className="w-20 text-right text-[12px] font-medium tabular-nums text-[#555555]">
                                  {qViews} ({retentionPct}%)
                                </span>
                              </div>
                            </div>
                          );
                        });
                      })()}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Smart Insights (Demo) */}
          {activeNav === "themes" && (
            <div className="mt-4 rounded-[12px] border border-[#E5E5E5] bg-white p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[#8F43EE]" />
                  <h2 className="text-[14px] font-medium text-[#29252B]">
                    Smart insights &amp; sentiment summary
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
                    {topForm?.form.title || "Lead generation"} leads workspace volume with{" "}
                    {topForm?.responseCount || 0} submissions.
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
