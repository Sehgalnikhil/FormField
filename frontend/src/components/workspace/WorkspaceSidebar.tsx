"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Plus,
  Search,
  Folder,
  ChevronDown,
  ChevronRight,
  Lock,
  Mic,
  Send,
  Sparkles,
} from "lucide-react";
import { ResponseUsageIndicator } from "./ResponseUsageIndicator";

interface WorkspaceSidebarProps {
  searchQuery: string;
  onSearchChange: (val: string) => void;
  workspaceName: string;
  workspaces?: string[];
  workspaceCounts?: Record<string, number>;
  onSelectWorkspace?: (name: string) => void;
  formCount: number;
  totalResponses: number;
  aiCollapsed: boolean;
  onExpandAi: () => void;
  onOpenCreateDialog?: () => void;
  onAddWorkspace: () => void;
  onUsageAction: () => void;
}

export function WorkspaceSidebar({
  searchQuery,
  onSearchChange,
  workspaceName,
  workspaces,
  workspaceCounts,
  onSelectWorkspace,
  formCount,
  totalResponses,
  aiCollapsed,
  onExpandAi,
  onAddWorkspace,
  onUsageAction,
}: WorkspaceSidebarProps) {
  const [privateOpen, setPrivateOpen] = useState(true);
  const wsList = workspaces && workspaces.length > 0 ? workspaces : [workspaceName];

  return (
    <aside
      aria-label="Workspace navigation"
      className="hidden sm:flex flex-col justify-between w-[230px] shrink-0 border-r border-[#E5E5E5] bg-white p-3.5"
    >
      <div className="space-y-3.5">
        {/* Full-width dark Create form button */}
        <Link
          href="/workspace/create"
          className="flex h-[36px] w-full items-center justify-center gap-1.5 rounded-[8px] bg-[#3C323F] px-3 text-[13.5px] font-semibold text-white transition-colors hover:bg-[#29252B] active:scale-[0.99]"
        >
          <Plus className="h-4 w-4" />
          <span>Create form</span>
        </Link>

        {/* Search control */}
        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#888888]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search"
            aria-label="Search forms"
            className="h-[34px] w-full rounded-[8px] border border-[#E5E5E5] bg-[#FAFAFA] pl-8 pr-2.5 text-[13px] text-[#29252B] placeholder:text-[#888888] focus:border-[#3C323F] focus:bg-white focus:outline-none"
          />
        </div>

        <hr className="border-[#E5E5E5]" />

        {/* Workspaces Section */}
        <div>
          <div className="flex items-center justify-between px-1 py-1 text-[12px] font-semibold text-[#555555]">
            <span className="flex items-center gap-1.5">
              <Folder className="h-3.5 w-3.5" />
              <span>Workspaces</span>
            </span>
            <button
              type="button"
              onClick={onAddWorkspace}
              aria-label="Add workspace"
              title="Add workspace (Demo)"
              className="rounded p-0.5 hover:bg-[#EBEBEB] hover:text-[#29252B]"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="mt-1">
            <button
              type="button"
              onClick={() => setPrivateOpen((o) => !o)}
              className="flex w-full items-center gap-1.5 px-1 py-1 text-[12px] font-medium text-[#666666] hover:text-[#29252B]"
            >
              {privateOpen ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" />
              )}
              <Lock className="h-3 w-3" />
              <span>Private</span>
            </button>

            {privateOpen && (
              <div className="mt-1 space-y-0.5 pl-2">
                {wsList.map((ws) => {
                  const active = ws === workspaceName;
                  const count = workspaceCounts?.[ws] ?? (active ? formCount : 0);
                  return (
                    <button
                      key={ws}
                      type="button"
                      onClick={() => onSelectWorkspace?.(ws)}
                      className={`flex w-full items-center justify-between rounded-[7px] px-2.5 py-1.5 text-[13px] transition-colors ${
                        active
                          ? "bg-[#EBEBEB] font-semibold text-[#191919]"
                          : "font-medium text-[#555555] hover:bg-[#F3F3F3]"
                      }`}
                    >
                      <span className="truncate">{ws}</span>
                      <span className="text-[12px] font-semibold text-[#555555] ml-2">
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Response Usage + Compact AI Composer when collapsed */}
      <div className="space-y-3">
        <ResponseUsageIndicator
          totalResponses={totalResponses}
          onAction={onUsageAction}
        />

        {aiCollapsed && (
          <button
            type="button"
            onClick={onExpandAi}
            aria-label="Expand Formfield AI panel"
            className="w-full rounded-[10px] border border-[#E6DAF5] bg-white p-2.5 text-left transition-colors hover:border-[#C8A8E9] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8F43EE]"
          >
            <div className="flex items-center gap-1.5 text-[12.5px] text-[#666666]">
              <Sparkles className="h-3.5 w-3.5 text-[#8F43EE] shrink-0" />
              <span className="truncate">Ask Formfield AI</span>
            </div>
            <div className="mt-2 flex items-center justify-between text-[#888888]">
              <Mic className="h-3.5 w-3.5" />
              <span className="inline-flex h-5 w-5 items-center justify-center rounded bg-[#F4EDFC] text-[#8F43EE]">
                <Send className="h-3 w-3" />
              </span>
            </div>
          </button>
        )}
      </div>
    </aside>
  );
}
