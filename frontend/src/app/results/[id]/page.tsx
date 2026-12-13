"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  Download,
  ExternalLink,
  Loader2,
  Pencil,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { api, FormAnalytics, FormRecord, FormResponseRecord } from "@/lib/api";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "http://127.0.0.1:8008";

function ResultsContent() {
  const params = useParams<{ id: string }>();
  const formId = params.id;
  const reducedMotion = useReducedMotion();

  const [form, setForm] = useState<FormRecord | null>(null);
  const [responses, setResponses] = useState<FormResponseRecord[]>([]);
  const [analytics, setAnalytics] = useState<FormAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    const fetchLatest = () => {
      if (typeof document !== "undefined" && document.visibilityState !== "visible") {
        return;
      }
      api
        .getFormResponses(formId)
        .then((data) => {
          if (!active) return;
          setForm(data.form);
          setResponses(data.responses);
          setAnalytics(data.analytics ?? null);
          setLoading(false);
        })
        .catch((err) => {
          if (!active) return;
          setError(err instanceof Error ? err.message : "Failed to load results");
          setLoading(false);
        });
    };

    fetchLatest();
    const interval = window.setInterval(fetchLatest, 4000);
    window.addEventListener("focus", fetchLatest);
    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener("focus", fetchLatest);
    };
  }, [formId]);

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

  const selectedResponse =
    selectedIdx !== null && responses[selectedIdx] ? responses[selectedIdx] : null;

  const formatDuration = (sec: number) => {
    if (!sec || sec <= 0) return "—";
    if (sec < 60) return `${sec}s`;
    const mins = Math.floor(sec / 60);
    const rem = Math.round(sec % 60);
    return `${mins}m ${rem}s`;
  };

  // Extra insights: average rating across rating questions & total answered rate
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

  return (
    <div className="min-h-screen bg-[#FAF9FB] text-[#2A222B]">
      <header className="bg-[#2A222B] text-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5 sm:px-8">
          <div className="flex items-center gap-3">
            <Link
              href="/workspace"
              className="rounded-lg p-1.5 text-white/80 hover:bg-white/10"
              aria-label="Back to workspace"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <span className="font-semibold">{form.title} — Results</span>
          </div>
          <div className="flex items-center gap-3">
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

      <main className="mx-auto max-w-6xl px-5 sm:px-8 py-10 space-y-8">
        {/* Summary Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="rounded-2xl border border-[#EAEAEF] bg-white p-6 shadow-[0_2px_10px_rgba(25,25,25,0.03)]">
            <p className="text-[11.5px] font-semibold uppercase tracking-wider text-[#5E5460]">
              Total Responses
            </p>
            <p className="mt-2 text-[36px] font-bold tracking-[-0.03em] tabular-nums text-[#2A222B]">
              {responses.length}
            </p>
            <p className="mt-1 text-[12px] text-[#5E5460]">
              {analytics ? `${analytics.completedCount} completed · ${analytics.partialCount} partial` : "All submissions"}
            </p>
          </div>
          <div className="rounded-2xl border border-[#EAEAEF] bg-white p-6 shadow-[0_2px_10px_rgba(25,25,25,0.03)]">
            <p className="text-[11.5px] font-semibold uppercase tracking-wider text-[#5E5460]">
              Completion Rate
            </p>
            <p className="mt-2 text-[36px] font-bold tracking-[-0.03em] tabular-nums text-[#1F7A70]">
              {analytics ? `${analytics.completionRate}%` : responses.length > 0 ? "100%" : "0%"}
            </p>
            {analytics && (
              <p className="mt-1 text-[12px] text-[#5E5460]">
                {analytics.totalViews} views · {dropOffRate}% drop-off
              </p>
            )}
          </div>
          <div className="rounded-2xl border border-[#EAEAEF] bg-white p-6 shadow-[0_2px_10px_rgba(25,25,25,0.03)]">
            <p className="text-[11.5px] font-semibold uppercase tracking-wider text-[#5E5460]">
              Avg. Time to Complete
            </p>
            <p className="mt-2 text-[36px] font-bold tracking-[-0.03em] tabular-nums text-[#2A222B]">
              {analytics ? formatDuration(analytics.avgDurationSec) : "—"}
            </p>
            <p className="mt-1 text-[12px] text-[#5E5460]">
              {analytics && analytics.avgDurationSec > 0
                ? `${analytics.avgDurationSec}s mean session`
                : "Tracked on live submits"}
            </p>
          </div>
          <div className="rounded-2xl border border-[#EAEAEF] bg-white p-6 shadow-[0_2px_10px_rgba(25,25,25,0.03)]">
            <p className="text-[11.5px] font-semibold uppercase tracking-wider text-[#5E5460]">
              {avgRating ? "Avg. Rating Score" : "Status"}
            </p>
            <p className="mt-2 text-[34px] font-bold tracking-[-0.03em] capitalize text-[#6D28D9]">
              {avgRating ? `${avgRating} / 5 ★` : form.status}
            </p>
            <p className="mt-1 text-[12px] text-[#5E5460]">
              {avgRating ? `${allRatingNums.length} rating responses · ${form.status}` : `${flatQuestions.length} questions`}
            </p>
          </div>
        </div>

        {/* Question Breakdown */}
        <section className="space-y-4">
          <h2 className="text-[22px] font-bold tracking-[-0.02em]">Question Summary &amp; Insights</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {flatQuestions.map((q, idx) => {
              const counts: Record<string, number> = {};
              let answeredCount = 0;
              for (const r of responses) {
                const ans = r.answers[q.id];
                if (ans) {
                  counts[ans] = (counts[ans] || 0) + 1;
                  answeredCount += 1;
                }
              }
              const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
              const qNums =
                q.type === "rating" || q.type === "number"
                  ? responses
                      .map((r) => Number(r.answers[q.id]))
                      .filter((n) => !Number.isNaN(n))
                  : [];
              const qAvg =
                qNums.length > 0
                  ? (qNums.reduce((a, b) => a + b, 0) / qNums.length).toFixed(1)
                  : null;
              const responseRate = responses.length
                ? Math.round((answeredCount / responses.length) * 100)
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
                          Avg {qAvg}{q.type === "rating" ? " ★" : ""}
                        </span>
                      )}
                      <span className="rounded-full bg-[#FAF9FB] border border-[#EAEAEF] px-2.5 py-0.5 text-[11px] font-medium text-[#5E5460]">
                        {answeredCount}/{responses.length} ({responseRate}%)
                        {analytics?.viewsByQuestion?.[q.id] !== undefined
                          ? ` · ${analytics.viewsByQuestion[q.id]} views`
                          : ""}
                      </span>
                    </div>
                  </div>
                  <h3 className="mt-1 text-[17px] font-semibold">{q.title}</h3>
                  {entries.length === 0 ? (
                    <p className="mt-3 text-[13px] text-[#5E5460]">
                      No answers yet.
                    </p>
                  ) : (
                    <div className="mt-4 space-y-2.5">
                      {entries.map(([val, cnt]) => {
                        const pct = responses.length
                          ? Math.round((cnt / responses.length) * 100)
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

        {/* Raw Submissions Table */}
        <section>
          <h2 className="font-display-serif text-[28px] mb-4">
            Individual Submissions
          </h2>
          <div className="overflow-x-auto rounded-2xl border border-black/10 bg-white">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-black/10 bg-[#FAF9FB] text-[#5E5460]">
                <tr>
                  <th className="px-4 py-3 font-semibold">Submitted</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  {responses.some((r) => r.answers.__score !== undefined) && (
                    <th className="px-4 py-3 font-semibold">Score</th>
                  )}
                  {flatQuestions.map((q) => (
                    <th key={q.id} className="px-4 py-3 font-semibold">
                      {q.title}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.06]">
                {responses.map((r, rIdx) => (
                  <tr
                    key={r.id}
                    onClick={() => setSelectedIdx(rIdx)}
                    className="cursor-pointer hover:bg-[#FAF9FB] transition-colors"
                  >
                    <td className="px-4 py-3 whitespace-nowrap text-[#5E5460]">
                      {new Date(r.submittedAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {r.isPartial ? (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-800">
                          Partial
                        </span>
                      ) : (
                        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-medium text-emerald-800">
                          Completed
                        </span>
                      )}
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
                        <td key={q.id} className="px-4 py-3">
                          {hasUpload ? (
                            <a
                              href={`${API_BASE}${uploadPath}`}
                              target="_blank"
                              rel="noreferrer"
                              className="text-[#8F43EE] underline hover:opacity-80"
                            >
                              {label}
                            </a>
                          ) : (
                            raw || "—"
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>

      {/* Individual Response Full Detail Modal */}
      {selectedResponse && selectedIdx !== null && (
        <motion.div
          initial={reducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A222B]/60 p-4 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label="Individual response details"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedIdx(null);
          }}
        >
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="flex w-full max-w-xl max-h-[86vh] flex-col overflow-hidden rounded-2xl border border-black/10 bg-white text-[#2A222B] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-black/10 px-6 py-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8F43EE]">
                  Response {selectedIdx + 1} of {responses.length}
                </p>
                <p className="mt-0.5 text-[13px] text-[#5E5460]">
                  {new Date(selectedResponse.submittedAt).toLocaleString()}
                  {selectedResponse.answers.__score !== undefined &&
                    ` · Score: ${selectedResponse.answers.__score}`}
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={selectedIdx <= 0}
                  onClick={() => setSelectedIdx((i) => (i !== null && i > 0 ? i - 1 : i))}
                  aria-label="Previous response"
                  className="rounded-lg border border-black/10 p-1.5 disabled:opacity-35 hover:bg-[#FAF9FB]"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={selectedIdx >= responses.length - 1}
                  onClick={() =>
                    setSelectedIdx((i) =>
                      i !== null && i < responses.length - 1 ? i + 1 : i
                    )
                  }
                  aria-label="Next response"
                  className="rounded-lg border border-black/10 p-1.5 disabled:opacity-35 hover:bg-[#FAF9FB]"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedIdx(null)}
                  aria-label="Close response details"
                  className="rounded-lg p-1.5 text-[#5E5460] hover:bg-[#FAF9FB]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {flatQuestions.map((q, idx) => {
                const raw = selectedResponse.answers[q.id] || "";
                const hasUpload = raw.includes("|/api/uploads/");
                const [label, uploadPath] = hasUpload ? raw.split("|") : [raw, ""];
                return (
                  <div
                    key={q.id}
                    className="rounded-xl border border-black/8 bg-[#FAF9FB] p-4"
                  >
                    <p className="text-[11.5px] font-medium text-[#5E5460]">
                      {idx + 1}. {q.title || "Untitled question"}
                    </p>
                    <div className="mt-1.5 text-[14.5px] font-medium text-[#2A222B]">
                      {hasUpload ? (
                        <a
                          href={`${API_BASE}${uploadPath}`}
                          target="_blank"
                          rel="noreferrer"
                          className="text-[#8F43EE] underline"
                        >
                          {label}
                        </a>
                      ) : (
                        raw || <span className="opacity-45">No answer</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        </motion.div>
      )}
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
