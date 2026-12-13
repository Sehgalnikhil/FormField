"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { api } from "@/lib/api";
import {
  Sparkles,
  MoreHorizontal,
  PanelLeftClose,
  Mic,
  Plus,
  Send,
  Loader2,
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
      className="hidden md:flex flex-col justify-between w-[288px] shrink-0 h-full rounded-[12px] border border-[#E6DAF5] bg-white overflow-hidden"
    >
      {/* Header */}
      <div ref={menuRef} className="relative flex items-center justify-between px-4 py-3 border-b border-[#F2ECF9]">
        <div className="flex items-center gap-1.5">
          <Sparkles className="h-4 w-4 text-[#8F43EE]" aria-hidden="true" />
          <span className="text-[13.5px] font-medium text-[#29252B]">
            Formfield AI
          </span>
        </div>
        <div className="flex items-center gap-1">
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
          <div className="absolute right-3 top-11 z-20 w-52 rounded-[10px] border border-[#E5E5E5] bg-white p-1.5 shadow-md text-[12.5px]">
            <button
              type="button"
              onClick={() => {
                sendMessage("Build a lead generation form for my business, FitCo");
                setMenuOpen(false);
              }}
              className="w-full rounded px-2.5 py-1.5 text-left hover:bg-[#F6F6F6]"
            >
              Try FitCo lead prompt
            </button>
            <button
              type="button"
              onClick={() => {
                sendMessage("Create a quarterly customer feedback survey");
                setMenuOpen(false);
              }}
              className="w-full rounded px-2.5 py-1.5 text-left hover:bg-[#F6F6F6]"
            >
              Try feedback survey prompt
            </button>
            {onClearChat && messages.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  onClearChat();
                  setMenuOpen(false);
                }}
                className="w-full rounded px-2.5 py-1.5 text-left text-rose-600 hover:bg-rose-50"
              >
                Clear conversation
              </button>
            )}
          </div>
        )}
      </div>

      {/* Onboarding OR Preserved Conversation */}
      {messages.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center px-5 text-center">
          <div className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-[#F4EDFC] text-[#8F43EE]">
            <Sparkles className="h-4 w-4" />
          </div>
          <h2 className="mt-3 text-[15px] font-medium text-[#29252B]">
            What do you want to achieve?
          </h2>
          <p className="mt-1.5 text-[13px] leading-[1.45] text-[#666666]">
            Describe a form to build or ask about your workspace forms,
            responses, and contacts.
          </p>
          <button
            type="button"
            onClick={() =>
              void sendMessage("Build a lead generation form for my business, FitCo")
            }
            className="mt-4 rounded-[8px] border border-[#E2E1E6] bg-white px-3.5 py-1.5 text-[12.5px] font-medium text-[#29252B] shadow-2xs transition-colors hover:border-[#CBB4EA] hover:bg-[#FBF8FE]"
          >
            Help me get started
          </button>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto px-3.5 py-4 flex flex-col justify-end space-y-2.5">
          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`rounded-[10px] px-3 py-2.5 text-[12.5px] leading-[1.45] text-[#29252B] ${
                msg.role === "user"
                  ? "bg-[#F4F4F5] self-start"
                  : "bg-[#F5EDFC] self-start border border-[#EADAF8]"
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
            </div>
          ))}
          {generating && (
            <div className="self-start inline-flex items-center gap-2 rounded-[10px] border border-[#EADAF8] bg-[#F5EDFC] px-3 py-2 text-[12px] text-[#5B21B6]">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>Formfield AI is thinking...</span>
            </div>
          )}
          <div ref={bottomRef} />
        </div>
      )}

      {/* Bottom-Fixed Prompt Composer */}
      <form onSubmit={handleSubmit} className="p-3">
        <div className="mb-2 flex flex-wrap gap-1">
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
              className="rounded-full border border-[#E6DAF5] bg-[#FAF6FE] px-2 py-0.5 text-[10.5px] font-medium text-[#5B21B6] hover:bg-[#F1E6FC] transition-colors disabled:opacity-50"
            >
              {chip.label}
            </button>
          ))}
        </div>
        <div className="rounded-[10px] border border-[#D8B4FE] bg-white p-2.5 focus-within:border-[#9B51E0] focus-within:ring-2 focus-within:ring-[#F4EDFC]">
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
            placeholder="Ask Formfield AI..."
            aria-label="Template prompt input"
            className="w-full resize-none bg-transparent text-[13px] leading-[1.4] text-[#29252B] placeholder:text-[#8E8A94] focus:outline-none"
          />
          <div className="mt-1.5 flex items-center justify-between text-[#666666]">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() =>
                  setPrompt("Build a lead generation form for FitCo")
                }
                aria-label="Insert sample prompt"
                className="rounded p-1 hover:bg-black/5"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={handleVoiceInput}
                aria-label="Voice dictation"
                title={listening ? "Listening..." : "Dictate prompt"}
                className={`rounded p-1 hover:bg-black/5 ${listening ? "text-[#8F43EE]" : ""}`}
              >
                <Mic className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setMenuOpen((o) => !o)}
                aria-label="Prompt options"
                className="rounded p-1 hover:bg-black/5"
              >
                <MoreHorizontal className="h-3.5 w-3.5" />
              </button>
            </div>
            <button
              type="submit"
              disabled={!prompt.trim() || generating}
              aria-label="Send message to Formfield AI"
              className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#3C323F] text-white transition-opacity hover:bg-[#29252B] disabled:opacity-35"
            >
              <Send className="h-3 w-3" />
            </button>
          </div>
          {voiceNote && (
            <p className="mt-1.5 text-[11px] text-[#8F43EE]">{voiceNote}</p>
          )}
        </div>
      </form>
    </motion.aside>
  );
}
