"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowLeft,
  BarChart3,
  Check,
  Code2,
  Copy,
  ExternalLink,
  Globe,
  Link2,
  Mail,
  Send,
  Share2,
  Webhook,
} from "lucide-react";

type EmbedMode = "inline" | "fullpage" | "compact";

interface ShareConnectViewProps {
  formId: string;
  formTitle: string;
  slug: string;
  status: "draft" | "published";
  publicUrl: string;
  webhookUrl: string;
  onUpdateWebhookUrl: (url: string) => void;
  onPublishForm: () => void;
  onBackToContent: () => void;
}

export function ShareConnectView({
  formId,
  formTitle,
  slug,
  status,
  publicUrl,
  webhookUrl,
  onUpdateWebhookUrl,
  onPublishForm,
  onBackToContent,
}: ShareConnectViewProps) {
  const reducedMotion = useReducedMotion();
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [embedMode, setEmbedMode] = useState<EmbedMode>("inline");
  const [showPayload, setShowPayload] = useState(false);

  const copyValue = (key: string, value: string) => {
    navigator.clipboard?.writeText(value);
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 2000);
  };

  const embedSnippet =
    embedMode === "inline"
      ? `<iframe src="${publicUrl}" width="100%" height="560" style="border:0;border-radius:12px;" title="${formTitle}"></iframe>`
      : embedMode === "fullpage"
        ? `<iframe src="${publicUrl}" style="position:fixed;inset:0;width:100%;height:100%;border:0;" title="${formTitle}"></iframe>`
        : `<iframe src="${publicUrl}" width="100%" height="420" style="max-width:520px;border:1px solid #e5e5e5;border-radius:14px;" title="${formTitle}"></iframe>`;

  const encodedUrl = encodeURIComponent(publicUrl);
  const encodedTitle = encodeURIComponent(
    formTitle ? `Fill out "${formTitle}"` : "Fill out my FormField form"
  );

  const cardMotion = (delay: number) =>
    reducedMotion
      ? {}
      : {
          initial: { opacity: 0, y: 12 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.28, delay, ease: [0.22, 1, 0.36, 1] as const },
        };

  return (
    <main className="flex-1 overflow-y-auto bg-[#F6F6F8] p-5 sm:p-9">
      <div className="mx-auto max-w-4xl space-y-5">
        {/* Top Hero Header Card */}
        <motion.div
          {...cardMotion(0)}
          className="flex flex-wrap items-center justify-between gap-4 rounded-[16px] border border-[#EAEAEF] bg-white px-6 py-5 shadow-[0_2px_10px_rgba(25,25,25,0.03)]"
        >
          <div className="space-y-1">
            <div className="flex items-center gap-2.5">
              <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-[#191919]">
                Share &amp; Connect
              </h2>
              {status === "published" ? (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C6E3DF] bg-[#EFF8F7] px-2.5 py-0.5 text-[11px] font-semibold text-[#1F7A70]">
                  <span className="relative flex h-1.5 w-1.5">
                    {!reducedMotion && (
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#1F7A70] opacity-75" />
                    )}
                    <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#1F7A70]" />
                  </span>
                  <span>Live &amp; Public</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-0.5 text-[11px] font-semibold text-[#B45309]">
                  Draft — Not yet published
                </span>
              )}
            </div>
            <p className="text-[13px] text-[#6B6670]">
              Distribute <span className="font-medium text-[#191919]">{formTitle}</span> via direct link, website embed, or real-time webhooks.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {status !== "published" && (
              <button
                type="button"
                onClick={onPublishForm}
                className="inline-flex items-center gap-1.5 rounded-[9px] bg-[#DB2777] px-3.5 py-2 text-[12.5px] font-semibold text-white transition-colors hover:bg-[#BE185D]"
              >
                <Globe className="h-3.5 w-3.5" />
                <span>Publish now</span>
              </button>
            )}
            <button
              type="button"
              onClick={onBackToContent}
              className="inline-flex items-center gap-1.5 rounded-[9px] border border-[#E5E5E5] bg-white px-3.5 py-2 text-[12.5px] font-medium text-[#191919] transition-colors hover:bg-[#F5F5F7]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Content</span>
            </button>
          </div>
        </motion.div>

        {/* Two-Column Bento Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left Column: Direct Link + Channels + Webhook */}
          <div className="lg:col-span-7 space-y-5">
            {/* Public Respondent URL Card */}
            <motion.section
              {...cardMotion(0.05)}
              className="rounded-[16px] border border-[#EAEAEF] bg-white p-6 shadow-[0_2px_10px_rgba(25,25,25,0.03)] space-y-4"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#FCE7F3] text-[#BE185D]">
                    <Link2 className="h-4 w-4" />
                  </span>
                  <div>
                    <h3 className="text-[14.5px] font-semibold text-[#191919]">
                      Public Respondent URL
                    </h3>
                    <p className="text-[12px] text-[#6B6670]">
                      Shareable link with no login required
                    </p>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 rounded-[11px] border border-[#E6E4EC] bg-[#FAFAFC] p-1.5 pl-3.5 focus-within:border-[#3C323F] focus-within:bg-white transition-colors">
                <input
                  type="text"
                  readOnly
                  value={publicUrl}
                  onClick={(e) => e.currentTarget.select()}
                  aria-label="Public Respondent URL"
                  className="min-w-0 flex-1 bg-transparent text-[13px] font-medium text-[#191919] focus:outline-none"
                />
                <motion.button
                  type="button"
                  whileTap={reducedMotion ? undefined : { scale: 0.97 }}
                  onClick={() => copyValue("publicUrl", publicUrl)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-[8px] px-3.5 py-2 text-[12px] font-semibold text-white transition-colors ${
                    copiedKey === "publicUrl"
                      ? "bg-[#1F7A70]"
                      : "bg-[#191919] hover:bg-[#3C323F]"
                  }`}
                >
                  {copiedKey === "publicUrl" ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy</span>
                    </>
                  )}
                </motion.button>
              </div>

              {/* Quick Channels & Navigation */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={`mailto:?subject=${encodedTitle}&body=${encodeURIComponent(
                      `Please complete this form:\n${publicUrl}`
                    )}`}
                    className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#EAEAEF] bg-[#FAFAFC] px-2.5 py-1.5 text-[12px] font-medium text-[#191919] transition-colors hover:border-[#D5D1DD] hover:bg-white"
                  >
                    <Mail className="h-3.5 w-3.5 text-[#BE185D]" />
                    <span>Email</span>
                  </a>
                  <a
                    href={`https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#EAEAEF] bg-[#FAFAFC] px-2.5 py-1.5 text-[12px] font-medium text-[#191919] transition-colors hover:border-[#D5D1DD] hover:bg-white"
                  >
                    <Send className="h-3.5 w-3.5 text-[#1D4ED8]" />
                    <span>Post on X</span>
                  </a>
                  <a
                    href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#EAEAEF] bg-[#FAFAFC] px-2.5 py-1.5 text-[12px] font-medium text-[#191919] transition-colors hover:border-[#D5D1DD] hover:bg-white"
                  >
                    <Share2 className="h-3.5 w-3.5 text-[#0369A1]" />
                    <span>LinkedIn</span>
                  </a>
                </div>

                <div className="flex items-center gap-2">
                  <Link
                    href={`/f/${slug}`}
                    target="_blank"
                    className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#EAEAEF] px-3 py-1.5 text-[12px] font-semibold text-[#191919] transition-colors hover:bg-[#F5F5F7]"
                  >
                    <span>Open Live Form</span>
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                  <Link
                    href={`/results/${formId}`}
                    className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#EAEAEF] px-3 py-1.5 text-[12px] font-semibold text-[#191919] transition-colors hover:bg-[#F5F5F7]"
                  >
                    <BarChart3 className="h-3.5 w-3.5 text-[#7C3AED]" />
                    <span>Results</span>
                  </Link>
                </div>
              </div>
            </motion.section>

            {/* Webhook Integration Card */}
            <motion.section
              {...cardMotion(0.1)}
              className="rounded-[16px] border border-[#EAEAEF] bg-white p-6 shadow-[0_2px_10px_rgba(25,25,25,0.03)] space-y-3.5"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#F3EAFB] text-[#7C3AED]">
                    <Webhook className="h-4 w-4" />
                  </span>
                  <div>
                    <h3 className="text-[14.5px] font-semibold text-[#191919]">
                      Webhook Endpoint
                    </h3>
                    <p className="text-[12px] text-[#6B6670]">
                      Live HTTP POST dispatched on every submission
                    </p>
                  </div>
                </div>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    webhookUrl.trim()
                      ? "bg-[#EFF8F7] text-[#1F7A70] border border-[#C6E3DF]"
                      : "bg-[#F3F2F5] text-[#6B6670]"
                  }`}
                >
                  {webhookUrl.trim() ? "Configured" : "Not set"}
                </span>
              </div>

              <input
                type="url"
                value={webhookUrl}
                onChange={(e) => onUpdateWebhookUrl(e.target.value)}
                placeholder="https://your-endpoint.example.com/webhook"
                aria-label="Webhook URL"
                className="w-full rounded-[10px] border border-[#E5E5E5] bg-[#FAFAFC] px-3.5 py-2.5 text-[13px] text-[#191919] placeholder:text-[#9CA3AF] focus:border-[#3C323F] focus:bg-white focus:outline-none transition-colors"
              />

              <div>
                <button
                  type="button"
                  onClick={() => setShowPayload((v) => !v)}
                  className="text-[12px] font-medium text-[#6B6670] hover:text-[#191919] transition-colors"
                >
                  {showPayload ? "Hide sample JSON payload ↑" : "Inspect sample JSON payload ↓"}
                </button>
                <AnimatePresence>
                  {showPayload && (
                    <motion.pre
                      initial={reducedMotion ? false : { opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={reducedMotion ? undefined : { opacity: 0, height: 0 }}
                      className="mt-2 overflow-x-auto rounded-[10px] border border-[#EAEAEF] bg-[#FAFAFC] p-3 text-[11.5px] font-mono text-[#29252B]"
                    >
                      {`{\n  "event": "form_response",\n  "formId": "${formId}",\n  "responseId": "resp_...",\n  "answers": { ... }\n}`}
                    </motion.pre>
                  )}
                </AnimatePresence>
              </div>
            </motion.section>
          </div>

          {/* Right Column: Interactive Embed Studio */}
          <motion.section
            {...cardMotion(0.14)}
            className="lg:col-span-5 flex flex-col justify-between rounded-[16px] border border-[#EAEAEF] bg-white p-6 shadow-[0_2px_10px_rgba(25,25,25,0.03)] space-y-4"
          >
            <div className="space-y-4">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-[#E6F0FA] text-[#1D4ED8]">
                  <Code2 className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-[14.5px] font-semibold text-[#191919]">
                    Embed on your site
                  </h3>
                  <p className="text-[12px] text-[#6B6670]">
                    Drop-in iframe snippet for any webpage
                  </p>
                </div>
              </div>

              {/* Segmented Embed Mode Switcher */}
              <div className="relative grid grid-cols-3 rounded-[10px] border border-[#E6E4EC] bg-[#F2F1F6] p-1">
                {(
                  [
                    { id: "inline", label: "Inline" },
                    { id: "fullpage", label: "Full Page" },
                    { id: "compact", label: "Compact" },
                  ] as const
                ).map((mode) => {
                  const active = embedMode === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setEmbedMode(mode.id)}
                      className={`relative z-10 rounded-[7px] py-1.5 text-[12px] font-medium transition-colors ${
                        active
                          ? "text-[#191919]"
                          : "text-[#6B6670] hover:text-[#191919]"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="connect-embed-tab"
                          transition={{ type: "spring", stiffness: 420, damping: 32 }}
                          className="absolute inset-0 -z-10 rounded-[7px] bg-white shadow-[0_1px_3px_rgba(25,25,25,0.08)]"
                        />
                      )}
                      {mode.label}
                    </button>
                  );
                })}
              </div>

              {/* Mini Visual Layout Preview */}
              <div className="rounded-[12px] border border-[#EAEAEF] bg-[#FAFAFC] p-3">
                <div className="mb-2 flex items-center justify-between text-[11px] text-[#6B6670]">
                  <span>Preview layout</span>
                  <span className="font-mono">
                    {embedMode === "inline"
                      ? "100% × 560px"
                      : embedMode === "fullpage"
                        ? "100vw × 100vh"
                        : "520px × 420px"}
                  </span>
                </div>
                <div className="flex h-20 items-center justify-center rounded-[8px] border border-dashed border-[#D5D1DD] bg-white p-2">
                  <motion.div
                    layout
                    transition={{ type: "spring", stiffness: 320, damping: 26 }}
                    className={`rounded-[6px] bg-gradient-to-br from-[#F3EAFB] to-[#FCE7F3] border border-[#E6DAF5] ${
                      embedMode === "fullpage"
                        ? "h-full w-full"
                        : embedMode === "inline"
                          ? "h-12 w-4/5"
                          : "h-10 w-1/2"
                    }`}
                  />
                </div>
              </div>

              {/* Code Block */}
              <pre className="overflow-x-auto rounded-[12px] border border-[#2C2830] bg-[#1D1A20] p-3.5 text-[11.5px] leading-relaxed font-mono text-[#F4F3F6]">
                {embedSnippet}
              </pre>
            </div>

            <motion.button
              type="button"
              whileTap={reducedMotion ? undefined : { scale: 0.98 }}
              onClick={() => copyValue("embedSnippet", embedSnippet)}
              className={`inline-flex w-full items-center justify-center gap-1.5 rounded-[10px] py-2.5 text-[12.5px] font-semibold text-white transition-colors ${
                copiedKey === "embedSnippet"
                  ? "bg-[#1F7A70]"
                  : "bg-[#191919] hover:bg-[#3C323F]"
              }`}
            >
              {copiedKey === "embedSnippet" ? (
                <>
                  <Check className="h-4 w-4" />
                  <span>Embed snippet copied!</span>
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" />
                  <span>Copy embed snippet</span>
                </>
              )}
            </motion.button>
          </motion.section>
        </div>
      </div>
    </main>
  );
}
