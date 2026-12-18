"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { api } from "@/lib/api";
import {
  Sparkles,
  MoreHorizontal,
  PanelLeftClose,
  Mic,
  Plus,
  Send,
  Loader2,
  Zap,
  FileText,
  FlaskConical,
  ArrowRight,
  AtSign,
  RotateCcw,
} from "lucide-react";

export interface AIChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  suggestedPrompt?: string;
  createdFormId?: string;
  createdFormTitle?: string;
}

interface AIAssistantPanelProps {
  onCollapse: () => void;
  messages?: AIChatMessage[];
  onSendMessage?: (text: string) => void;
  onClearChat?: () => void;
  onGenerateFromPrompt: (prompt: string) => Promise<void>;
  generating: boolean;
}

export function AIAssistantPanel({
  onCollapse,
  messages: controlledMessages,
  onSendMessage,
  onClearChat,
  onGenerateFromPrompt,
  generating,
}: AIAssistantPanelProps) {
  const prefersReducedMotion = useReducedMotion();
  const [localMessages, setLocalMessages] = useState<AIChatMessage[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const saved = localStorage.getItem("formfield_ai_messages");
      return saved ? (JSON.parse(saved) as AIChatMessage[]) : [];
    } catch {
      return [];
    }
  });
  const messages = controlledMessages ?? localMessages;
  const [prompt, setPrompt] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const seqRef = useRef(0);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  const handleVoiceInput = () => {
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
      setVoiceNote("Voice dictation is not supported in this browser.");
      setTimeout(() => setVoiceNote(null), 2500);
      return;
    }
    const rec = new Rec();
    rec.lang = "en-US";
    rec.interimResults = false;
    setListening(true);
    setVoiceNote(null);
    rec.onresult = (ev) => {
      const transcript = ev.results[0]?.[0]?.transcript;
      if (transcript) setPrompt((p) => (p ? `${p} ${transcript}` : transcript));
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    rec.start();
  };

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const sendMessage = async (text: string) => {
    if (onSendMessage) {
      onSendMessage(text);
      return;
    }
    seqRef.current += 2;
    const seq = seqRef.current;
    const userMsg: AIChatMessage = { id: `lm-u-${seq}`, role: "user", text };
    const withUser = [...localMessages, userMsg];
    setLocalMessages(withUser);
    try {
      const res = await api.aiChat(text);
      const aiMsg: AIChatMessage = {
        id: `lm-a-${seq + 1}`,
        role: "assistant",
        text: res.reply,
        createdFormId: res.createdForm?.id,
        createdFormTitle: res.createdForm?.title,
      };
      const next = [...withUser, aiMsg];
      setLocalMessages(next);
      try {
        localStorage.setItem("formfield_ai_messages", JSON.stringify(next));
      } catch {
        // ignore
      }
    } catch (err) {
      const errMsg: AIChatMessage = {
        id: `lm-a-${seq + 1}`,
        role: "assistant",
        text: err instanceof Error ? err.message : "Formfield AI request failed.",
        suggestedPrompt: text,
      };
      setLocalMessages([...withUser, errMsg]);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || generating) return;
    sendMessage(prompt.trim());
    setPrompt("");
  };

  return (
    <motion.aside
      initial={prefersReducedMotion ? false : { opacity: 0, x: -12 }}
      animate={{ opacity: 1, x: 0 }}
      exit={prefersReducedMotion ? undefined : { opacity: 0, x: -12 }}
      transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
      aria-label="Formfield AI Assistant"
      className="relative hidden md:flex flex-col justify-between w-[296px] shrink-0 h-full rounded-[14px] border border-[#EAE8F2] bg-white overflow-hidden"
    >
      {/* Soft Lavender Ambient Wave Background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[52%] overflow-hidden"
      >
        <div className="absolute -bottom-12 -left-10 h-64 w-64 rounded-full bg-[#EFE7FF]/70 blur-3xl" />
        <div className="absolute bottom-16 -right-10 h-56 w-56 rounded-full bg-[#F5EBFF]/75 blur-3xl" />
      </div>

      {/* Header */}
      <div ref={menuRef} className="relative z-30 flex items-center justify-between px-4 py-3 border-b border-[#F1EFF7] bg-white/90 backdrop-blur-xs">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#7C3AED]" aria-hidden="true" />
          <span className="text-[13.5px] font-semibold tracking-[-0.01em] text-[#191919]">
            Formfield AI
          </span>
        </div>
        <div className="flex items-center gap-1">
          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setLocalMessages([]);
                try {
                  localStorage.removeItem("formfield_ai_messages");
                } catch {
                  // ignore
                }
                onClearChat?.();
                setMenuOpen(false);
              }}
              title="Clear conversation"
              aria-label="Clear conversation"
              className="rounded-md p-1 text-[#666666] hover:bg-[#F6F6F6] hover:text-[#191919] transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            aria-label="AI assistant options"
            className="rounded-md p-1 text-[#666666] hover:bg-[#F6F6F6] transition-colors"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onCollapse}
            aria-label="Collapse Formfield AI panel"
            className="rounded-md p-1 text-[#666666] hover:bg-[#F6F6F6] transition-colors"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        </div>

        {menuOpen && (
          <div
            onMouseDown={(e) => e.stopPropagation()}
            className="absolute right-3 top-11 z-50 w-52 rounded-[12px] border border-[#EAE8F2] bg-white p-1.5 shadow-[0_12px_32px_rgba(25,25,25,0.14)] text-[12.5px]"
          >
            <button
              type="button"
              onClick={() => {
                void sendMessage("Build a lead generation form for my business, FitCo");
                setMenuOpen(false);
              }}
              className="w-full rounded-[8px] px-2.5 py-2 text-left text-[#191919] hover:bg-[#F6F6F6] transition-colors"
            >
              Try FitCo lead prompt
            </button>
            <button
              type="button"
              onClick={() => {
                void sendMessage("Create a quarterly customer feedback survey");
                setMenuOpen(false);
              }}
              className="w-full rounded-[8px] px-2.5 py-2 text-left text-[#191919] hover:bg-[#F6F6F6] transition-colors"
            >
              Try feedback survey prompt
            </button>
            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setLocalMessages([]);
                  try {
                    localStorage.removeItem("formfield_ai_messages");
                  } catch {
                    // ignore
                  }
                  onClearChat?.();
                  setMenuOpen(false);
                }}
                className="w-full rounded-[8px] px-2.5 py-2 text-left font-medium text-rose-500 hover:bg-rose-500/10 transition-colors"
              >
                Clear conversation
              </button>
            )}
          </div>
        )}
      </div>

      {/* Onboarding OR Preserved Conversation */}
      {messages.length === 0 ? (
        <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-4 py-4 text-center">
          {/* Glowing 3D Lavender/Violet Orb */}
          <div className="relative flex items-center justify-center">
            <motion.span
              aria-hidden="true"
              animate={
                prefersReducedMotion
                  ? undefined
                  : { scale: [1, 1.22, 1], opacity: [0.35, 0.12, 0.35] }
              }
              transition={{ repeat: Infinity, duration: 3.4, ease: "easeInOut" }}
              className="absolute h-[108px] w-[108px] rounded-full bg-[#A855F7]/25 blur-md"
            />
            <motion.div
              aria-hidden="true"
              animate={
                prefersReducedMotion
                  ? undefined
                  : { scale: [1, 1.045, 1], rotate: [0, 6, 0] }
              }
              transition={{
                repeat: Infinity,
                duration: 4.5,
                ease: "easeInOut",
              }}
              className="relative flex h-[88px] w-[88px] items-center justify-center rounded-full shadow-[0_14px_34px_rgba(124,58,237,0.28)]"
              style={{
                background:
                  "radial-gradient(circle at 42% 38%, #6D28D9 0%, #9333EA 36%, #DDD6FE 74%, #FFFFFF 100%)",
              }}
            >
              <span className="absolute inset-[5px] rounded-full border border-white/60" />
              <Sparkles className="h-6 w-6 text-white/90 drop-shadow-xs" />
            </motion.div>
          </div>

          <h2 className="mt-4 text-[20px] font-bold tracking-[-0.025em] leading-[1.2] text-[#191919]">
            Build forms faster
            <br />
            with Formfield AI
          </h2>
          <p className="mt-2 max-w-[235px] text-[12.5px] leading-[1.45] text-[#6B6670]">
            Describe your form, and I&apos;ll create a complete, editable
            version for you in seconds.
          </p>

          <div className="mt-5 w-full space-y-2">
            {[
              {
                label: "Create a lead generation form",
                prompt: "Create a lead generation form for my business",
                icon: <Zap className="h-4 w-4 text-[#7C3AED]" />,
              },
              {
                label: "Build a customer feedback survey",
                prompt: "Build a customer feedback survey",
                icon: <FileText className="h-4 w-4 text-[#7C3AED]" />,
              },
              {
                label: "Make an event registration form",
                prompt: "Make an event registration form",
                icon: <FlaskConical className="h-4 w-4 text-[#7C3AED]" />,
              },
            ].map((item, idx) => (
              <motion.button
                key={item.label}
                type="button"
                disabled={generating}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05, duration: 0.22 }}
                whileHover={prefersReducedMotion ? undefined : { y: -1.5 }}
                whileTap={prefersReducedMotion ? undefined : { scale: 0.985 }}
                onClick={() => void sendMessage(item.prompt)}
                className="group flex w-full items-center justify-between gap-2 rounded-[11px] border border-[#EAE8F2] bg-white/95 px-3 py-2.5 text-left shadow-[0_1px_3px_rgba(25,25,25,0.03)] transition-colors hover:border-[#CFC4EE] hover:shadow-[0_4px_12px_rgba(124,58,237,0.09)] disabled:opacity-50"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span className="shrink-0">{item.icon}</span>
                  <span className="truncate text-[12.5px] font-medium text-[#191919]">
                    {item.label}
                  </span>
                </span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#6B6670] transition-transform group-hover:translate-x-0.5 group-hover:text-[#7C3AED]" />
              </motion.button>
            ))}
          </div>
        </div>
      ) : (
        <div className="relative z-10 flex-1 overflow-y-auto px-3.5 py-3 space-y-3">
          {/* Compact Active Session Header */}
          <div className="flex items-center justify-between rounded-[11px] border border-[#EAE8F2] bg-white/85 px-3 py-2 backdrop-blur-xs">
            <div className="flex items-center gap-2">
              <span
                className="h-5 w-5 rounded-full shadow-xs"
                style={{
                  background:
                    "radial-gradient(circle at 40% 38%, #6D28D9 0%, #A855F7 55%, #EDE9FE 100%)",
                }}
              />
              <span className="text-[11.5px] font-semibold text-[#191919]">
                Active session
              </span>
            </div>
            <span className="rounded-full bg-[#F5EEFD] px-2 py-0.5 text-[10.5px] font-semibold text-[#6D28D9] tabular-nums">
              {messages.length} {messages.length === 1 ? "msg" : "msgs"}
            </span>
          </div>

          <div className="flex flex-col space-y-2.5">
          <AnimatePresence initial={false}>
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 8, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              className={`rounded-[12px] px-3.5 py-2.5 text-[12.5px] leading-[1.45] ${
                msg.role === "user"
                  ? "bg-[#29252B] text-white self-end ml-6 shadow-xs"
                  : "bg-[#F5EDFC] text-[#191919] self-start mr-2 border border-[#EADAF8] shadow-2xs"
              }`}
            >
              <p>{msg.text}</p>
              {msg.role === "assistant" && msg.createdFormId && (
                <Link
                  href={`/builder/${msg.createdFormId}`}
                  className="mt-2 inline-flex items-center gap-1.5 rounded-[7px] bg-[#3B323F] px-3 py-1.5 text-[11.5px] font-medium text-white hover:bg-[#29252B]"
                >
                  <Sparkles className="h-3 w-3" />
                  <span>Open &ldquo;{msg.createdFormTitle || "form"}&rdquo; →</span>
                </Link>
              )}
              {msg.role === "assistant" && msg.suggestedPrompt && !msg.createdFormId && (
                <button
                  type="button"
                  disabled={generating}
                  onClick={() => onGenerateFromPrompt(msg.suggestedPrompt!)}
                  className="mt-2 inline-flex items-center gap-1.5 rounded-[7px] bg-[#3B323F] px-3 py-1.5 text-[11.5px] font-medium text-white hover:bg-[#29252B] disabled:opacity-60"
                >
                  {generating ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Sparkles className="h-3 w-3" />
                  )}
                  <span>Confirm &amp; create form</span>
                </button>
              )}
            </motion.div>
          ))}
          </AnimatePresence>
          {generating && (
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="self-start inline-flex items-center gap-2 rounded-[11px] border border-[#EADAF8] bg-[#F5EDFC] px-3 py-2 text-[12px] font-medium text-[#5B21B6]"
            >
              <span className="flex items-center gap-1">
                <motion.span
                  animate={{ opacity: [0.3, 1, 0.3] }}
                  transition={{ repeat: Infinity, duration: 0.9, delay: 0 }}
                  className="h-1.5 w-1.5 rounded-full bg-[#7C3AED]"
                />
                <motion.span
                  animate={{ opacity: [0.3, 1, 0.3] }}
                  transition={{ repeat: Infinity, duration: 0.9, delay: 0.2 }}
                  className="h-1.5 w-1.5 rounded-full bg-[#7C3AED]"
                />
                <motion.span
                  animate={{ opacity: [0.3, 1, 0.3] }}
                  transition={{ repeat: Infinity, duration: 0.9, delay: 0.4 }}
                  className="h-1.5 w-1.5 rounded-full bg-[#7C3AED]"
                />
              </span>
              <span>Formfield AI is thinking...</span>
            </motion.div>
          )}
          </div>
          <div ref={bottomRef} />
        </div>
      )}

      {/* Bottom-Fixed Prompt Composer */}
      <form onSubmit={handleSubmit} className="relative z-10 p-3 pt-1.5">
        <div className="mb-2 flex flex-wrap gap-1.5">
          {[
            { label: "Workspace stats", prompt: "Summarize my workspace forms and responses" },
            { label: "Hiring form", prompt: "Build a candidate application form" },
            { label: "NPS survey", prompt: "Create a customer NPS feedback survey" },
          ].map((chip) => (
            <button
              key={chip.label}
              type="button"
              disabled={generating}
              onClick={() => void sendMessage(chip.prompt)}
              className="rounded-[8px] border border-[#EAE8F2] bg-white px-2.5 py-1 text-[11px] font-medium text-[#5B21B6] shadow-2xs hover:border-[#D5CCF0] hover:bg-[#FAF7FF] transition-colors disabled:opacity-50"
            >
              {chip.label}
            </button>
          ))}
        </div>
        <div className="rounded-[14px] border border-[#E6E2F0] bg-white p-3 shadow-[0_2px_10px_rgba(25,25,25,0.04)] focus-within:border-[#8B5CF6] focus-within:ring-2 focus-within:ring-[#8B5CF6]/15">
          <textarea
            rows={2}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSubmit(e);
              }
            }}
            placeholder="Ask Formfield AI anything..."
            aria-label="Template prompt input"
            className="w-full resize-none bg-transparent text-[12.5px] leading-[1.45] text-[#191919] placeholder:text-[#8E8A96] focus:outline-none"
          />
          <div className="mt-2 flex items-center justify-between text-[#55525B]">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  setPrompt("Build a lead generation form for FitCo")
                }
                aria-label="Insert sample prompt"
                className="rounded-md p-1 hover:bg-black/5 hover:text-[#191919] transition-colors"
              >
                <Plus className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleVoiceInput}
                aria-label="Voice dictation"
                title={listening ? "Listening..." : "Dictate prompt"}
                className={`rounded-md p-1 hover:bg-black/5 hover:text-[#191919] transition-colors ${listening ? "text-[#7C3AED]" : ""}`}
              >
                <Mic className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                aria-label="Mention or prompt options"
                className="rounded-md p-1 hover:bg-black/5 hover:text-[#191919] transition-colors"
              >
                <AtSign className="h-4 w-4" />
              </button>
            </div>
            <button
              type="submit"
              disabled={!prompt.trim() || generating}
              aria-label="Send message to Formfield AI"
              className="inline-flex h-8 w-8 items-center justify-center rounded-[9px] bg-[#7C3AED] text-white shadow-xs transition-all hover:bg-[#6D28D9] active:scale-[0.97] disabled:opacity-45"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </div>
          {voiceNote && (
            <p className="mt-1.5 text-[11px] text-[#7C3AED]">{voiceNote}</p>
          )}
        </div>
      </form>
    </motion.aside>
  );
}
