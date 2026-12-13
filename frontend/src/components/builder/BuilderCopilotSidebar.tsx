"use client";

import React, { useState } from "react";
import { Sparkles, PanelLeftClose, Send, Loader2, Mic } from "lucide-react";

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
  "Make all questions required",
  "Add a Net Promoter Score question at the end",
  "Expand this form to 8 questions",
];

export function BuilderCopilotSidebar({
  open,
  onCollapse,
  onRunCommand,
}: BuilderCopilotSidebarProps) {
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
      className="hidden xl:flex flex-col justify-between w-[256px] shrink-0 h-full rounded-[12px] border border-[#E6DAF5] bg-white overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-[#F2ECF9]">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#8F43EE]" />
          <span className="text-[13.5px] font-medium text-[#29252B]">
            Formfield AI
          </span>
        </div>
        <button
          type="button"
          onClick={onCollapse}
          aria-label="Collapse Formfield AI"
          className="rounded-[6px] p-1 text-[#666666] hover:bg-[#F5F5F7] hover:text-[#29252B]"
        >
          <PanelLeftClose className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Quick Prompts & Live Feed */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5">
        <p className="text-[12px] leading-[1.45] text-[#666666]">
          Ask Formfield AI to edit this form live — add questions, rewrite
          copy, or adjust settings.
        </p>

        <div className="space-y-2 pt-1">
          {QUICK_COMMANDS.map((cmd) => (
            <button
              key={cmd}
              type="button"
              disabled={busy}
              onClick={() => void execute(cmd)}
              className="w-full rounded-[9px] border border-[#E5E5E5] bg-white px-3 py-2 text-left text-[12px] text-[#29252B] hover:border-[#CBB4EA] hover:bg-[#FAF6FE] transition-colors disabled:opacity-50"
            >
              {cmd}
            </button>
          ))}
        </div>

        {entries.length > 0 && (
          <div className="pt-2 space-y-2">
            {entries.map((m) => (
              <div
                key={m.id}
                className={`rounded-[9px] px-2.5 py-2 text-[12px] leading-snug ${
                  m.role === "user"
                    ? "bg-[#F4F4F5] text-[#29252B]"
                    : "bg-[#F5EDFC] border border-[#EADAF8] text-[#29252B]"
                }`}
              >
                {m.text}
              </div>
            ))}
            {busy && (
              <div className="inline-flex items-center gap-1.5 rounded-[9px] bg-[#F5EDFC] px-2.5 py-1.5 text-[11.5px] text-[#5B21B6]">
                <Loader2 className="h-3 w-3 animate-spin" />
                <span>Applying edit...</span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const val = input.trim();
          if (!val) return;
          setInput("");
          void execute(val);
        }}
        className="p-2.5 border-t border-[#F2ECF9]"
      >
        <div className="rounded-[10px] border border-[#E2D4F4] bg-white p-2 focus-within:border-[#8F43EE] focus-within:ring-2 focus-within:ring-[#F4EDFC]">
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
            placeholder="Ask Formfield AI"
            className="w-full resize-none bg-transparent text-[12.5px] text-[#29252B] placeholder:text-[#8E8A94] focus:outline-none"
          />
          <div className="mt-1 flex items-center justify-between">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded text-[#888888]">
              <Mic className="h-3.5 w-3.5" />
            </span>
            <button
              type="submit"
              disabled={!input.trim() || busy}
              aria-label="Send copilot command"
              className="inline-flex h-6 w-6 items-center justify-center rounded-[6px] bg-[#3B323F] text-white disabled:bg-[#E5E5E5] disabled:text-[#999999]"
            >
              <Send className="h-3 w-3" />
            </button>
          </div>
        </div>
      </form>
    </aside>
  );
}
