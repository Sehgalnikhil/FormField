"use client";

import React from "react";
import Link from "next/link";
import {
  FileText,
  ChevronRight,
  HelpCircle,
  Globe,
  ExternalLink,
  Check,
  Loader2,
} from "lucide-react";
import { DemoSession } from "@/lib/auth";
import { ThemeModeToggle } from "../ThemeModeToggle";

export type BuilderTopTab = "content" | "workflow" | "connect";

interface BuilderHeaderProps {
  formId?: string;
  title: string;
  onTitleChange: (title: string) => void;
  activeTab: BuilderTopTab;
  onTabChange: (tab: BuilderTopTab) => void;
  status: "draft" | "published";
  slug: string;
  saving: boolean;
  saveState?: "idle" | "dirty" | "saving" | "saved" | "failed";
  savedAt: string | null;
  onRetrySave?: () => void;
  onNavigateWorkspace?: () => void;
  onPublishToggle: () => void;
  onShareClick?: () => void;
  onOpenComingSoon: (label: string) => void;
  session: DemoSession | null;
}

export function BuilderHeader({
  formId,
  title,
  onTitleChange,
  activeTab,
  onTabChange,
  status,
  slug,
  saving,
  saveState = "idle",
  savedAt,
  onRetrySave,
  onNavigateWorkspace,
  onPublishToggle,
  onShareClick,
  onOpenComingSoon,
  session,
}: BuilderHeaderProps) {
  const initial = (session?.name || "Demo Creator").charAt(0).toUpperCase();

  return (
    <header className="flex h-[50px] shrink-0 items-center justify-between border-b border-[#E5E5E5] bg-white px-4">
      {/* Left: Forms icon + Forms breadcrumb + chevron + editable form title */}
      <div className="flex items-center gap-2 min-w-0">
        <Link
          href="/workspace"
          onClick={(e) => {
            if (onNavigateWorkspace) {
              e.preventDefault();
              onNavigateWorkspace();
            }
          }}
          className="inline-flex items-center gap-1.5 rounded-[6px] px-1.5 py-1 text-[13.5px] font-medium text-[#666666] hover:bg-[#F6F6F6] hover:text-[#29252B] transition-colors shrink-0"
        >
          <FileText className="h-3.5 w-3.5" />
          <span>Forms</span>
        </Link>

        <ChevronRight className="h-3.5 w-3.5 text-[#999999] shrink-0" />

        <input
          type="text"
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          aria-label="Form title"
          className="min-w-[100px] max-w-[190px] sm:max-w-[260px] truncate rounded-[6px] px-2 py-1 text-[14.5px] font-semibold tracking-[-0.015em] text-[#29252B] hover:bg-[#F6F6F6] focus:bg-[#F6F6F6] focus:outline-none"
        />

        <span className="hidden lg:inline-flex items-center gap-1 text-[11px] text-[#888888] ml-1 shrink-0">
          {saving || saveState === "saving" ? (
            <>
              <Loader2 className="h-3 w-3 animate-spin" />
              <span>Saving...</span>
            </>
          ) : saveState === "failed" ? (
            <button
              type="button"
              onClick={onRetrySave}
              className="text-rose-600 font-medium hover:underline"
            >
              Save failed · Retry
            </button>
          ) : saveState === "dirty" ? (
            <span className="text-[#888888]">Unsaved changes</span>
          ) : saveState === "saved" || savedAt ? (
            <>
              <Check className="h-3 w-3 text-[#1F7A70]" />
              <span>Saved</span>
            </>
          ) : null}
        </span>
      </div>

      {/* Center: Content / Workflow / Connect with top-edge active indicator */}
      <nav
        aria-label="Editor sections"
        className="hidden md:flex h-full items-center gap-1"
      >
        {(
          [
            { id: "content", label: "Content" },
            { id: "workflow", label: "Workflow" },
            { id: "connect", label: "Connect" },
          ] as const
        ).map((tab) => {
          const active = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              className={`relative flex h-full items-center px-3.5 text-[13.5px] transition-colors ${
                active
                  ? "font-semibold text-[#29252B]"
                  : "font-medium text-[#666666] hover:text-[#29252B]"
              }`}
            >
              {active && (
                <span className="absolute top-0 left-2 right-2 h-[2px] bg-[#29252B]" />
              )}
              <span>{tab.label}</span>
            </button>
          );
        })}
        {onShareClick && (
          <button
            type="button"
            onClick={onShareClick}
            className="relative flex h-full items-center px-3.5 text-[13.5px] font-medium text-[#666666] hover:text-[#29252B] transition-colors"
          >
            <span>Share</span>
          </button>
        )}
        {formId && (
          <Link
            href={`/results/${formId}`}
            className="relative flex h-full items-center px-3.5 text-[13.5px] font-medium text-[#666666] hover:text-[#29252B] transition-colors"
          >
            <span>Results</span>
          </Link>
        )}
      </nav>

      {/* Right: Publish / Open + View plans (dark teal) + Help + Avatar */}
      <div className="flex items-center gap-2 shrink-0">
        {onShareClick ? (
          <button
            type="button"
            onClick={onShareClick}
            title="Share unique form link"
            className="hidden sm:inline-flex items-center gap-1 rounded-[7px] border border-[#E5E5E5] bg-white px-2.5 py-1 text-[12px] font-medium text-[#29252B] hover:bg-[#F6F6F6] transition-colors"
          >
            <ExternalLink className="h-3 w-3" />
            <span>Share</span>
          </button>
        ) : (
          <Link
            href={`/f/${slug}`}
            target="_blank"
            title="Open live respondent form"
            className="hidden sm:inline-flex items-center gap-1 rounded-[7px] border border-[#E5E5E5] bg-white px-2.5 py-1 text-[12px] font-medium text-[#29252B] hover:bg-[#F6F6F6] transition-colors"
          >
            <ExternalLink className="h-3 w-3" />
            <span>Share</span>
          </Link>
        )}

        <button
          type="button"
          onClick={onPublishToggle}
          className={`inline-flex items-center gap-1 rounded-[7px] px-2.5 py-1 text-[12px] font-medium transition-colors ${
            status === "published"
              ? "border border-[#C6E3DF] bg-[#EFF8F7] text-[#1F7A70]"
              : "bg-[#3C323F] text-white hover:bg-[#29252B]"
          }`}
        >
          <Globe className="h-3 w-3" />
          <span>{status === "published" ? "Published" : "Publish"}</span>
        </button>

        <button
          type="button"
          onClick={() => onOpenComingSoon("View plans (Demo)")}
          className="hidden sm:inline-flex items-center rounded-[7px] bg-[#0B6E5B] px-3 py-1 text-[12px] font-medium text-white hover:bg-[#095C4C] transition-colors"
        >
          View plans
        </button>

        <ThemeModeToggle />

        <button
          type="button"
          onClick={() => onOpenComingSoon("Editor Help")}
          aria-label="Help"
          className="rounded-md p-1 text-[#666666] hover:bg-[#F6F6F6]"
        >
          <HelpCircle className="h-4 w-4" />
        </button>

        <Link
          href="/workspace"
          title={session?.name || "Demo Creator"}
          className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#FDE2E4] text-[11px] font-semibold text-[#7A2E3A]"
        >
          {initial}
        </Link>
      </div>
    </header>
  );
}
