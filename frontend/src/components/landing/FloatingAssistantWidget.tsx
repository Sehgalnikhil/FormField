"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Mic, Send, Minus, X, MessageSquare } from "lucide-react";

export function FloatingAssistantWidget() {
  const [minimized, setMinimized] = useState(true);
  const [closed, setClosed] = useState(false);
  const [question, setQuestion] = useState("");
  const [reply, setReply] = useState<string | null>(null);

  if (closed) return null;

  if (minimized) {
    return (
      <button
        type="button"
        onClick={() => setMinimized(false)}
        aria-label="Open Formfield assistant"
        className="ff-assistant-toggle fixed bottom-4 right-4 z-40 inline-flex items-center gap-2 rounded-full border border-white/20 bg-[#241C26]/95 backdrop-blur-md px-4 py-2 text-[12.5px] font-medium text-white shadow-[0_10px_28px_rgba(0,0,0,0.32)] hover:bg-[#322735] hover:-translate-y-0.5 transition-all"
      >
        <span className="h-2 w-2 rounded-full bg-[#c98fe6]" />
        <MessageSquare className="h-3.5 w-3.5 text-[#D8B4FE]" />
        <span>Ask Formfield</span>
        <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] text-white/75">
          Demo
        </span>
      </button>
    );
  }

  const handleAsk = (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;
    setReply(
      "Demo response: Try creating a form in the local Workspace or testing the live FitCo form."
    );
    setQuestion("");
  };

  return (
    <aside
      aria-label="Formfield AI Sales Assistant Demo"
      onKeyDown={e=>{if(e.key==="Escape")setMinimized(true);}}
      className="ff-assistant flex fixed bottom-4 right-4 z-40 w-[264px] flex-col rounded-[14px] border border-[#E5E5E5] bg-white p-3.5 text-[#29222B] shadow-[0_12px_36px_rgba(0,0,0,0.14)]"
    >
      {/* Top Header */}
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[12.5px] font-semibold text-[#29222B]">
            Formfield
          </p>
          <p className="text-[11px] text-[#666666]">
            AI Sales Assistant (Demo)
          </p>
        </div>
        <div className="flex items-center gap-1 text-[#888888]">
          <button
            type="button"
            onClick={() => setMinimized(true)}
            aria-label="Minimize assistant"
            className="rounded p-1 hover:bg-[#F6F6F6] hover:text-[#29222B]"
          >
            <Minus className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setClosed(true)}
            aria-label="Close assistant"
            className="rounded p-1 hover:bg-[#F6F6F6] hover:text-[#29222B]"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Compact Voice Control */}
      <div className="mt-2.5 flex justify-center">
        <button
          type="button"
          onClick={() =>
            setReply("Voice demo is simulated locally—use the Workspace to build forms.")
          }
          className="inline-flex items-center gap-2 rounded-full border border-[#E5E5E5] bg-[#FAFAFB] px-3 py-1.5 text-[11.5px] font-medium text-[#29222B] hover:bg-[#F3F1F5] transition-colors"
        >
          <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#3C323F] text-[10px] font-semibold text-white">
            F
          </span>
          <Mic className="h-3 w-3 text-[#666666]" />
          <span>Speak now (Demo)</span>
        </button>
      </div>

      {/* Action Buttons */}
      <div className="mt-3 space-y-1.5">
        <Link
          href="/f/contact-sales"
          className="flex h-[32px] w-full items-center justify-center rounded-[8px] bg-[#29222B] text-[12px] font-medium text-white hover:bg-[#3A303D] transition-colors"
        >
          Contact sales
        </Link>
        <Link
          href="/signup"
          className="flex h-[32px] w-full items-center justify-center rounded-[8px] bg-[#29222B] text-[12px] font-medium text-white hover:bg-[#3A303D] transition-colors"
        >
          Sign up for free
        </Link>
        <button
          type="button"
          onClick={() =>
            setReply("Support demo: Visit /workspace to manage forms or /f/fitco-lead-gen to test responses.")
          }
          className="flex h-[32px] w-full items-center justify-center rounded-[8px] bg-[#29222B] text-[12px] font-medium text-white hover:bg-[#3A303D] transition-colors"
        >
          Support demo
        </button>
      </div>

      {reply && (
        <div role="status" className="mt-2.5 rounded-[8px] bg-[#F6F6F6] p-2 text-[11px] leading-[1.4] text-[#4E4650]">
          {reply}
        </div>
      )}

      {/* Message Composer */}
      <form
        onSubmit={handleAsk}
        className="mt-2.5 flex items-center gap-1.5 rounded-[8px] border border-[#E5E5E5] bg-white px-2.5 py-1.5 focus-within:border-[#8F43EE]"
      >
        <input
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask a question"
          aria-label="Ask a demo question"
          className="flex-1 min-w-0 bg-transparent text-[12px] text-[#29222B] placeholder:text-[#888888] focus:outline-none"
        />
        <Mic className="h-3.5 w-3.5 text-[#888888] shrink-0" />
        <button
          type="submit"
          aria-label="Send question"
          className="text-[#666666] hover:text-[#29222B]"
        >
          <Send className="h-3.5 w-3.5" />
        </button>
      </form>

      {/* Privacy Notice */}
      <p className="mt-2 text-center text-[10px] leading-[1.3] text-[#7A727C]">
        Independent educational demo · Local session only
      </p>
    </aside>
  );
}
