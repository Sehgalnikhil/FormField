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
  Sparkles,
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#191919]/55 p-4 backdrop-blur-md"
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
            className="relative w-full max-w-[510px] overflow-hidden rounded-[22px] border border-white/60 bg-white shadow-[0_30px_80px_rgba(25,25,25,0.28),0_0_0_1px_rgba(236,72,153,0.12)]"
          >
            {/* Celebratory Pink Gradient Header with Right-to-Left Sweep */}
            <div className="relative overflow-hidden bg-gradient-to-l from-[#EC4899] via-[#F43F5E] to-[#BE185D] px-6 py-5 text-white">
              {!reducedMotion && (
                <>
                  <motion.div
                    aria-hidden="true"
                    initial={{ x: "110%" }}
                    animate={{ x: "-110%" }}
                    transition={{
                      repeat: Infinity,
                      duration: 2.8,
                      ease: "linear",
                    }}
                    className="pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-l from-transparent via-white/30 to-transparent skew-x-[-20deg]"
                  />
                  <motion.div
                    aria-hidden="true"
                    animate={{ scale: [1, 1.15, 1], opacity: [0.22, 0.36, 0.22] }}
                    transition={{ repeat: Infinity, duration: 4, ease: "easeInOut" }}
                    className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-white/25 blur-2xl"
                  />
                </>
              )}

              <div className="relative z-10 flex items-start justify-between gap-3">
                <div className="flex items-center gap-3.5">
                  <motion.span
                    initial={reducedMotion ? false : { scale: 0.5, rotate: -18 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: "spring", stiffness: 300, damping: 18 }}
                    className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/35 bg-white/20 shadow-inner backdrop-blur-sm"
                  >
                    <Sparkles className="h-5 w-5 text-white" />
                  </motion.span>
                  <div>
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-black/20 px-2.5 py-0.5 text-[10.5px] font-semibold uppercase tracking-wider text-white/95 backdrop-blur-xs">
                      <span className="relative flex h-1.5 w-1.5">
                        {!reducedMotion && (
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#6EE7B7] opacity-80" />
                        )}
                        <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-[#34D399]" />
                      </span>
                      <span>Published &amp; Live</span>
                    </div>
                    <h2 className="mt-1 text-[20px] font-semibold tracking-[-0.02em] leading-tight">
                      Your form is live!
                    </h2>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close share modal"
                  className="rounded-xl p-1.5 text-white/85 transition-colors hover:bg-white/20 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Segmented Mode Tabs */}
            <div className="border-b border-[#EAEAEF] bg-[#FAFAFC] px-6 pt-3 pb-2.5">
              <div className="relative inline-flex rounded-[11px] border border-[#E6E4EC] bg-[#F2F1F6] p-1">
                {tabs.map((tab) => {
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`relative z-10 inline-flex items-center gap-1.5 rounded-[8px] px-3 py-1.5 text-[12.5px] font-medium transition-colors ${
                        isActive
                          ? "text-[#191919]"
                          : "text-[#6B6670] hover:text-[#191919]"
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="share-modal-tab"
                          transition={{ type: "spring", stiffness: 420, damping: 32 }}
                          className="absolute inset-0 -z-10 rounded-[8px] bg-white shadow-[0_1px_3px_rgba(25,25,25,0.08)]"
                        />
                      )}
                      {tab.icon}
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tab Content */}
            <div className="p-6">
              <AnimatePresence mode="wait">
                {activeTab === "link" && (
                  <motion.div
                    key="link"
                    initial={reducedMotion ? false : { opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={reducedMotion ? undefined : { opacity: 0, y: -6 }}
                    transition={{ duration: 0.18 }}
                    className="space-y-4"
                  >
                    <p className="text-[13.5px] leading-relaxed text-[#55525B]">
                      Anyone with this unique link can open{" "}
                      <span className="font-semibold text-[#191919]">
                        {formTitle || "your form"}
                      </span>{" "}
                      and submit responses right away—no login required.
                    </p>

                    <div className="group flex items-center gap-2 rounded-[12px] border border-[#F3D0E3] bg-gradient-to-r from-[#FFF5FA] to-[#FFF9FC] p-1.5 pl-3.5 transition-all focus-within:border-[#EC4899] focus-within:ring-2 focus-within:ring-[#EC4899]/15">
                      <Globe className="h-4 w-4 shrink-0 text-[#DB2777]" />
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
                            : "bg-[#DB2777] hover:bg-[#BE185D]"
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

                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-[11px] border border-[#EAEAEF] bg-[#FAFAFC] px-3.5 py-2.5 text-[12px] text-[#6B6670]">
                      <span>Public slug: <code className="font-mono font-medium text-[#191919]">/f/{slug}</code></span>
                      {onOpenConnectTab && (
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenConnectTab();
                          }}
                          className="font-semibold text-[#DB2777] hover:text-[#BE185D] transition-colors"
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
                    className="space-y-3.5"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-[13px] font-medium text-[#191919]">
                        Choose embed layout
                      </p>
                      <div className="inline-flex rounded-[8px] border border-[#E5E5E5] bg-[#F5F5F7] p-0.5 text-[11.5px]">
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

                    <div className="relative rounded-[12px] border border-[#2C2830] bg-[#1D1A20] p-3.5 text-[#F4F3F6]">
                      <pre className="overflow-x-auto text-[11.5px] leading-relaxed font-mono">
                        {embedSnippet}
                      </pre>
                      <button
                        type="button"
                        onClick={() => copyValue("embed", embedSnippet)}
                        className="mt-3 inline-flex items-center gap-1.5 rounded-[7px] bg-white/12 px-3 py-1.5 text-[11.5px] font-semibold text-white transition-colors hover:bg-white/20"
                      >
                        {copiedKey === "embed" ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-[#34D399]" />
                            <span>Snippet copied</span>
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
                    className="space-y-3"
                  >
                    <p className="text-[13px] text-[#55525B]">
                      Share your published form directly across channels:
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <a
                        href={`mailto:?subject=${encodedTitle}&body=${encodeURIComponent(
                          `Please fill out this form:\n${publicUrl}`
                        )}`}
                        className="flex items-center gap-2.5 rounded-[11px] border border-[#EAEAEF] bg-[#FAFAFC] px-3.5 py-2.5 text-[13px] font-medium text-[#191919] transition-all hover:border-[#D5D1DD] hover:bg-white hover:shadow-xs"
                      >
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#FCE7F3] text-[#BE185D]">
                          <Mail className="h-4 w-4" />
                        </span>
                        <span>Send via Email</span>
                      </a>

                      <a
                        href={`https://twitter.com/intent/tweet?text=${encodedTitle}&url=${encodedUrl}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2.5 rounded-[11px] border border-[#EAEAEF] bg-[#FAFAFC] px-3.5 py-2.5 text-[13px] font-medium text-[#191919] transition-all hover:border-[#D5D1DD] hover:bg-white hover:shadow-xs"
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
                        className="flex items-center gap-2.5 rounded-[11px] border border-[#EAEAEF] bg-[#FAFAFC] px-3.5 py-2.5 text-[13px] font-medium text-[#191919] transition-all hover:border-[#D5D1DD] hover:bg-white hover:shadow-xs"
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
                        className="flex items-center gap-2.5 rounded-[11px] border border-[#EAEAEF] bg-[#FAFAFC] px-3.5 py-2.5 text-left text-[13px] font-medium text-[#191919] transition-all hover:border-[#D5D1DD] hover:bg-white hover:shadow-xs"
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

              {/* Footer Actions */}
              <div className="mt-5 flex items-center justify-end gap-2.5 border-t border-[#F0EFF4] pt-4">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-[9px] px-3.5 py-2 text-[12.5px] font-medium text-[#55525B] transition-colors hover:bg-[#F3F2F5] hover:text-[#191919]"
                >
                  Back to editor
                </button>
                <Link
                  href={`/f/${slug}`}
                  target="_blank"
                  className="group inline-flex items-center gap-1.5 rounded-[9px] bg-[#191919] px-4 py-2 text-[12.5px] font-semibold text-white shadow-xs transition-all hover:bg-[#3C323F] active:scale-[0.98]"
                >
                  <span>Open live form</span>
                  <ExternalLink className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </Link>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
