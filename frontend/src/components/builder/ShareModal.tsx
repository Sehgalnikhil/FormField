"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  Check,
  Code2,
  Copy,
  ExternalLink,
  Globe,
  Link2,
  Mail,
  Send,
  Share2,
  X,
} from "lucide-react";

type ShareModalTab = "link" | "embed" | "social";
type EmbedVariant = "inline" | "fullpage";

interface ShareModalProps {
  open: boolean;
  formTitle: string;
  slug: string;
  publicUrl: string;
  onClose: () => void;
  onOpenConnectTab?: () => void;
}

export function ShareModal({
  open,
  formTitle,
  slug,
  publicUrl,
  onClose,
  onOpenConnectTab,
}: ShareModalProps) {
  const reducedMotion = useReducedMotion();
  const [activeTab, setActiveTab] = useState<ShareModalTab>("link");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [embedVariant, setEmbedVariant] = useState<EmbedVariant>("inline");

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const copyValue = (key: string, value: string) => {
    navigator.clipboard?.writeText(value);
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 2000);
  };

  const embedSnippet =
    embedVariant === "inline"
      ? `<iframe src="${publicUrl}" width="100%" height="560" style="border:0;border-radius:12px;" title="${formTitle}"></iframe>`
      : `<iframe src="${publicUrl}" style="position:fixed;inset:0;width:100%;height:100%;border:0;" title="${formTitle}"></iframe>`;

  const encodedUrl = encodeURIComponent(publicUrl);
  const encodedTitle = encodeURIComponent(
    formTitle ? `Fill out "${formTitle}"` : "Fill out my FormField form"
  );

  const tabs: { id: ShareModalTab; label: string; icon: React.ReactNode }[] = [
    { id: "link", label: "Share link", icon: <Link2 className="h-3.5 w-3.5" /> },
    { id: "embed", label: "Embed", icon: <Code2 className="h-3.5 w-3.5" /> },
    { id: "social", label: "Channels", icon: <Share2 className="h-3.5 w-3.5" /> },
  ];

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={reducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={reducedMotion ? undefined : { opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#191919]/45 p-4 backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label="Share published form"
          onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
          }}
        >
          <motion.div
            initial={
              reducedMotion
                ? false
                : { opacity: 0, scale: 0.94, y: 18 }
            }
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={
              reducedMotion
                ? undefined
                : { opacity: 0, scale: 0.96, y: 10 }
            }
            transition={{
              type: "spring",
              stiffness: 360,
              damping: 28,
            }}
            className="relative w-full max-w-[560px] overflow-hidden rounded-[24px] border border-white/80 bg-white shadow-[0_32px_90px_rgba(25,25,25,0.24)]"
          >
            {/* Soft Lavender-Pink Wavy Header Banner */}
            <div
              className="share-modal-banner relative overflow-hidden px-6 pt-6 pb-5"
              style={{
                background:
                  "linear-gradient(125deg, #FFFFFF 0%, #F7F2FF 42%, #EFE2FF 74%, #E9D5FF 100%)",
              }}
            >
              {!reducedMotion && (
                <>
                  <motion.div
                    aria-hidden="true"
                    initial={{ x: "110%" }}
                    animate={{ x: "-110%" }}
                    transition={{
                      repeat: Infinity,
                      duration: 3.4,
                      ease: "linear",
                    }}
                    className="pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-l from-transparent via-white/45 to-transparent skew-x-[-20deg]"
                  />
                  <motion.div
                    aria-hidden="true"
                    animate={{ scale: [1, 1.12, 1], opacity: [0.35, 0.55, 0.35] }}
                    transition={{ repeat: Infinity, duration: 4.5, ease: "easeInOut" }}
                    className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-[#D8B4FE]/45 blur-2xl"
                  />
                </>
              )}

              <div className="relative z-10 flex items-start justify-between gap-4">
                <div className="flex items-center gap-4">
                  <motion.span
                    initial={reducedMotion ? false : { scale: 0.6, rotate: -14 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: "spring", stiffness: 320, damping: 20 }}
                    className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-[14px] border border-white bg-gradient-to-br from-[#F5EEFF] to-[#EBD9FF] shadow-[0_6px_18px_rgba(124,58,237,0.14)]"
                  >
                    <Link2 className="h-5 w-5 text-[#7C3AED]" />
                  </motion.span>
                  <div>
                    <div className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E7EB] bg-white/95 px-2.5 py-0.5 text-[11px] font-semibold text-[#191919] shadow-2xs">
                      <span className="relative flex h-2 w-2">
                        {!reducedMotion && (
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#22C55E] opacity-75" />
                        )}
                        <span className="relative inline-flex h-2 w-2 rounded-full bg-[#22C55E]" />
                      </span>
                      <span>Published &amp; Live</span>
                    </div>
                    <h2 className="mt-1.5 text-[22px] font-bold tracking-[-0.025em] leading-tight text-[#191919]">
                      Your form is live! 🎉
                    </h2>
                    <p className="mt-0.5 text-[13px] text-[#55525B]">
                      Share your form and start collecting responses right away.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close share modal"
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#EAE8F2] bg-white/90 text-[#55525B] shadow-2xs transition-colors hover:bg-white hover:text-[#191919]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="p-6 pt-5 space-y-4">
              {/* Segmented Pill Tabs */}
              <div className="relative grid grid-cols-3 rounded-full bg-[#F4F3F8] p-1">
                {tabs.map((tab) => {
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`relative z-10 inline-flex items-center justify-center gap-1.5 rounded-full py-2 text-[12.5px] font-semibold transition-colors ${
                        isActive
                          ? "text-white"
                          : "text-[#55525B] hover:text-[#191919]"
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="share-modal-tab"
                          transition={{ type: "spring", stiffness: 420, damping: 32 }}
                          className="absolute inset-0 -z-10 rounded-full bg-[#6D28D9] shadow-[0_2px_8px_rgba(109,40,217,0.3)]"
                        />
                      )}
                      {tab.icon}
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Tab Content */}
              <AnimatePresence mode="wait">
                {activeTab === "link" && (
                  <motion.div
                    key="link"
                    initial={reducedMotion ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reducedMotion ? undefined : { opacity: 0, y: -6 }}
                    transition={{ duration: 0.18 }}
                    className="space-y-3"
                  >
                    <div className="rounded-[16px] border border-[#EAE8F2] bg-white p-4 space-y-3 shadow-[0_1px_4px_rgba(25,25,25,0.03)]">
                      <div>
                        <h3 className="text-[14px] font-bold text-[#191919]">
                          Share your form
                        </h3>
                        <p className="mt-1 text-[13px] leading-relaxed text-[#55525B]">
                          Anyone with this unique link can open{" "}
                          <span className="font-semibold text-[#191919]">
                            {formTitle || "your form"}
                          </span>{" "}
                          and submit responses—no login required.
                        </p>
                      </div>

                      <div className="flex items-center gap-2 rounded-[12px] border border-[#E6E2F0] bg-[#FAF8FF] p-1.5 pl-3.5 transition-all focus-within:border-[#7C3AED] focus-within:ring-2 focus-within:ring-[#7C3AED]/15">
                        <Globe className="h-4 w-4 shrink-0 text-[#7C3AED]" />
                        <input
                          type="text"
                          readOnly
                          value={publicUrl}
                          aria-label="Unique public form link"
                          onClick={(e) => e.currentTarget.select()}
                          className="min-w-0 flex-1 bg-transparent text-[13px] font-medium text-[#191919] focus:outline-none"
                        />
                        <motion.button
                          type="button"
                          whileTap={reducedMotion ? undefined : { scale: 0.97 }}
                          onClick={() => copyValue("url", publicUrl)}
                          className={`inline-flex shrink-0 items-center gap-1.5 rounded-[9px] px-3.5 py-2 text-[12.5px] font-semibold text-white shadow-xs transition-colors ${
                            copiedKey === "url"
                              ? "bg-[#1F7A70]"
                              : "bg-[#6D28D9] hover:bg-[#5B21B6]"
                          }`}
                        >
                          <AnimatePresence mode="wait" initial={false}>
                            {copiedKey === "url" ? (
                              <motion.span
                                key="copied"
                                initial={{ opacity: 0, scale: 0.85 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.85 }}
                                className="inline-flex items-center gap-1.5"
                              >
                                <Check className="h-3.5 w-3.5" />
                                <span>Copied!</span>
                              </motion.span>
                            ) : (
                              <motion.span
                                key="copy"
                                initial={{ opacity: 0, scale: 0.85 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.85 }}
                                className="inline-flex items-center gap-1.5"
                              >
                                <Copy className="h-3.5 w-3.5" />
                                <span>Copy link</span>
                              </motion.span>
                            )}
                          </AnimatePresence>
                        </motion.button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-[14px] border border-[#EAE8F2] bg-[#FAFAFC] px-4 py-2.5">
                      <div className="flex items-center gap-2.5 text-[12.5px]">
                        <span className="font-medium text-[#6B6670]">
                          Public slug
                        </span>
                        <code className="rounded-[8px] border border-[#EAE8F2] bg-white px-2.5 py-1 font-mono text-[12px] font-medium text-[#191919]">
                          /f/{slug}
                        </code>
                      </div>
                      {onOpenConnectTab && (
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenConnectTab();
                          }}
                          className="text-[12.5px] font-semibold text-[#6D28D9] hover:text-[#5B21B6] transition-colors"
                        >
                          Webhooks &amp; full embed →
                        </button>
                      )}
                    </div>
                  </motion.div>
                )}

                {activeTab === "embed" && (
                  <motion.div
                    key="embed"
                    initial={reducedMotion ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reducedMotion ? undefined : { opacity: 0, y: -6 }}
                    transition={{ duration: 0.18 }}
                    className="rounded-[16px] border border-[#EAE8F2] bg-white p-4 space-y-3.5"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-[13.5px] font-semibold text-[#191919]">
                        Choose embed layout
                      </p>
                      <div className="inline-flex rounded-[8px] border border-[#E6E2F0] bg-[#F4F3F8] p-0.5 text-[11.5px]">
                        <button
                          type="button"
                          onClick={() => setEmbedVariant("inline")}
                          className={`rounded-[6px] px-2.5 py-1 font-medium transition-colors ${
                            embedVariant === "inline"
                              ? "bg-white text-[#191919] shadow-2xs"
                              : "text-[#6B6670] hover:text-[#191919]"
                          }`}
                        >
                          Inline card
                        </button>
                        <button
                          type="button"
                          onClick={() => setEmbedVariant("fullpage")}
                          className={`rounded-[6px] px-2.5 py-1 font-medium transition-colors ${
                            embedVariant === "fullpage"
                              ? "bg-white text-[#191919] shadow-2xs"
                              : "text-[#6B6670] hover:text-[#191919]"
                          }`}
                        >
                          Full page
                        </button>
                      </div>
                    </div>

                    <div className="rounded-[12px] border border-[#2C2830] bg-[#1D1A20] p-3.5 text-[#F4F3F6]">
                      <pre className="overflow-x-auto text-[11.5px] leading-relaxed font-mono">
                        {embedSnippet}
                      </pre>
                      <button
                        type="button"
                        onClick={() => copyValue("embed", embedSnippet)}
                        className="mt-3 inline-flex items-center gap-1.5 rounded-[8px] bg-[#6D28D9] px-3 py-1.5 text-[11.5px] font-semibold text-white transition-colors hover:bg-[#5B21B6]"
                      >
                        {copiedKey === "embed" ? (
                          <>
                            <Check className="h-3.5 w-3.5" />
                            <span>Snippet copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            <span>Copy HTML snippet</span>
                          </>
                        )}
                      </button>
                    </div>
                  </motion.div>
                )}

                {activeTab === "social" && (
                  <motion.div
                    key="social"
                    initial={reducedMotion ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reducedMotion ? undefined : { opacity: 0, y: -6 }}
                    transition={{ duration: 0.18 }}
                    className="rounded-[16px] border border-[#EAE8F2] bg-white p-4 space-y-3"
                  >
                    <p className="text-[13px] text-[#55525B]">
                      Share your published form directly across channels:
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <a
                        href={`mailto:?subject=${encodedTitle}&body=${encodeURIComponent(
                          `Please fill out this form:\n${publicUrl}`
                        )}`}
                        className="flex items-center gap-2.5 rounded-[11px] border border-[#EAE8F2] bg-[#FAFAFC] px-3.5 py-2.5 text-[13px] font-medium text-[#191919] transition-all hover:border-[#D5CCF0] hover:bg-white hover:shadow-xs"
                      >
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#F3EAFB] text-[#7C3AED]">
                          <Mail className="h-4 w-4" />
                        </span>
                        <span>Send via Email</span>
                      </a>

                      <a
                        href={`https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2.5 rounded-[11px] border border-[#EAE8F2] bg-[#FAFAFC] px-3.5 py-2.5 text-[13px] font-medium text-[#191919] transition-all hover:border-[#D5CCF0] hover:bg-white hover:shadow-xs"
                      >
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#E6F0FA] text-[#1D4ED8]">
                          <Send className="h-4 w-4" />
                        </span>
                        <span>Post on X</span>
                      </a>

                      <a
                        href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2.5 rounded-[11px] border border-[#EAE8F2] bg-[#FAFAFC] px-3.5 py-2.5 text-[13px] font-medium text-[#191919] transition-all hover:border-[#D5CCF0] hover:bg-white hover:shadow-xs"
                      >
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#E0F2FE] text-[#0369A1]">
                          <Share2 className="h-4 w-4" />
                        </span>
                        <span>Share on LinkedIn</span>
                      </a>

                      <button
                        type="button"
                        onClick={() =>
                          copyValue(
                            "invite",
                            `${formTitle || "Form"}: ${publicUrl}`
                          )
                        }
                        className="flex items-center gap-2.5 rounded-[11px] border border-[#EAE8F2] bg-[#FAFAFC] px-3.5 py-2.5 text-left text-[13px] font-medium text-[#191919] transition-all hover:border-[#D5CCF0] hover:bg-white hover:shadow-xs"
                      >
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#E6F4EE] text-[#137A63]">
                          {copiedKey === "invite" ? (
                            <Check className="h-4 w-4" />
                          ) : (
                            <Copy className="h-4 w-4" />
                          )}
                        </span>
                        <span>
                          {copiedKey === "invite"
                            ? "Invite copied!"
                            : "Copy invite text"}
                        </span>
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Footer */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex items-center gap-2 text-[12.5px] text-[#55525B]">
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#22C55E] text-white">
                    <Check className="h-3 w-3 stroke-[3]" />
                  </span>
                  <span>Form is live and accepting responses</span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="rounded-[10px] border border-[#EAE8F2] bg-[#FAFAFC] px-4 py-2 text-[12.5px] font-semibold text-[#191919] transition-colors hover:bg-[#F1F0F5]"
                  >
                    Back to editor
                  </button>
                  <Link
                    href={`/f/${slug}`}
                    target="_blank"
                    className="group inline-flex items-center gap-1.5 rounded-[10px] bg-[#6D28D9] px-4 py-2 text-[12.5px] font-semibold text-white shadow-[0_2px_10px_rgba(109,40,217,0.28)] transition-all hover:bg-[#5B21B6] active:scale-[0.98]"
                  >
                    <span>Open live form</span>
                    <ExternalLink className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </Link>
                </div>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
