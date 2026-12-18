"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  Download,
  ExternalLink,
  Loader2,
  Pencil,
  Search,
  ChevronLeft,
  ChevronRight,
  BarChart3,
  ListChecks,
  Table2,
  UserCheck,
  Clock,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
} from "lucide-react";
import { api, FormAnalytics, FormRecord, FormResponseRecord } from "@/lib/api";
import { ThemeModeToggle } from "@/components/ThemeModeToggle";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "http://127.0.0.1:8008";

type ResultsSubTab = "performance" | "summary" | "responses" | "individual";

function ResultsContent() {
  const params = useParams<{ id: string }>();
  const formId = params.id;
  const reducedMotion = useReducedMotion();

  const [form, setForm] = useState<FormRecord | null>(null);
  const [responses, setResponses] = useState<FormResponseRecord[]>([]);
  const [analytics, setAnalytics] = useState<FormAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeSubTab, setActiveSubTab] = useState<ResultsSubTab>("performance");
  const [selectedIdx, setSelectedIdx] = useState<number>(0);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "completed" | "partial">("all");
  const [dateRange, setDateRange] = useState<"all" | "7d" | "30d">("all");
  const [includePartialInSummary, setIncludePartialInSummary] = useState(true);
  const [refNowMs, setRefNowMs] = useState(0);
  const [lastSyncedAt, setLastSyncedAt] = useState<string>("");
  const [syncing, setSyncing] = useState(false);

  const filteredResponses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const rangeMs =
      dateRange === "7d"
        ? 7 * 24 * 60 * 60 * 1000
        : dateRange === "30d"
          ? 30 * 24 * 60 * 60 * 1000
          : 0;
    return responses.filter((r) => {
      if (statusFilter === "completed" && r.isPartial) return false;
      if (statusFilter === "partial" && !r.isPartial) return false;
      if (rangeMs > 0 && refNowMs > 0) {
        const ts = new Date(r.submittedAt).getTime();
        if (!Number.isNaN(ts) && refNowMs - ts > rangeMs) return false;
      }
      if (q) {
        const inId = r.id.toLowerCase().includes(q);
        const inAnswers = Object.values(r.answers || {}).some((v) =>
          String(v).toLowerCase().includes(q)
        );
        if (!inId && !inAnswers) return false;
      }
      return true;
    });
  }, [responses, searchQuery, statusFilter, dateRange, refNowMs]);

  const fetchLatest = useCallback(() => {
    setSyncing(true);
    api
      .getFormResponses(formId)
      .then((data) => {
        setForm(data.form);
        setResponses(data.responses);
        setAnalytics(data.analytics ?? null);
        const now = Date.now();
        setRefNowMs(now);
        setLastSyncedAt(new Date(now).toLocaleTimeString());
        setLoading(false);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Failed to load results");
        setLoading(false);
      })
      .finally(() => {
        setSyncing(false);
      });
  }, [formId]);

  useEffect(() => {
    let active = true;
    const poll = () => {
      if (!active) return;
      if (typeof document !== "undefined" && document.visibilityState !== "visible") {
        return;
      }
      fetchLatest();
    };

    const t = window.setTimeout(poll, 0);
    const interval = window.setInterval(poll, 4000);
    window.addEventListener("focus", poll);
    return () => {
      active = false;
      window.clearTimeout(t);
      window.clearInterval(interval);
      window.removeEventListener("focus", poll);
    };
  }, [fetchLatest]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF9FB] text-[#2A222B]">
        <Loader2 className="h-6 w-6 animate-spin mr-2" /> Loading results...
      </div>
    );
  }

  if (!form) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#FAF9FB] text-[#2A222B] p-6">
        <p className="text-[18px]">{error || "Form not found"}</p>
        <Link href="/workspace" className="mt-4 text-[#8F43EE] underline">
          Back to Workspace
        </Link>
      </div>
    );
  }

  const flatQuestions = form.questions.flatMap((q) =>
    q.children && q.children.length > 0 ? q.children : [q]
  );

  const completedCount = responses.filter((r) => !r.isPartial).length;
  const partialCount = responses.filter((r) => r.isPartial).length;
  const summaryPool = includePartialInSummary
    ? responses
    : responses.filter((r) => !r.isPartial);

  const safeSelectedIdx =
    filteredResponses.length > 0
      ? Math.min(selectedIdx, filteredResponses.length - 1)
      : 0;
  const selectedResponse = filteredResponses[safeSelectedIdx] ?? null;

  const formatDuration = (sec: number) => {
    if (!sec || sec <= 0) return "—";
    if (sec < 60) return `${sec}s`;
    const mins = Math.floor(sec / 60);
    const rem = Math.round(sec % 60);
    return `${mins}m ${rem}s`;
  };

  const countAnswered = (r: FormResponseRecord) =>
    r.answeredCount ??
    flatQuestions.filter((q) => String(r.answers?.[q.id] || "").trim().length > 0).length;

  const formatRelativeTime = (iso: string) => {
    if (!refNowMs) return "";
    const ts = new Date(iso).getTime();
    if (Number.isNaN(ts)) return "";
    const diffSec = Math.max(0, Math.round((refNowMs - ts) / 1000));
    if (diffSec < 60) return "Just now";
    if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
    if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
    return `${Math.floor(diffSec / 86400)}d ago`;
  };

  const ratingQuestions = flatQuestions.filter((q) => q.type === "rating");
  const allRatingNums: number[] = [];
  for (const rq of ratingQuestions) {
    for (const r of responses) {
      const val = Number(r.answers[rq.id]);
      if (!Number.isNaN(val) && val > 0) allRatingNums.push(val);
    }
  }
  const avgRating =
    allRatingNums.length > 0
      ? (allRatingNums.reduce((a, b) => a + b, 0) / allRatingNums.length).toFixed(1)
      : null;

  const dropOffRate =
    analytics && analytics.totalViews > 0
      ? Math.max(0, 100 - analytics.completionRate)
      : 0;

  const openIndividualResponse = (idx: number) => {
    setSelectedIdx(idx);
    setActiveSubTab("individual");
  };

  return (
    <div className="min-h-screen bg-[#FAF9FB] text-[#2A222B]">
      {/* Top Bar */}
      <header className="bg-[#2A222B] text-white">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between px-5 sm:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/workspace"
              className="rounded-lg p-1.5 text-white/80 hover:bg-white/10"
              aria-label="Back to workspace"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <span className="truncate font-semibold">{form.title} — Results</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <ThemeModeToggle />
            <a
              href={`${API_BASE}/api/forms/${form.id}/responses.csv`}
              download={`${form.slug || form.id}-responses.csv`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 px-3 py-1.5 text-[12px] hover:bg-white/10"
            >
              <Download className="h-3.5 w-3.5" /> Export CSV
            </a>
            <Link
              href={`/builder/${form.id}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 px-3 py-1.5 text-[12px] hover:bg-white/10"
            >
              <Pencil className="h-3.5 w-3.5" /> Builder
            </Link>
            <Link
              href={`/f/${form.slug}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#FAF9FB] px-3 py-1.5 text-[12px] font-medium text-[#2A222B]"
            >
              <ExternalLink className="h-3.5 w-3.5" /> Open Form
            </Link>
          </div>
        </div>
      </header>

      {/* Typeform-Style Sub-Tabs Navigation */}
      <nav className="border-b border-[#EAEAEF] bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-5 sm:px-8">
          <div className="flex items-center gap-1 sm:gap-2 overflow-x-auto">
            {(
              [
                { id: "performance", label: "Form performance", icon: BarChart3 },
                { id: "summary", label: "Response summary", icon: ListChecks },
                {
                  id: "responses",
                  label: "Responses",
                  count: responses.length,
                  icon: Table2,
                },
                {
                  id: "individual",
                  label: "Individual responses",
                  count: filteredResponses.length,
                  icon: UserCheck,
                },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const isActive = activeSubTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveSubTab(tab.id)}
                  className={`relative flex shrink-0 items-center gap-2 border-b-2 px-3 py-3.5 text-[13.5px] transition-colors ${
                    isActive
                      ? "border-[#2A222B] font-semibold text-[#2A222B]"
                      : "border-transparent font-medium text-[#5E5460] hover:text-[#2A222B]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{tab.label}</span>
                  {"count" in tab && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                        isActive
                          ? "bg-[#F3EEFF] text-[#6D28D9]"
                          : "bg-[#F3F2F6] text-[#5E5460]"
                      }`}
                    >
                      {tab.count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="hidden md:flex items-center gap-2 shrink-0 text-[11.5px] text-[#5E5460]">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C6E3DF] bg-[#EFF8F7] px-2.5 py-0.5 font-semibold text-[#1F7A70]">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#1F7A70] opacity-75" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#1F7A70]" />
              </span>
              Live {lastSyncedAt ? `· ${lastSyncedAt}` : ""}
            </span>
            <button
              type="button"
              onClick={fetchLatest}
              title="Refresh live results"
              className="rounded-lg border border-[#EAEAEF] p-1.5 text-[#5E5460] hover:bg-[#FAF9FB] hover:text-[#2A222B]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${syncing ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>
      </nav>

      <main className="mx-auto max-w-6xl px-5 sm:px-8 py-8 space-y-7">
        {/* TAB 1: FORM PERFORMANCE */}
        {activeSubTab === "performance" && (
          <>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h1 className="text-[24px] font-bold tracking-[-0.025em] text-[#2A222B]">
                  Form performance
                </h1>
                <p className="text-[13px] text-[#5E5460]">
                  Key metrics showing views, starts, completed vs. half-filled submissions, and drop-off.
                </p>
              </div>
              {partialCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter("partial");
                    setActiveSubTab("responses");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-3 py-1.5 text-[12px] font-semibold text-[#B45309] hover:opacity-90"
                >
                  <AlertCircle className="h-3.5 w-3.5" />
                  {partialCount} half-filled {partialCount === 1 ? "response" : "responses"} captured
                </button>
              )}
            </div>

            {/* At a Glance Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
              <div className="rounded-2xl border border-[#EAEAEF] bg-white p-5 shadow-[0_2px_10px_rgba(25,25,25,0.03)]">
                <p className="text-[11.5px] font-semibold uppercase tracking-wider text-[#5E5460]">
                  Views
                </p>
                <p className="mt-2 text-[32px] font-bold tracking-[-0.03em] tabular-nums text-[#2A222B]">
                  {analytics?.totalViews ?? responses.length}
                </p>
                <p className="mt-1 text-[11.5px] text-[#5E5460]">Unique form loads</p>
              </div>

              <div className="rounded-2xl border border-[#EAEAEF] bg-white p-5 shadow-[0_2px_10px_rgba(25,25,25,0.03)]">
                <p className="text-[11.5px] font-semibold uppercase tracking-wider text-[#5E5460]">
                  Starts (incl. partial)
                </p>
                <p className="mt-2 text-[32px] font-bold tracking-[-0.03em] tabular-nums text-[#2A222B]">
                  {analytics?.totalStarts ?? responses.length}
                </p>
                <p className="mt-1 text-[11.5px] text-[#5E5460]">
                  {completedCount} full · {partialCount} half-filled
                </p>
              </div>

              <div className="rounded-2xl border border-[#EAEAEF] bg-white p-5 shadow-[0_2px_10px_rgba(25,25,25,0.03)]">
                <p className="text-[11.5px] font-semibold uppercase tracking-wider text-[#5E5460]">
                  Submissions
                </p>
                <p className="mt-2 text-[32px] font-bold tracking-[-0.03em] tabular-nums text-[#2A222B]">
                  {completedCount}
                </p>
                <p className="mt-1 text-[11.5px] text-[#5E5460]">
                  {analytics?.recent24hCount ? `${analytics.recent24hCount} in last 24h` : "Completed forms"}
                </p>
              </div>

              <div className="rounded-2xl border border-[#EAEAEF] bg-white p-5 shadow-[0_2px_10px_rgba(25,25,25,0.03)]">
                <p className="text-[11.5px] font-semibold uppercase tracking-wider text-[#5E5460]">
                  Completion Rate
                </p>
                <p className="mt-2 text-[32px] font-bold tracking-[-0.03em] tabular-nums text-[#1F7A70]">
                  {analytics ? `${analytics.completionRate}%` : completedCount > 0 ? "100%" : "0%"}
                </p>
                <p className="mt-1 text-[11.5px] text-[#5E5460]">
                  {dropOffRate}% drop-off
                </p>
              </div>

              <div className="rounded-2xl border border-[#EAEAEF] bg-white p-5 shadow-[0_2px_10px_rgba(25,25,25,0.03)]">
                <p className="text-[11.5px] font-semibold uppercase tracking-wider text-[#5E5460]">
                  Time to Complete
                </p>
                <p className="mt-2 text-[30px] font-bold tracking-[-0.03em] tabular-nums text-[#6D28D9]">
                  {analytics ? formatDuration(analytics.avgDurationSec) : "—"}
                </p>
                <p className="mt-1 text-[11.5px] text-[#5E5460]">
                  {analytics?.fastestDurationSec
                    ? `${formatDuration(analytics.fastestDurationSec)} – ${formatDuration(analytics.slowestDurationSec || 0)}`
                    : avgRating
                      ? `Avg rating: ${avgRating} / 5 ★`
                      : "Tracked on live submits"}
                </p>
              </div>
            </div>

            {/* 7-Day Live Submission Activity */}
            {analytics?.responsesPerDay && analytics.responsesPerDay.length > 0 && (
              <section className="rounded-2xl border border-[#EAEAEF] bg-white p-6 shadow-[0_2px_10px_rgba(25,25,25,0.03)]">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <div>
                    <h2 className="text-[18px] font-bold tracking-[-0.02em] text-[#2A222B]">
                      7-Day Live Activity
                    </h2>
                    <p className="text-[12.5px] text-[#5E5460]">
                      Daily completed vs. half-filled submissions
                    </p>
                  </div>
                  <div className="flex items-center gap-3 text-[11.5px] text-[#5E5460]">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm bg-[#6D28D9]" /> Completed
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm bg-amber-400" /> Half-filled
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-7 gap-2.5 items-end h-28 pt-2">
                  {(() => {
                    const maxDay = Math.max(
                      1,
                      ...analytics.responsesPerDay.map((d) => d.completed + d.partial)
                    );
                    return analytics.responsesPerDay.map((d) => {
                      const total = d.completed + d.partial;
                      const compH = Math.round((d.completed / maxDay) * 72);
                      const partH = Math.round((d.partial / maxDay) * 72);
                      return (
                        <div key={d.date} className="flex flex-col items-center gap-1.5">
                          <span className="text-[11px] font-semibold tabular-nums text-[#5E5460]">
                            {total}
                          </span>
                          <div className="w-full max-w-[36px] flex flex-col justify-end rounded-md bg-[#FAF9FB] h-[72px] overflow-hidden">
                            {partH > 0 && (
                              <div
                                className="w-full bg-amber-400"
                                style={{ height: `${partH}px` }}
                              />
                            )}
                            {compH > 0 && (
                              <div
                                className="w-full bg-[#6D28D9]"
                                style={{ height: `${compH}px` }}
                              />
                            )}
                          </div>
                          <span className="text-[10.5px] text-[#5E5460]">
                            {d.date.slice(5)}
                          </span>
                        </div>
                      );
                    });
                  })()}
                </div>
              </section>
            )}

            {/* Question Drop-Off Funnel */}
            {flatQuestions.length > 0 && (
              <section className="rounded-2xl border border-[#EAEAEF] bg-white p-6 shadow-[0_2px_10px_rgba(25,25,25,0.03)] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-[20px] font-bold tracking-[-0.02em] text-[#2A222B]">
                      Question Drop-Off Funnel
                    </h2>
                    <p className="text-[12.5px] text-[#5E5460]">
                      Step-by-step retention from first question view through final submission
                    </p>
                  </div>
                  <span className="rounded-full bg-[#F3EEFF] px-3 py-1 text-[11.5px] font-semibold text-[#6D28D9]">
                    {analytics?.totalViews || responses.length} total sessions
                  </span>
                </div>

                <div className="space-y-3">
                  {(() => {
                    const topBaseline = Math.max(
                      1,
                      analytics?.totalViews || 0,
                      ...flatQuestions.map((q) => analytics?.viewsByQuestion?.[q.id] ?? 0),
                      responses.length
                    );
                    return flatQuestions.map((q, idx) => {
                      const views =
                        analytics?.viewsByQuestion?.[q.id] ??
                        responses.filter((r) => Boolean(r.answers[q.id])).length;
                      const pct = Math.min(100, Math.round((views / topBaseline) * 100));
                      return (
                        <div key={q.id} className="space-y-1">
                          <div className="flex items-center justify-between gap-3 text-[12.5px]">
                            <span className="truncate font-medium text-[#2A222B]">
                              <span className="mr-2 inline-flex h-5 min-w-5 items-center justify-center rounded bg-[#F3EEFF] px-1 text-[11px] font-semibold text-[#6D28D9]">
                                {idx + 1}
                              </span>
                              {q.title || "Untitled question"}
                            </span>
                            <span className="shrink-0 tabular-nums font-semibold text-[#5E5460]">
                              {views} views ({pct}%)
                            </span>
                          </div>
                          <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#FAF9FB]">
                            <motion.div
                              initial={reducedMotion ? false : { scaleX: 0 }}
                              animate={{ scaleX: 1 }}
                              transition={{ duration: 0.4, delay: idx * 0.04 }}
                              className="h-full origin-left rounded-full bg-gradient-to-r from-[#6D28D9] to-[#8B5CF6]"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </div>
                      );
                    });
                  })()}
                </div>
              </section>
            )}
          </>
        )}

        {/* TAB 2: RESPONSE SUMMARY */}
        {activeSubTab === "summary" && (
          <section className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-[24px] font-bold tracking-[-0.025em] text-[#2A222B]">
                  Response summary
                </h1>
                <p className="text-[13px] text-[#5E5460]">
                  Aggregated answers across {summaryPool.length}{" "}
                  {includePartialInSummary ? "total (completed + half-filled)" : "completed"} responses.
                </p>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#EAEAEF] bg-white px-3.5 py-2 text-[12.5px] font-medium text-[#2A222B]">
                <input
                  type="checkbox"
                  checked={includePartialInSummary}
                  onChange={(e) => setIncludePartialInSummary(e.target.checked)}
                />
                Include half-filled responses ({partialCount})
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {flatQuestions.map((q, idx) => {
                const counts: Record<string, number> = {};
                let answeredCount = 0;
                for (const r of summaryPool) {
                  const ans = r.answers[q.id];
                  if (ans) {
                    counts[ans] = (counts[ans] || 0) + 1;
                    answeredCount += 1;
                  }
                }
                const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
                const qNums =
                  q.type === "rating" || q.type === "number"
                    ? summaryPool
                        .map((r) => Number(r.answers[q.id]))
                        .filter((n) => !Number.isNaN(n))
                    : [];
                const qAvg =
                  qNums.length > 0
                    ? (qNums.reduce((a, b) => a + b, 0) / qNums.length).toFixed(1)
                    : null;
                const responseRate = summaryPool.length
                  ? Math.round((answeredCount / summaryPool.length) * 100)
                  : 0;

                return (
                  <div
                    key={q.id}
                    className="rounded-2xl border border-[#EAEAEF] bg-white p-6 shadow-[0_2px_10px_rgba(25,25,25,0.02)]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6D28D9]">
                        Question {idx + 1} · {q.variant || q.type.replace("_", " ")}
                      </p>
                      <div className="flex items-center gap-1.5">
                        {qAvg && (
                          <span className="rounded-full bg-[#F3EEFF] px-2.5 py-0.5 text-[11px] font-semibold text-[#6D28D9]">
                            Avg {qAvg}
                            {q.type === "rating" ? " ★" : ""}
                          </span>
                        )}
                        <span className="rounded-full bg-[#FAF9FB] border border-[#EAEAEF] px-2.5 py-0.5 text-[11px] font-medium text-[#5E5460]">
                          {answeredCount}/{summaryPool.length} ({responseRate}%)
                        </span>
                      </div>
                    </div>
                    <h3 className="mt-1 text-[17px] font-semibold">{q.title || "Untitled question"}</h3>
                    {entries.length === 0 ? (
                      <p className="mt-3 text-[13px] text-[#5E5460]">No answers yet.</p>
                    ) : (
                      <div className="mt-4 space-y-2.5">
                        {entries.map(([val, cnt]) => {
                          const pct = summaryPool.length
                            ? Math.round((cnt / summaryPool.length) * 100)
                            : 0;
                          return (
                            <div key={val}>
                              <div className="flex justify-between text-[13px] mb-1">
                                <span className="truncate font-medium">{val}</span>
                                <span className="text-[#5E5460]">
                                  {cnt} ({pct}%)
                                </span>
                              </div>
                              <div className="h-2 w-full rounded-full bg-[#FAF9FB] overflow-hidden">
                                <motion.div
                                  initial={reducedMotion ? false : { scaleX: 0 }}
                                  animate={{ scaleX: 1 }}
                                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                                  className="h-full rounded-full bg-[#8F43EE] origin-left"
                                  style={{ width: `${pct}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* TAB 3: RESPONSES TABLE (INCLUDES HALF-FILLED & COMPLETED) */}
        {activeSubTab === "responses" && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-[24px] font-bold tracking-[-0.025em] text-[#2A222B]">
                  Responses
                </h1>
                <p className="text-[13px] text-[#5E5460]">
                  Showing {filteredResponses.length} of {responses.length} submissions (click any row to inspect full Q&amp;A).
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5E5460]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setSelectedIdx(0);
                    }}
                    placeholder="Search answers..."
                    aria-label="Search submissions"
                    className="h-[34px] w-48 sm:w-56 rounded-[9px] border border-[#EAEAEF] bg-white pl-8 pr-3 text-[12.5px] text-[#2A222B] placeholder:text-[#8E8A94] focus:border-[#6D28D9] focus:outline-none"
                  />
                </div>

                <div className="inline-flex h-[34px] items-center rounded-[9px] border border-[#EAEAEF] bg-white p-0.5 text-[12px]">
                  {(
                    [
                      { id: "all", label: `All (${responses.length})` },
                      { id: "completed", label: `Completed (${completedCount})` },
                      { id: "partial", label: `Half-filled (${partialCount})` },
                    ] as const
                  ).map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => {
                        setStatusFilter(st.id);
                        setSelectedIdx(0);
                      }}
                      className={`h-full rounded-[7px] px-2.5 font-medium transition-colors ${
                        statusFilter === st.id
                          ? "bg-[#F3EEFF] font-semibold text-[#6D28D9]"
                          : "text-[#5E5460] hover:text-[#2A222B]"
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>

                <select
                  value={dateRange}
                  onChange={(e) => {
                    setDateRange(e.target.value as "all" | "7d" | "30d");
                    setSelectedIdx(0);
                  }}
                  aria-label="Filter by date range"
                  className="h-[34px] rounded-[9px] border border-[#EAEAEF] bg-white px-2.5 text-[12px] font-medium text-[#2A222B] focus:border-[#6D28D9] focus:outline-none"
                >
                  <option value="all">All time</option>
                  <option value="7d">Last 7 days</option>
                  <option value="30d">Last 30 days</option>
                </select>
              </div>
            </div>

            <div className="overflow-x-auto rounded-2xl border border-[#EAEAEF] bg-white shadow-[0_2px_10px_rgba(25,25,25,0.02)]">
              <table className="w-full text-left text-[13px]">
                <thead className="border-b border-[#EAEAEF] bg-[#FAF9FB] text-[#5E5460]">
                  <tr>
                    <th className="px-4 py-3 font-semibold">Submitted / Saved</th>
                    <th className="px-4 py-3 font-semibold">Status</th>
                    <th className="px-4 py-3 font-semibold">Completion</th>
                    <th className="px-4 py-3 font-semibold">Time Taken</th>
                    {responses.some((r) => r.answers.__score !== undefined) && (
                      <th className="px-4 py-3 font-semibold">Score</th>
                    )}
                    {flatQuestions.map((q) => (
                      <th key={q.id} className="px-4 py-3 font-semibold">
                        {q.title || "Untitled"}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EAEAEF]">
                  {filteredResponses.length === 0 ? (
                    <tr>
                      <td
                        colSpan={flatQuestions.length + 5}
                        className="px-4 py-8 text-center text-[13px] text-[#5E5460]"
                      >
                        No submissions match your current filters.
                      </td>
                    </tr>
                  ) : (
                    filteredResponses.map((r, rIdx) => {
                      const ansCount = countAnswered(r);
                      const compPct =
                        r.completionPercent ??
                        (flatQuestions.length > 0
                          ? Math.round((ansCount / flatQuestions.length) * 100)
                          : 0);
                      return (
                        <tr
                          key={r.id}
                          onClick={() => openIndividualResponse(rIdx)}
                          className="cursor-pointer hover:bg-[#FAF9FB] transition-colors"
                        >
                          <td className="px-4 py-3 whitespace-nowrap text-[#5E5460]">
                            <div className="font-medium text-[#2A222B]">
                              {formatRelativeTime(r.submittedAt) || new Date(r.submittedAt).toLocaleDateString()}
                            </div>
                            <div className="text-[11px] text-[#8E8A94]">
                              {new Date(r.submittedAt).toLocaleString()}
                            </div>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            {r.isPartial ? (
                              <span className="rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-0.5 text-[11px] font-semibold text-[#B45309]">
                                Half-filled
                              </span>
                            ) : (
                              <span className="rounded-full border border-[#C6E3DF] bg-[#EFF8F7] px-2.5 py-0.5 text-[11px] font-semibold text-[#1F7A70]">
                                Completed
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <div className="flex items-center gap-2">
                              <div className="h-1.5 w-14 overflow-hidden rounded-full bg-[#EFEFEF]">
                                <div
                                  className={`h-full rounded-full ${r.isPartial ? "bg-amber-400" : "bg-[#1F7A70]"}`}
                                  style={{ width: `${compPct}%` }}
                                />
                              </div>
                              <span className="text-[11.5px] font-medium tabular-nums text-[#5E5460]">
                                {ansCount}/{flatQuestions.length} ({compPct}%)
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap text-[12px] tabular-nums text-[#5E5460]">
                            {r.durationSec ? formatDuration(r.durationSec) : "—"}
                          </td>
                          {responses.some((item) => item.answers.__score !== undefined) && (
                            <td className="px-4 py-3 font-semibold text-[#8F43EE]">
                              {r.answers.__score ?? "—"}
                            </td>
                          )}
                          {flatQuestions.map((q) => {
                            const raw = r.answers[q.id] || "";
                            const hasUpload = raw.includes("|/api/uploads/");
                            const [label, uploadPath] = hasUpload ? raw.split("|") : [raw, ""];
                            return (
                              <td key={q.id} className="px-4 py-3 max-w-[220px] truncate">
                                {hasUpload ? (
                                  <a
                                    href={`${API_BASE}${uploadPath}`}
                                    target="_blank"
                                    rel="noreferrer"
                                    onClick={(e) => e.stopPropagation()}
                                    className="text-[#8F43EE] underline hover:opacity-80"
                                  >
                                    {label}
                                  </a>
                                ) : (
                                  raw || <span className="opacity-45">—</span>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* TAB 4: SPECIAL DEDICATED INDIVIDUAL FULL RESPONSE TAB */}
        {activeSubTab === "individual" && (
          <section className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="text-[24px] font-bold tracking-[-0.025em] text-[#2A222B]">
                  Individual responses
                </h1>
                <p className="text-[13px] text-[#5E5460]">
                  Inspect every question and answer for an individual respondent, including half-filled drop-offs.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <div className="inline-flex h-[34px] items-center rounded-[9px] border border-[#EAEAEF] bg-white p-0.5 text-[12px]">
                  {(
                    [
                      { id: "all", label: "All" },
                      { id: "completed", label: "Completed" },
                      { id: "partial", label: "Half-filled" },
                    ] as const
                  ).map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => {
                        setStatusFilter(st.id);
                        setSelectedIdx(0);
                      }}
                      className={`h-full rounded-[7px] px-2.5 font-medium transition-colors ${
                        statusFilter === st.id
                          ? "bg-[#F3EEFF] font-semibold text-[#6D28D9]"
                          : "text-[#5E5460] hover:text-[#2A222B]"
                      }`}
                    >
                      {st.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {filteredResponses.length === 0 || !selectedResponse ? (
              <div className="rounded-2xl border border-[#EAEAEF] bg-white p-10 text-center text-[14px] text-[#5E5460]">
                No individual responses match the selected filter.
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* Left Respondent Selector List */}
                <aside className="lg:col-span-4 rounded-2xl border border-[#EAEAEF] bg-white overflow-hidden shadow-[0_2px_10px_rgba(25,25,25,0.02)]">
                  <div className="border-b border-[#EAEAEF] p-3">
                    <div className="relative">
                      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5E5460]" />
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => {
                          setSearchQuery(e.target.value);
                          setSelectedIdx(0);
                        }}
                        placeholder="Search respondent answers..."
                        className="h-[34px] w-full rounded-[8px] border border-[#EAEAEF] bg-[#FAF9FB] pl-8 pr-3 text-[12.5px] text-[#2A222B] focus:border-[#6D28D9] focus:outline-none"
                      />
                    </div>
                  </div>
                  <div className="max-h-[560px] overflow-y-auto divide-y divide-[#EAEAEF]">
                    {filteredResponses.map((r, idx) => {
                      const active = idx === safeSelectedIdx;
                      const ansCount = countAnswered(r);
                      const firstVal =
                        flatQuestions
                          .map((q) => r.answers[q.id])
                          .find((v) => String(v || "").trim().length > 0) || r.id;
                      return (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => setSelectedIdx(idx)}
                          className={`w-full px-4 py-3 text-left transition-colors ${
                            active ? "bg-[#F3EEFF]/60" : "hover:bg-[#FAF9FB]"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-[13px] font-semibold text-[#2A222B]">
                              #{idx + 1} · {firstVal}
                            </span>
                            {r.isPartial ? (
                              <span className="shrink-0 rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2 py-0.5 text-[10px] font-semibold text-[#B45309]">
                                Half-filled
                              </span>
                            ) : (
                              <span className="shrink-0 rounded-full border border-[#C6E3DF] bg-[#EFF8F7] px-2 py-0.5 text-[10px] font-semibold text-[#1F7A70]">
                                Completed
                              </span>
                            )}
                          </div>
                          <div className="mt-1 flex items-center justify-between text-[11.5px] text-[#5E5460]">
                            <span>{new Date(r.submittedAt).toLocaleString()}</span>
                            <span className="tabular-nums">
                              {ansCount}/{flatQuestions.length} answered
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </aside>

                {/* Right Full Q&A Inspector */}
                <div className="lg:col-span-8 rounded-2xl border border-[#EAEAEF] bg-white shadow-[0_2px_10px_rgba(25,25,25,0.02)] overflow-hidden">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EAEAEF] px-6 py-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-[11.5px] font-semibold uppercase tracking-wider text-[#6D28D9]">
                          Response {safeSelectedIdx + 1} of {filteredResponses.length}
                        </span>
                        {selectedResponse.isPartial ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-0.5 text-[11px] font-semibold text-[#B45309]">
                            <Clock className="h-3 w-3" /> Half-filled (abandoned)
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full border border-[#C6E3DF] bg-[#EFF8F7] px-2.5 py-0.5 text-[11px] font-semibold text-[#1F7A70]">
                            <CheckCircle2 className="h-3 w-3" /> Completed
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[12.5px] text-[#5E5460]">
                        {formatRelativeTime(selectedResponse.submittedAt)} ({new Date(selectedResponse.submittedAt).toLocaleString()}) ·{" "}
                        {countAnswered(selectedResponse)} of {flatQuestions.length} questions answered
                        {selectedResponse.answers.__score !== undefined &&
                          ` · Score: ${selectedResponse.answers.__score}`}
                      </p>
                      <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11.5px]">
                        <span className="rounded-md bg-[#FAF9FB] border border-[#EAEAEF] px-2 py-0.5 font-medium text-[#5E5460]">
                          Time: {selectedResponse.durationSec ? formatDuration(selectedResponse.durationSec) : "—"}
                        </span>
                        <span className="rounded-md bg-[#FAF9FB] border border-[#EAEAEF] px-2 py-0.5 font-medium text-[#5E5460]">
                          Completion: {selectedResponse.completionPercent ?? 0}%
                        </span>
                        {selectedResponse.stepsViewed ? (
                          <span className="rounded-md bg-[#FAF9FB] border border-[#EAEAEF] px-2 py-0.5 font-medium text-[#5E5460]">
                            Steps viewed: {selectedResponse.stepsViewed}
                          </span>
                        ) : null}
                        {selectedResponse.sessionId && (
                          <span className="rounded-md bg-[#FAF9FB] border border-[#EAEAEF] px-2 py-0.5 font-mono text-[10.5px] text-[#5E5460]">
                            {selectedResponse.sessionId}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={safeSelectedIdx <= 0}
                        onClick={() => setSelectedIdx((i) => Math.max(0, i - 1))}
                        aria-label="Previous response"
                        className="inline-flex items-center gap-1 rounded-lg border border-[#EAEAEF] px-2.5 py-1.5 text-[12px] font-medium disabled:opacity-35 hover:bg-[#FAF9FB]"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" /> Prev
                      </button>
                      <button
                        type="button"
                        disabled={safeSelectedIdx >= filteredResponses.length - 1}
                        onClick={() =>
                          setSelectedIdx((i) =>
                            Math.min(filteredResponses.length - 1, i + 1)
                          )
                        }
                        aria-label="Next response"
                        className="inline-flex items-center gap-1 rounded-lg border border-[#EAEAEF] px-2.5 py-1.5 text-[12px] font-medium disabled:opacity-35 hover:bg-[#FAF9FB]"
                      >
                        Next <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="p-6 space-y-3.5">
                    {flatQuestions.map((q, idx) => {
                      const raw = selectedResponse.answers[q.id] || "";
                      const hasUpload = raw.includes("|/api/uploads/");
                      const [label, uploadPath] = hasUpload ? raw.split("|") : [raw, ""];
                      return (
                        <div
                          key={q.id}
                          className="rounded-xl border border-[#EAEAEF] bg-[#FAF9FB] p-4"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-[12px] font-semibold text-[#5E5460]">
                              Q{idx + 1}. {q.title || "Untitled question"}
                              {q.required && <span className="ml-1 text-rose-500">*</span>}
                            </p>
                            <span className="rounded-md bg-white border border-[#EAEAEF] px-2 py-0.5 text-[10.5px] font-medium uppercase text-[#5E5460]">
                              {q.variant || q.type.replace("_", " ")}
                            </span>
                          </div>
                          <div className="mt-2 text-[14.5px] font-medium text-[#2A222B]">
                            {hasUpload ? (
                              <a
                                href={`${API_BASE}${uploadPath}`}
                                target="_blank"
                                rel="noreferrer"
                                className="text-[#8F43EE] underline"
                              >
                                {label}
                              </a>
                            ) : raw ? (
                              raw
                            ) : (
                              <span className="italic font-normal text-[#8E8A94]">
                                Not answered
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </section>
        )}
      </main>
    </div>
  );
}

export default function ResultsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#FAF9FB] text-[#2A222B]">
          Loading results...
        </div>
      }
    >
      <ResultsContent />
    </Suspense>
  );
}
