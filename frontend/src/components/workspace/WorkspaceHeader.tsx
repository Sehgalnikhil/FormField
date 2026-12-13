"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  MoreHorizontal,
  UserPlus,
  Sparkles,
  ChevronDown,
  Calendar,
  List,
  LayoutGrid,
  Plus,
} from "lucide-react";

export type SortKey = "updated" | "created" | "name";
export type ViewMode = "list" | "grid";

interface WorkspaceHeaderProps {
  workspaceName: string;
  onRenameWorkspace: (name: string) => void;
  onInvite: () => void;
  sortBy: SortKey;
  onSortChange: (sort: SortKey) => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  onMobileCreate: () => void;
}

export function WorkspaceHeader({
  workspaceName,
  onRenameWorkspace,
  onInvite,
  sortBy,
  onSortChange,
  viewMode,
  onViewModeChange,
  onMobileCreate,
}: WorkspaceHeaderProps) {
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState(workspaceName);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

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

  const commitRename = () => {
    if (draftName.trim()) {
      onRenameWorkspace(draftName.trim());
    } else {
      setDraftName(workspaceName);
    }
    setEditing(false);
  };

  return (
    <div className="border-b border-[#E5E5E5] min-h-[78px] flex items-center mb-5">
      <div className="w-full flex flex-wrap items-center justify-between gap-3 py-3">
        {/* Left: Regular-weight workspace heading, 3-dot, Invite, small teal accent icon */}
        <div className="flex items-center gap-2.5">
          {editing ? (
            <input
              type="text"
              value={draftName}
              onChange={(e) => setDraftName(e.target.value)}
              onBlur={commitRename}
              onKeyDown={(e) => {
                if (e.key === "Enter") commitRename();
                if (e.key === "Escape") {
                  setDraftName(workspaceName);
                  setEditing(false);
                }
              }}
              autoFocus
              className="rounded border border-[#3C323F] bg-white px-2 py-0.5 text-[24px] font-semibold tracking-[-0.025em] text-[#191919] focus:outline-none"
            />
          ) : (
            <h1 className="text-[24px] font-semibold tracking-[-0.025em] text-[#191919]">
              {workspaceName}
            </h1>
          )}

          <div ref={menuRef} className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-label="Workspace options"
              className="rounded-md p-1 text-[#666666] hover:bg-[#EBEBEB] hover:text-[#29252B]"
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>
            {menuOpen && (
              <div className="absolute left-0 top-7 z-20 w-44 rounded-[8px] border border-[#E5E5E5] bg-white p-1 shadow-lg text-[13px]">
                <button
                  type="button"
                  onClick={() => {
                    setDraftName(workspaceName);
                    setEditing(true);
                    setMenuOpen(false);
                  }}
                  className="w-full rounded px-2.5 py-1.5 text-left hover:bg-[#F6F6F6]"
                >
                  Rename workspace
                </button>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={onInvite}
            className="inline-flex items-center gap-1.5 rounded-[7px] border border-[#E5E5E5] bg-white px-3 py-1.5 text-[13px] font-normal text-[#29252B] hover:bg-[#FAFAFA] transition-colors"
          >
            <UserPlus className="h-3.5 w-3.5 text-[#666666]" />
            <span>Invite</span>
          </button>

          <span
            className="hidden sm:inline-flex h-7 w-7 items-center justify-center rounded-[7px] bg-[#E5F4F2] text-[#1F7A70]"
            title="Workspace tools"
          >
            <Sparkles className="h-3.5 w-3.5" />
          </span>
        </div>

        {/* Right: Date created with Calendar icon + List (icon+text) & Grid (icon+text) */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onMobileCreate}
            className="sm:hidden inline-flex items-center gap-1 rounded-[7px] bg-[#3C323F] px-2.5 py-1.5 text-[12px] font-medium text-white"
          >
            <Plus className="h-3.5 w-3.5" /> Create
          </button>

          <div className="relative flex items-center">
            <Calendar className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#666666]" />
            <select
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value as SortKey)}
              aria-label="Sort forms"
              className="appearance-none h-[32px] rounded-[7px] border border-[#E5E5E5] bg-white pl-8 pr-7 text-[13px] font-normal text-[#29252B] hover:bg-[#FAFAFA] focus:outline-none cursor-pointer"
            >
              <option value="created">Date created</option>
              <option value="updated">Date updated</option>
              <option value="name">Form name</option>
            </select>
            <ChevronDown className="pointer-events-none absolute right-2 h-3.5 w-3.5 text-[#666666]" />
          </div>

          <div
            role="group"
            aria-label="View mode"
            className="inline-flex h-[32px] rounded-[7px] border border-[#E5E5E5] bg-white p-0.5"
          >
            <button
              type="button"
              onClick={() => onViewModeChange("list")}
              aria-pressed={viewMode === "list"}
              className={`inline-flex items-center gap-1.5 rounded-[5px] px-2.5 text-[12.5px] transition-colors ${
                viewMode === "list"
                  ? "bg-[#EBEBEB] font-medium text-[#29252B]"
                  : "text-[#666666] hover:text-[#29252B]"
              }`}
            >
              <List className="h-3.5 w-3.5" />
              <span>List</span>
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange("grid")}
              aria-pressed={viewMode === "grid"}
              className={`inline-flex items-center gap-1.5 rounded-[5px] px-2.5 text-[12.5px] transition-colors ${
                viewMode === "grid"
                  ? "bg-[#EBEBEB] font-medium text-[#29252B]"
                  : "text-[#666666] hover:text-[#29252B]"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>Grid</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
