"use client";

import React, { useState, useRef, useEffect } from "react";
import { Globe, ChevronDown, Check } from "lucide-react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";

export type SupportedLanguage = "en" | "es" | "fr" | "de";

const LANGUAGES: { code: SupportedLanguage; label: string }[] = [
  { code: "en", label: "English" },
  { code: "es", label: "Español" },
  { code: "fr", label: "Français" },
  { code: "de", label: "Deutsch" },
];

interface LanguageSelectorProps {
  value: SupportedLanguage;
  onChange: (lang: SupportedLanguage) => void;
}

export function LanguageSelector({ value, onChange }: LanguageSelectorProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const prefersReducedMotion = useReducedMotion();

  const current = LANGUAGES.find((l) => l.code === value) || LANGUAGES[0];

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div ref={containerRef} className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="inline-flex items-center gap-2 rounded-[6px] border border-[#E2E0E5] bg-white px-3 py-1.5 text-[13px] font-normal text-[#29222B] transition-colors hover:bg-[#FAF9FB] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8F43EE]"
      >
        <Globe className="h-3.5 w-3.5 text-[#5E5460]" aria-hidden="true" />
        <span>{current.label}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 text-[#5E5460] transition-transform duration-200 ${
            open ? "rotate-180" : ""
          }`}
          aria-hidden="true"
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.ul
            role="listbox"
            aria-label="Select language"
            initial={prefersReducedMotion ? false : { opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
            className="absolute left-0 mt-1.5 w-36 rounded-[8px] border border-[#E2E0E5] bg-white py-1 shadow-lg z-30"
          >
            {LANGUAGES.map((lang) => {
              const selected = lang.code === value;
              return (
                <li key={lang.code}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={selected}
                    onClick={() => {
                      onChange(lang.code);
                      setOpen(false);
                    }}
                    className={`flex w-full items-center justify-between px-3 py-2 text-left text-[13px] transition-colors hover:bg-[#FAF9FB] ${
                      selected
                        ? "font-semibold text-[#29222B]"
                        : "text-[#5E5460]"
                    }`}
                  >
                    <span>{lang.label}</span>
                    {selected && <Check className="h-3.5 w-3.5 text-[#8F43EE]" />}
                  </button>
                </li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
