"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  Search,
  ListFilter,
  SlidersHorizontal,
  ChevronDown,
  UserPlus,
  Download,
  Upload,
} from "lucide-react";

export type ContactFilter = "all" | "manual" | "imported" | "form";

interface ContactsToolbarProps {
  searchQuery: string;
  onSearchChange: (val: string) => void;
  filter: ContactFilter;
  onFilterChange: (val: ContactFilter) => void;
  onOpenSettings: () => void;
  onAddContact: () => void;
  onImportContacts: () => void;
  onExportContacts?: () => void;
}

export function ContactsToolbar({
  searchQuery,
  onSearchChange,
  filter,
  onFilterChange,
  onOpenSettings,
  onAddContact,
  onImportContacts,
  onExportContacts,
}: ContactsToolbarProps) {
  const [filterOpen, setFilterOpen] = useState(false);
  const [actionsOpen, setActionsOpen] = useState(false);
  const filterRef = useRef<HTMLDivElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (filterRef.current && !filterRef.current.contains(e.target as Node)) {
        setFilterOpen(false);
      }
      if (actionsRef.current && !actionsRef.current.contains(e.target as Node)) {
        setActionsOpen(false);
      }
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 py-3">
      {/* Left: Search contacts + Filter */}
      <div className="flex items-center gap-2">
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#888888]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search contacts"
            aria-label="Search contacts"
            className="h-[30px] w-[185px] rounded-[7px] border border-[#E5E5E5] bg-white pl-7 pr-2.5 text-[12px] text-[#29252B] placeholder:text-[#888888] focus:border-[#3C323F] focus:outline-none"
          />
        </div>

        <div ref={filterRef} className="relative">
          <button
            type="button"
            onClick={() => setFilterOpen((o) => !o)}
            aria-expanded={filterOpen}
            className="inline-flex h-[30px] items-center gap-1.5 rounded-[7px] border border-[#E5E5E5] bg-white px-2.5 text-[12px] font-medium text-[#29252B] hover:bg-[#FAFAFA] transition-colors"
          >
            <ListFilter className="h-3.5 w-3.5 text-[#666666]" />
            <span>Filter</span>
          </button>

          {filterOpen && (
            <div className="absolute left-0 top-9 z-20 w-44 rounded-[8px] border border-[#E5E5E5] bg-white p-1 shadow-lg text-[12px]">
              {(
                [
                  { id: "all", label: "All contacts" },
                  { id: "manual", label: "Added manually" },
                  { id: "imported", label: "Imported CSV" },
                  { id: "form", label: "Form submissions" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    onFilterChange(opt.id);
                    setFilterOpen(false);
                  }}
                  className={`w-full rounded px-2.5 py-1.5 text-left hover:bg-[#F6F6F6] ${
                    filter === opt.id ? "font-semibold text-[#29252B]" : "text-[#666666]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right: Sliders icon button + Dark plum Actions dropdown */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Table settings"
          className="inline-flex h-[30px] w-[30px] items-center justify-center rounded-[7px] border border-[#E5E5E5] bg-white text-[#666666] hover:bg-[#FAFAFA] hover:text-[#29252B] transition-colors"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
        </button>

        <div ref={actionsRef} className="relative">
          <button
            type="button"
            onClick={() => setActionsOpen((o) => !o)}
            aria-expanded={actionsOpen}
            className="inline-flex h-[30px] items-center gap-1.5 rounded-[7px] bg-[#3C323F] px-3 text-[12px] font-medium text-white hover:bg-[#29252B] transition-colors"
          >
            <span>Actions</span>
            <ChevronDown className="h-3.5 w-3.5" />
          </button>

          {actionsOpen && (
            <div className="absolute right-0 top-9 z-20 w-44 rounded-[8px] border border-[#E5E5E5] bg-white p-1 shadow-lg text-[12px] text-[#29252B]">
              <button
                type="button"
                onClick={() => {
                  setActionsOpen(false);
                  onAddContact();
                }}
                className="flex w-full items-center gap-2 rounded px-2.5 py-1.5 text-left hover:bg-[#F6F6F6]"
              >
                <UserPlus className="h-3.5 w-3.5 text-[#666666]" />
                <span>Add contact</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setActionsOpen(false);
                  onImportContacts();
                }}
                className="flex w-full items-center gap-2 rounded px-2.5 py-1.5 text-left hover:bg-[#F6F6F6]"
              >
                <Upload className="h-3.5 w-3.5 text-[#666666]" />
                <span>Import CSV</span>
              </button>
              {onExportContacts && (
                <button
                  type="button"
                  onClick={() => {
                    setActionsOpen(false);
                    onExportContacts();
                  }}
                  className="flex w-full items-center gap-2 rounded px-2.5 py-1.5 text-left hover:bg-[#F6F6F6]"
                >
                  <Download className="h-3.5 w-3.5 text-[#666666]" />
                  <span>Export CSV</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
