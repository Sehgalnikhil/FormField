"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Download, ExternalLink, Loader2, Pencil } from "lucide-react";
import { api, FormRecord, FormResponseRecord } from "@/lib/api";

function ResultsContent() {
  const params = useParams<{ id: string }>();
  const formId = params.id;

  const [form, setForm] = useState<FormRecord | null>(null);
  const [responses, setResponses] = useState<FormResponseRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    api
      .getFormResponses(formId)
      .then((data) => {
        setForm(data.form);
        setResponses(data.responses);
        setLoading(false);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Failed to load results");
        setLoading(false);
      });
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

  const handleExportCsv = () => {
    if (!form) return;
    const headers = [
      "responseId",
      "submittedAt",
      ...form.questions.map((q) => q.title || q.id),
    ];
    const escape = (v: string) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = responses.map((r) => [
      escape(r.id),
      escape(r.submittedAt),
      ...form.questions.map((q) => escape(r.answers[q.id] || "")),
    ]);
    const csv = [headers.map(escape).join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${form.slug || form.id}-responses.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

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
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 px-3 py-1.5 text-[12px] hover:bg-white/10"
            >
              <Download className="h-3.5 w-3.5" /> Export CSV
            </button>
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
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <div className="rounded-2xl border border-black/10 bg-white p-6">
            <p className="text-[12px] font-semibold uppercase tracking-wider text-[#5E5460]">
              Total Responses
            </p>
            <p className="mt-2 font-display-serif text-[44px] text-[#2A222B]">
              {responses.length}
            </p>
          </div>
          <div className="rounded-2xl border border-black/10 bg-white p-6">
            <p className="text-[12px] font-semibold uppercase tracking-wider text-[#5E5460]">
              Questions
            </p>
            <p className="mt-2 font-display-serif text-[44px] text-[#2A222B]">
              {form.questions.length}
            </p>
          </div>
          <div className="rounded-2xl border border-black/10 bg-white p-6">
            <p className="text-[12px] font-semibold uppercase tracking-wider text-[#5E5460]">
              Status
            </p>
            <p className="mt-2 font-display-serif text-[32px] capitalize text-[#8F43EE]">
              {form.status}
            </p>
          </div>
        </div>

        {/* Question Breakdown */}
        <section className="space-y-4">
          <h2 className="font-display-serif text-[28px]">Question Summary</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {form.questions.map((q, idx) => {
              const counts: Record<string, number> = {};
              for (const r of responses) {
                const ans = r.answers[q.id];
                if (ans) counts[ans] = (counts[ans] || 0) + 1;
              }
              const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);

              return (
                <div
                  key={q.id}
                  className="rounded-2xl border border-black/10 bg-white p-6"
                >
                  <p className="text-[11px] font-semibold uppercase text-[#8F43EE]">
                    Question {idx + 1}
                  </p>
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
                              <div
                                className="h-full rounded-full bg-[#8F43EE]"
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
                  {form.questions.map((q) => (
                    <th key={q.id} className="px-4 py-3 font-semibold">
                      {q.title}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-black/[0.06]">
                {responses.map((r) => (
                  <tr key={r.id}>
                    <td className="px-4 py-3 whitespace-nowrap text-[#5E5460]">
                      {new Date(r.submittedAt).toLocaleString()}
                    </td>
                    {form.questions.map((q) => (
                      <td key={q.id} className="px-4 py-3">
                        {r.answers[q.id] || "—"}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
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
