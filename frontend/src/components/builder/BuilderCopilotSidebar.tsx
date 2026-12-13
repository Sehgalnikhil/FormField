"use client";

import React, { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  AtSign,
  FileText,
  FlaskConical,
  Loader2,
  Mic,
  MoreHorizontal,
  PanelLeftClose,
  Plus,
  RotateCcw,
  Send,
  Sparkles,
  Zap,
} from "lucide-react";

interface CopilotEntry {
  id: string;
  role: "user" | "assistant";
  text: string;
}

interface BuilderCopilotSidebarProps {
  open: boolean;
  onCollapse: () => void;
  onRunCommand: (command: string) => Promise<string>;
}

const QUICK_COMMANDS = [
  {
    label: "Make all questions required",
    icon: <Zap className="h-4 w-4 text-[#7C3AED]" />,
  },
  {
    label: "Add an NPS question at the end",
    command: "Add a Net Promoter Score question at the end",
    icon: <FileText className="h-4 w-4 text-[#7C3AED]" />,
  },
  {
    label: "Expand this form to 8 questions",
    icon: <FlaskConical className="h-4 w-4 text-[#7C3AED]" />,
  },
];

export function BuilderCopilotSidebar({
  open,
  onCollapse,
  onRunCommand,
}: BuilderCopilotSidebarProps) {
  const prefersReducedMotion = useReducedMotion();
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [entries, setEntries] = useState<CopilotEntry[]>([]);

  if (!open) return null;

  const execute = async (cmd: string) => {
    const clean = cmd.trim();
    if (!clean || busy) return;
    setBusy(true);
    const uid = `u-${Date.now()}`;
    setEntries((prev) => [...prev, { id: uid, role: "user", text: clean }]);
    try {
      const summary = await onRunCommand(clean);
      setEntries((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: "assistant", text: summary },
      ]);
    } catch (err) {
      setEntries((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          text: err instanceof Error ? err.message : "Failed to apply command",
        },
      ]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <aside
      aria-label="Formfield AI Copilot"
      className="relative hidden xl:flex flex-col justify-between w-[276px] shrink-0 h-full rounded-[14px] border border-[#EAE8F2] bg-white overflow-hidden"
    >
      {/* Soft Lavender Ambient Wave Background */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[52%] overflow-hidden"
      >
        <div className="absolute -bottom-12 -left-10 h-60 w-60 rounded-full bg-[#EFE7FF]/70 blur-3xl" />
        <div className="absolute bottom-16 -right-10 h-52 w-52 rounded-full bg-[#F5EBFF]/75 blur-3xl" />
      </div>

      {/* Header */}
      <div className="relative z-10 flex items-center justify-between px-4 py-3 border-b border-[#F1EFF7] bg-white/90 backdrop-blur-xs">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#7C3AED]" />
          <span className="text-[13.5px] font-semibold tracking-[-0.01em] text-[#191919]">
            Formfield AI
          </span>
        </div>
        <div className="flex items-center gap-1">
          {entries.length > 0 && (
            <button
              type="button"
              onClick={() => setEntries([])}
              title="Reset chat"
              aria-label="Reset copilot chat"
              className="rounded-md p-1 text-[#666666] hover:bg-[#F5F5F7] hover:text-[#191919]"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => void execute("Make all questions required")}
            aria-label="More AI actions"
            className="rounded-md p-1 text-[#666666] hover:bg-[#F5F5F7] hover:text-[#191919]"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onCollapse}
            aria-label="Collapse Formfield AI"
            className="rounded-md p-1 text-[#666666] hover:bg-[#F5F5F7] hover:text-[#191919]"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Empty Hero OR Live Feed */}
      {entries.length === 0 ? (
        <div className="relative z-10 flex-1 overflow-y-auto flex flex-col items-center justify-center px-4 py-4 text-center">
          <motion.div
            aria-hidden="true"
            animate={
              prefersReducedMotion ? undefined : { scale: [1, 1.035, 1] }
            }
            transition={{ repeat: Infinity, duration: 4.5, ease: "easeInOut" }}
            className="relative flex h-[84px] w-[84px] shrink-0 items-center justify-center rounded-full shadow-[0_14px_34px_rgba(124,58,237,0.22)]"
            style={{
              background:
                "radial-gradient(circle at 46% 42%, #7C3AED 0%, #A855F7 32%, #E9D5FF 68%, #FFFFFF 100%)",
            }}
          >
            <span className="absolute inset-[5px] rounded-full border border-white/55" />
          </motion.div>

          <h2 className="mt-4 text-[19px] font-bold tracking-[-0.025em] leading-[1.2] text-[#191919]">
            Build forms faster
            <br />
            with Formfield AI
          </h2>
          <p className="mt-2 max-w-[225px] text-[12px] leading-[1.45] text-[#6B6670]">
            Ask Formfield AI to edit this form live — add questions, rewrite
            copy, or adjust settings.
          </p>

          <div className="mt-4 w-full space-y-2">
            {QUICK_COMMANDS.map((item) => (
              <button
                key={item.label}
                type="button"
                disabled={busy}
                onClick={() => void execute(item.command || item.label)}
                className="group flex w-full items-center justify-between gap-2 rounded-[11px] border border-[#EAE8F2] bg-white/95 px-3 py-2.5 text-left shadow-[0_1px_3px_rgba(25,25,25,0.03)] transition-all hover:border-[#CFC4EE] hover:shadow-[0_4px_12px_rgba(124,58,237,0.08)] disabled:opacity-50"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span className="shrink-0">{item.icon}</span>
                  <span className="truncate text-[12px] font-medium text-[#191919]">
                    {item.label}
                  </span>
                </span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#6B6670] transition-transform group-hover:translate-x-0.5 group-hover:text-[#191919]" />
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="relative z-10 flex-1 overflow-y-auto p-3.5 space-y-2.5">
          {entries.map((m) => (
            <div
              key={m.id}
              className={`rounded-[10px] px-3 py-2 text-[12px] leading-snug ${
                m.role === "user"
                  ? "bg-[#F4F4F5] text-[#191919]"
                  : "bg-[#F5EDFC] border border-[#EADAF8] text-[#191919]"
              }`}
            >
              {m.text}
            </div>
          ))}
          {busy && (
            <div className="inline-flex items-center gap-1.5 rounded-[10px] bg-[#F5EDFC] border border-[#EADAF8] px-3 py-2 text-[11.5px] text-[#5B21B6]">
              <Loader2 className="h-3 w-3 animate-spin" />
              <span>Applying edit...</span>
            </div>
          )}
        </div>
      )}

      {/* Bottom Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const val = input.trim();
          if (!val) return;
          setInput("");
          void execute(val);
        }}
        className="relative z-10 p-3 pt-1.5"
      >
        <div className="rounded-[14px] border border-[#E6E2F0] bg-white p-3 shadow-[0_2px_10px_rgba(25,25,25,0.04)] focus-within:border-[#8B5CF6] focus-within:ring-2 focus-within:ring-[#8B5CF6]/15">
          <textarea
            rows={2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                const val = input.trim();
                if (!val) return;
                setInput("");
                void execute(val);
              }
            }}
            placeholder="Ask Formfield AI anything..."
            className="w-full resize-none bg-transparent text-[12.5px] text-[#191919] placeholder:text-[#8E8A96] focus:outline-none"
          />
          <div className="mt-2 flex items-center justify-between text-[#55525B]">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setInput("Expand this form to 8 questions")}
                aria-label="Insert sample prompt"
                className="rounded-md p-1 hover:bg-black/5 hover:text-[#191919]"
              >
                <Plus className="h-4 w-4" />
              </button>
              <span className="inline-flex rounded-md p-1 text-[#6B6670]">
                <Mic className="h-4 w-4" />
              </span>
              <span className="inline-flex rounded-md p-1 text-[#6B6670]">
                <AtSign className="h-4 w-4" />
              </span>
            </div>
            <button
              type="submit"
              disabled={!input.trim() || busy}
              aria-label="Send copilot command"
              className="inline-flex h-8 w-8 items-center justify-center rounded-[9px] bg-[#7C3AED] text-white shadow-xs transition-all hover:bg-[#6D28D9] active:scale-[0.97] disabled:opacity-45"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </form>
    </aside>
  );
}
