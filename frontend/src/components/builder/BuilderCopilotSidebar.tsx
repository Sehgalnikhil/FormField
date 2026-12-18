"use client";

import React, { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  AtSign,
  FileText,
  FlaskConical,
  Mic,
  MicOff,
  MoreHorizontal,
  PanelLeftClose,
  Plus,
  RotateCcw,
  Send,
  Sparkles,
  Upload,
  Wand2,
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
    label: "Add a file upload question",
    command: "Add a file upload question",
    icon: <Upload className="h-4 w-4 text-[#7C3AED]" />,
  },
  {
    label: "Expand this form to 8 questions",
    icon: <FlaskConical className="h-4 w-4 text-[#7C3AED]" />,
  },
];

const INLINE_SUGGESTIONS = [
  "Add descriptions",
  "Switch to dark plum",
  "Spanish",
  "Add Contact Info",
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
  const [menuOpen, setMenuOpen] = useState(false);
  const [listening, setListening] = useState(false);
  const [showChips, setShowChips] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [entries.length, busy]);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  if (!open) return null;

  const execute = async (cmd: string) => {
    const clean = cmd.trim();
    if (!clean || busy) return;
    setBusy(true);
    setShowChips(false);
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
      setInput((prev) => prev || "Add a 5-star rating question");
      return;
    }
    const rec = new Rec();
    rec.lang = "en-US";
    rec.interimResults = false;
    setListening(true);
    rec.onresult = (ev) => {
      const transcript = ev.results[0]?.[0]?.transcript;
      if (transcript) setInput((p) => (p ? `${p} ${transcript}` : transcript));
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    rec.start();
  };

  return (
    <motion.aside
      initial={prefersReducedMotion ? false : { opacity: 0, x: -12 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      aria-label="Formfield AI Copilot"
      className="relative hidden xl:flex flex-col justify-between w-[282px] shrink-0 h-full rounded-[16px] border border-[#EAE8F2] bg-white overflow-hidden shadow-[0_4px_24px_rgba(124,58,237,0.06)]"
    >
      {/* Animated Soft Lavender Ambient Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[56%] overflow-hidden"
      >
        <motion.div
          animate={
            prefersReducedMotion
              ? undefined
              : { scale: [1, 1.12, 1], x: [0, 8, 0], y: [0, -6, 0] }
          }
          transition={{ repeat: Infinity, duration: 8, ease: "easeInOut" }}
          className="absolute -bottom-12 -left-10 h-60 w-60 rounded-full bg-[#EFE7FF]/75 blur-3xl"
        />
        <motion.div
          animate={
            prefersReducedMotion
              ? undefined
              : { scale: [1, 1.08, 1], x: [0, -10, 0], y: [0, 6, 0] }
          }
          transition={{ repeat: Infinity, duration: 10, ease: "easeInOut" }}
          className="absolute bottom-16 -right-10 h-52 w-52 rounded-full bg-[#F5EBFF]/80 blur-3xl"
        />
      </div>

      {/* Header */}
      <div className="relative z-20 flex items-center justify-between px-4 py-3 border-b border-[#F1EFF7] bg-white/90 backdrop-blur-xs">
        <div className="flex items-center gap-2">
          <motion.span
            animate={
              prefersReducedMotion
                ? undefined
                : busy
                ? { rotate: 360 }
                : { scale: [1, 1.1, 1] }
            }
            transition={
              busy
                ? { repeat: Infinity, duration: 1.4, ease: "linear" }
                : { repeat: Infinity, duration: 3, ease: "easeInOut" }
            }
            className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-[#F5EEFD] text-[#7C3AED]"
          >
            <Sparkles className="h-3.5 w-3.5" />
          </motion.span>
          <span className="text-[13.5px] font-semibold tracking-[-0.01em] text-[#191919]">
            Formfield AI
          </span>
        </div>
        <div className="relative flex items-center gap-1" ref={menuRef}>
          {entries.length > 0 && (
            <button
              type="button"
              onClick={() => setEntries([])}
              title="Reset chat"
              aria-label="Reset copilot chat"
              className="rounded-md p-1 text-[#666666] hover:bg-[#F5F5F7] hover:text-[#191919] transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="More AI actions"
            className="rounded-md p-1 text-[#666666] hover:bg-[#F5F5F7] hover:text-[#191919] transition-colors"
          >
            <MoreHorizontal className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onCollapse}
            aria-label="Collapse Formfield AI"
            className="rounded-md p-1 text-[#666666] hover:bg-[#F5F5F7] hover:text-[#191919] transition-colors"
          >
            <PanelLeftClose className="h-4 w-4" />
          </button>

          <AnimatePresence>
            {menuOpen && (
              <motion.div
                initial={prefersReducedMotion ? false : { opacity: 0, y: -4, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -4, scale: 0.96 }}
                transition={{ duration: 0.14 }}
                className="absolute right-0 top-8 z-30 w-48 rounded-xl border border-[#EAE8F2] bg-white p-1.5 shadow-xl text-left"
              >
                {[
                  { label: "Make all required", cmd: "Make all questions required" },
                  { label: "Add descriptions", cmd: "Add helpful descriptions" },
                  { label: "Apply dark plum theme", cmd: "Switch to dark plum" },
                  { label: "Add file upload", cmd: "Add a file upload question" },
                ].map((opt) => (
                  <button
                    key={opt.label}
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      void execute(opt.cmd);
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-[12px] text-[#191919] hover:bg-[#F5EEFD] hover:text-[#6D28D9] transition-colors"
                  >
                    <Wand2 className="h-3 w-3 shrink-0" />
                    <span className="truncate">{opt.label}</span>
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Empty Hero OR Live Feed */}
      {entries.length === 0 ? (
        <div className="relative z-10 flex-1 overflow-y-auto flex flex-col items-center justify-center px-4 py-4 text-center">
          <div className="relative flex items-center justify-center">
            <motion.span
              aria-hidden="true"
              animate={
                prefersReducedMotion
                  ? undefined
                  : { scale: [1, 1.2, 1], opacity: [0.35, 0.12, 0.35] }
              }
              transition={{ repeat: Infinity, duration: 3.4, ease: "easeInOut" }}
              className="absolute h-[104px] w-[104px] rounded-full bg-[#A855F7]/25 blur-md"
            />
            <motion.div
              aria-hidden="true"
              animate={
                prefersReducedMotion ? undefined : { scale: [1, 1.045, 1], rotate: [0, 6, 0] }
              }
              transition={{ repeat: Infinity, duration: 4.5, ease: "easeInOut" }}
              className="relative flex h-[84px] w-[84px] shrink-0 items-center justify-center rounded-full shadow-[0_14px_34px_rgba(124,58,237,0.28)]"
              style={{
                background:
                  "radial-gradient(circle at 42% 38%, #6D28D9 0%, #9333EA 36%, #DDD6FE 74%, #FFFFFF 100%)",
              }}
            >
              <span className="absolute inset-[5px] rounded-full border border-white/60" />
              <Sparkles className="h-6 w-6 text-white/90 drop-shadow-xs" />
            </motion.div>
          </div>

          <h2 className="mt-4 text-[19px] font-bold tracking-[-0.025em] leading-[1.2] text-[#191919]">
            Build forms faster
            <br />
            with Formfield AI
          </h2>
          <p className="mt-2 max-w-[225px] text-[12px] leading-[1.45] text-[#6B6670]">
            Ask Formfield AI to edit this form live — add questions, upload fields,
            themes, or language.
          </p>

          <div className="mt-4 w-full space-y-2">
            {QUICK_COMMANDS.map((item, idx) => (
              <motion.button
                key={item.label}
                type="button"
                disabled={busy}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.05, duration: 0.22 }}
                whileHover={prefersReducedMotion ? undefined : { y: -1.5 }}
                whileTap={prefersReducedMotion ? undefined : { scale: 0.985 }}
                onClick={() => void execute(item.command || item.label)}
                className="group flex w-full items-center justify-between gap-2 rounded-[11px] border border-[#EAE8F2] bg-white/95 px-3 py-2.5 text-left shadow-[0_1px_3px_rgba(25,25,25,0.03)] transition-colors hover:border-[#CFC4EE] hover:shadow-[0_4px_12px_rgba(124,58,237,0.09)] disabled:opacity-50"
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span className="shrink-0">{item.icon}</span>
                  <span className="truncate text-[12px] font-medium text-[#191919]">
                    {item.label}
                  </span>
                </span>
                <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#6B6670] transition-transform group-hover:translate-x-0.5 group-hover:text-[#7C3AED]" />
              </motion.button>
            ))}
          </div>
        </div>
      ) : (
        <div className="relative z-10 flex-1 overflow-y-auto p-3.5 space-y-2.5">
          <AnimatePresence initial={false}>
            {entries.map((m) => (
              <motion.div
                key={m.id}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 8, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className={`rounded-[11px] px-3 py-2 text-[12px] leading-snug ${
                  m.role === "user"
                    ? "bg-[#F4F4F5] text-[#191919] ml-4"
                    : "bg-[#F5EDFC] border border-[#EADAF8] text-[#191919] mr-2 shadow-2xs"
                }`}
              >
                {m.text}
              </motion.div>
            ))}
          </AnimatePresence>
          {busy && (
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-2 rounded-[11px] bg-[#F5EDFC] border border-[#EADAF8] px-3 py-2 text-[11.5px] font-medium text-[#5B21B6]"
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
              <span>Applying edit...</span>
            </motion.div>
          )}
          <div ref={bottomRef} />
        </div>
      )}

      {/* Quick Chips Popover */}
      <AnimatePresence>
        {showChips && (
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            className="relative z-20 mx-3 mb-1 flex flex-wrap gap-1.5"
          >
            {INLINE_SUGGESTIONS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => void execute(chip)}
                className="rounded-full border border-[#DDD6FE] bg-[#FAF8FF] px-2.5 py-1 text-[11px] font-medium text-[#6D28D9] hover:bg-[#F3EEFF] transition-colors"
              >
                {chip}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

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
        <div className="rounded-[14px] border border-[#E6E2F0] bg-white p-3 shadow-[0_2px_10px_rgba(25,25,25,0.04)] focus-within:border-[#8B5CF6] focus-within:ring-2 focus-within:ring-[#8B5CF6]/15 transition-all">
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
            placeholder={listening ? "Listening..." : "Ask Formfield AI anything..."}
            className="w-full resize-none bg-transparent text-[12.5px] text-[#191919] placeholder:text-[#8E8A96] focus:outline-none"
          />
          <div className="mt-2 flex items-center justify-between text-[#55525B]">
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setShowChips((v) => !v)}
                aria-label="Toggle quick AI commands"
                title="Quick AI commands"
                className={`rounded-md p-1 transition-colors ${
                  showChips
                    ? "bg-[#F5EEFD] text-[#7C3AED]"
                    : "hover:bg-black/5 hover:text-[#191919]"
                }`}
              >
                <Plus className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleVoiceInput}
                aria-label="Voice dictate command"
                title="Voice input"
                className={`rounded-md p-1 transition-colors ${
                  listening
                    ? "bg-rose-50 text-rose-600 animate-pulse"
                    : "text-[#6B6670] hover:bg-black/5 hover:text-[#191919]"
                }`}
              >
                {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </button>
              <button
                type="button"
                onClick={() => setInput((p) => (p ? `${p} @` : "Translate to Spanish"))}
                aria-label="Insert command hint"
                title="Insert command hint"
                className="rounded-md p-1 text-[#6B6670] hover:bg-black/5 hover:text-[#191919] transition-colors"
              >
                <AtSign className="h-4 w-4" />
              </button>
            </div>
            <motion.button
              type="submit"
              disabled={!input.trim() || busy}
              whileTap={prefersReducedMotion ? undefined : { scale: 0.94 }}
              aria-label="Send copilot command"
              className="inline-flex h-8 w-8 items-center justify-center rounded-[9px] bg-[#7C3AED] text-white shadow-xs transition-all hover:bg-[#6D28D9] disabled:opacity-45"
            >
              <Send className="h-3.5 w-3.5" />
            </motion.button>
          </div>
        </div>
      </form>
    </motion.aside>
  );
}
