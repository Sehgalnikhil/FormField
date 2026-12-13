"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowRight, CheckCircle2, ExternalLink, Sparkles } from "lucide-react";
import { api, PageRecord } from "@/lib/api";

const THEME_STYLES: Record<
  PageRecord["themePreset"],
  { bg: string; text: string; cardBg: string; border: string; badge: string }
> = {
  plum: {
    bg: "linear-gradient(135deg, #261F28 0%, #3C2E43 58%, #1E1821 100%)",
    text: "#FFFFFF",
    cardBg: "rgba(255,255,255,0.08)",
    border: "rgba(255,255,255,0.16)",
    badge: "#C084FC",
  },
  olive: {
    bg: "linear-gradient(135deg, #8F9928 0%, #685B10 60%, #4A400A 100%)",
    text: "#FAF9FB",
    cardBg: "rgba(255,255,255,0.12)",
    border: "rgba(255,255,255,0.22)",
    badge: "#D9F959",
  },
  midnight: {
    bg: "linear-gradient(135deg, #0F172A 0%, #1E1B4B 55%, #090D16 100%)",
    text: "#F8FAFC",
    cardBg: "rgba(255,255,255,0.07)",
    border: "rgba(148,163,184,0.22)",
    badge: "#38BDF8",
  },
  paper: {
    bg: "linear-gradient(135deg, #FAF9FB 0%, #F1EFF4 100%)",
    text: "#29252B",
    cardBg: "rgba(255,255,255,0.92)",
    border: "rgba(41,37,43,0.12)",
    badge: "#3C323F",
  },
};

function PublicLandingPageContent() {
  const params = useParams<{ slug: string }>();
  const slug = params?.slug || "";
  const [page, setPage] = useState<PageRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    api
      .getPublicPage(slug)
      .then((data) => {
        if (!cancelled) setPage(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Page not found");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#261F28] text-white text-[14px]">
        Loading page...
      </div>
    );
  }

  if (error || !page) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#261F28] text-white px-6 text-center">
        <h1 className="text-[24px] font-semibold">Page not available</h1>
        <p className="mt-2 text-[14px] text-white/70">
          {error || "This FormField page is unpublished or does not exist."}
        </p>
        <Link
          href="/"
          className="mt-6 rounded-[8px] bg-white px-4 py-2 text-[13px] font-medium text-[#261F28]"
        >
          Back to FormField
        </Link>
      </div>
    );
  }

  const palette = THEME_STYLES[page.themePreset] || THEME_STYLES.plum;
  const formSlug = page.embeddedForm?.slug || page.embeddedFormSlug;

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ background: palette.bg, color: palette.text }}
    >
      {/* Top Bar */}
      <header className="mx-auto flex w-full max-w-[1160px] items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2 text-[15px] font-semibold tracking-tight">
          <Sparkles className="h-4 w-4" style={{ color: palette.badge }} />
          <span>{page.title}</span>
        </div>
        {formSlug && (
          <Link
            href={`/f/${formSlug}`}
            className="inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-[12.5px] font-medium transition-opacity hover:opacity-90"
            style={{
              backgroundColor: palette.cardBg,
              border: `1px solid ${palette.border}`,
            }}
          >
            <span>Open standalone form</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        )}
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-[1160px] flex-1 px-6 py-8 sm:py-12">
        <div
          className={
            page.heroLayout === "split"
              ? "grid grid-cols-1 lg:grid-cols-12 gap-10 items-start"
              : "max-w-[780px] mx-auto space-y-10 text-center"
          }
        >
          {/* Copy Column */}
          <div className={page.heroLayout === "split" ? "lg:col-span-5 space-y-6 pt-2" : "space-y-5"}>
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11.5px] font-medium"
              style={{
                backgroundColor: palette.cardBg,
                border: `1px solid ${palette.border}`,
              }}
            >
              FormField Page
            </span>

            <h1 className="font-display-serif text-[36px] sm:text-[48px] leading-[1.08] tracking-tight">
              {page.headline}
            </h1>

            <p className="text-[16px] leading-relaxed opacity-80">
              {page.subheadline}
            </p>

            {page.highlights.length > 0 && (
              <ul
                className={`space-y-2.5 pt-1 text-[14px] ${
                  page.heroLayout === "split" ? "text-left" : "inline-block text-left"
                }`}
              >
                {page.highlights.map((item, idx) => (
                  <li key={idx} className="flex items-center gap-2.5">
                    <CheckCircle2
                      className="h-4 w-4 shrink-0"
                      style={{ color: palette.badge }}
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            )}

            <div className="pt-2">
              <a
                href="#embedded-form"
                className="inline-flex items-center gap-2 rounded-[10px] px-6 py-3 text-[14.5px] font-semibold shadow-lg transition-transform hover:-translate-y-0.5"
                style={{
                  backgroundColor: page.accentColor || "#FFFFFF",
                  color: page.themePreset === "paper" ? "#FFFFFF" : "#261F28",
                }}
              >
                <span>{page.ctaLabel}</span>
                <ArrowRight className="h-4 w-4" />
              </a>
            </div>
          </div>

          {/* Embedded Live Form Column */}
          <div
            id="embedded-form"
            className={page.heroLayout === "split" ? "lg:col-span-7" : ""}
          >
            <div
              className="overflow-hidden rounded-[20px] shadow-2xl"
              style={{
                backgroundColor: palette.cardBg,
                border: `1px solid ${palette.border}`,
              }}
            >
              {formSlug ? (
                <iframe
                  title={page.embeddedFormTitle}
                  src={`/f/${formSlug}`}
                  className="h-[540px] w-full border-0 bg-white"
                />
              ) : (
                <div className="flex h-[360px] items-center justify-center p-8 text-[14px] opacity-75">
                  No form linked to this landing page yet.
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      <footer className="mx-auto w-full max-w-[1160px] px-6 py-5 text-[12px] opacity-60 flex items-center justify-between">
        <span>Powered by FormField</span>
        <span>{page.views} views</span>
      </footer>
    </div>
  );
}

export default function PublicLandingPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#261F28] text-white text-[14px]">
          Loading page...
        </div>
      }
    >
      <PublicLandingPageContent />
    </Suspense>
  );
}
