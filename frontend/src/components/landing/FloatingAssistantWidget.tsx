"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  Loader2,
  Mic,
  Minus,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import { api, FormRecord } from "@/lib/api";

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export function FloatingAssistantWidget() {
  const reduced = useReducedMotion();
  const [minimized, setMinimized] = useState(true);
  const [closed, setClosed] = useState(false);
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [createdForm, setCreatedForm] = useState<FormRecord | null>(null);

  if (closed) return null;

  const generateForm = async (promptText: string) => {
    const clean = promptText.trim();
    if (!clean || loading) return;
    setLoading(true);
    setStatusMsg(null);
    setCreatedForm(null);
    try {
      const form = await api.generateFormFromPrompt(clean);
      setCreatedForm(form);
      setStatusMsg(`Created "${form.title}" with ${form.questions.length} questions.`);
      setQuestion("");
    } catch (err) {
      setStatusMsg(
        err instanceof Error ? err.message : "Could not reach backend to generate form.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleAsk = (e: React.FormEvent) => {
    e.preventDefault();
    void generateForm(question);
  };

  const handleVoice = () => {
    const w = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
      };
    };
    const Rec = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Rec) {
      setStatusMsg("Voice input is unavailable in this browser — type your prompt below.");
      return;
    }
    const rec = new Rec();
    rec.lang = "en-US";
    rec.interimResults = false;
    setListening(true);
    rec.onresult = (ev) => {
      const t = ev.results[0]?.[0]?.transcript;
      if (t) setQuestion((q) => (q ? `${q} ${t}` : t));
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    rec.start();
  };

  return (
    <AnimatePresence mode="wait">
      {minimized ? (
        <motion.button
          key="pill"
          type="button"
          onClick={() => setMinimized(false)}
          aria-label="Open Formfield assistant"
          initial={reduced ? false : { opacity: 0, y: 10, scale: 0.94 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reduced ? undefined : { opacity: 0, y: 8, scale: 0.94 }}
          whileHover={reduced ? undefined : { y: -2, scale: 1.02 }}
          whileTap={reduced ? undefined : { scale: 0.97 }}
          transition={{ duration: 0.2, ease: EASE }}
          className="ff-assistant-toggle fixed bottom-5 right-5 z-40 inline-flex items-center gap-2.5 rounded-full border border-[#2a222b]/12 bg-white/95 px-4 py-2.5 text-[13px] font-medium text-[#29222B] shadow-[0_12px_32px_rgba(42,34,43,0.18)] backdrop-blur-md transition-shadow hover:shadow-[0_16px_38px_rgba(143,67,238,0.22)]"
        >
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#2a222b] text-[#eccffa]">
            <Sparkles className="h-3.5 w-3.5" />
          </span>
          <span className="tracking-[-0.01em]">Ask Formfield</span>
          <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
        </motion.button>
      ) : (
        <motion.aside
          key="panel"
          aria-label="Formfield AI Assistant"
          onKeyDown={(e) => {
            if (e.key === "Escape") setMinimized(true);
          }}
          initial={reduced ? false : { opacity: 0, y: 16, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={reduced ? undefined : { opacity: 0, y: 12, scale: 0.96 }}
          transition={{ duration: 0.22, ease: EASE }}
          className="ff-assistant fixed bottom-5 right-5 z-40 flex w-[304px] flex-col rounded-[18px] border border-[#E5E0E8] bg-white p-4 text-[#29222B] shadow-[0_20px_50px_rgba(42,34,43,0.22)]"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-[#F1EEF3] pb-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-[#2a222b] text-[#eccffa]">
                <Sparkles className="h-4 w-4" />
              </span>
              <div>
                <p className="text-[13px] font-semibold leading-tight text-[#29222B]">
                  Formfield AI
                </p>
                <p className="text-[11px] text-[#6B6670]">
                  Instant form builder · Live SQLite
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 text-[#888888]">
              <button
                type="button"
                onClick={() => setMinimized(true)}
                aria-label="Minimize assistant"
                className="rounded-lg p-1.5 hover:bg-[#F5F3F7] hover:text-[#29222B] transition-colors"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setClosed(true)}
                aria-label="Close assistant"
                className="rounded-lg p-1.5 hover:bg-[#F5F3F7] hover:text-[#29222B] transition-colors"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="mt-3 space-y-1.5">
            <button
              type="button"
              disabled={loading}
              onClick={() =>
                void generateForm("Build a customer feedback survey with NPS and rating")
              }
              className="flex h-[34px] w-full items-center justify-between rounded-[9px] bg-[#2a222b] px-3 text-[12px] font-medium text-white transition-colors hover:bg-[#3a2f3c] disabled:opacity-60"
            >
              <span>Generate feedback form</span>
              {loading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5 text-[#eccffa]" />
              )}
            </button>
            <div className="grid grid-cols-2 gap-1.5">
              <Link
                href="/f/contact-sales"
                className="flex h-[32px] items-center justify-center rounded-[9px] border border-[#E5E0E8] bg-[#FAF9FB] text-[12px] font-medium text-[#29222B] transition-colors hover:bg-[#F1EEF5]"
              >
                Contact sales
              </Link>
              <Link
                href="/mcp"
                className="flex h-[32px] items-center justify-center rounded-[9px] border border-[#E5E0E8] bg-[#FAF9FB] text-[12px] font-medium text-[#29222B] transition-colors hover:bg-[#F1EEF5]"
              >
                Formfield MCP
              </Link>
            </div>
          </div>

          {/* Live Status & Created Form Card */}
          {(statusMsg || createdForm) && (
            <div
              role="status"
              className="mt-3 rounded-[10px] border border-[#EADAF8] bg-[#F8F4FC] p-2.5 text-[11.5px] leading-[1.45] text-[#29222B]"
            >
              {statusMsg && <p>{statusMsg}</p>}
              {createdForm && (
                <div className="mt-2 flex items-center gap-2">
                  <Link
                    href={`/builder/${createdForm.id}`}
                    className="inline-flex items-center gap-1 rounded-[7px] bg-[#2a222b] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#3a2f3c]"
                  >
                    <span>Open builder</span>
                    <ArrowRight className="h-3 w-3" />
                  </Link>
                  <Link
                    href="/workspace"
                    className="text-[11px] font-medium text-[#79517f] hover:underline"
                  >
                    Workspace
                  </Link>
                </div>
              )}
            </div>
          )}

          {/* Prompt Composer */}
          <form
            onSubmit={handleAsk}
            className="mt-3 flex items-center gap-1.5 rounded-[10px] border border-[#E2DCE7] bg-white px-2.5 py-2 focus-within:border-[#8F43EE] focus-within:ring-2 focus-within:ring-[#F4EDFC]"
          >
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Describe a form to build..."
              aria-label="Describe a form to build"
              className="flex-1 min-w-0 bg-transparent text-[12.5px] text-[#29222B] placeholder:text-[#888888] focus:outline-none"
            />
            <button
              type="button"
              onClick={handleVoice}
              aria-label="Voice dictation"
              className={`rounded p-1 transition-colors hover:bg-[#F5F3F7] ${
                listening ? "text-[#8F43EE]" : "text-[#888888]"
              }`}
            >
              <Mic className="h-3.5 w-3.5" />
            </button>
            <button
              type="submit"
              disabled={!question.trim() || loading}
              aria-label="Generate form"
              className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#2a222b] text-white transition-opacity hover:bg-[#3a2f3c] disabled:opacity-35"
            >
              {loading ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <Send className="h-3 w-3" />
              )}
            </button>
          </form>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
