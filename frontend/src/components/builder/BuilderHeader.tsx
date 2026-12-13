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
  Sparkles,
  LayoutGrid,
  GitBranch,
  Share2,
  BarChart3,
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
    <header className="flex h-[54px] shrink-0 items-center justify-between border-b border-[#EAE8F2] bg-white px-4">
      {/* Left: Purple Formfield badge + Forms breadcrumb + editable form title + status pill */}
      <div className="flex items-center gap-2 min-w-0">
        <Link
          href="/workspace"
          onClick={(e) => {
            if (onNavigateWorkspace) {
              e.preventDefault();
              onNavigateWorkspace();
            }
          }}
          className="hidden sm:inline-flex items-center gap-2 mr-1 shrink-0 group"
        >
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-[8px] bg-gradient-to-br from-[#8B5CF6] to-[#6D28D9] text-white shadow-xs">
            <Sparkles className="h-3.5 w-3.5" />
          </span>
          <span className="text-[15px] font-bold tracking-[-0.02em] text-[#191919]">
            Formfield
          </span>
        </Link>

        <Link
          href="/workspace"
          onClick={(e) => {
            if (onNavigateWorkspace) {
              e.preventDefault();
              onNavigateWorkspace();
            }
          }}
          className="inline-flex items-center gap-1 rounded-[6px] px-1.5 py-1 text-[13px] font-medium text-[#6B6670] hover:bg-[#F5F3FF] hover:text-[#191919] transition-colors shrink-0"
        >
          <FileText className="h-3.5 w-3.5 sm:hidden" />
          <span>Forms</span>
        </Link>

        <ChevronRight className="h-3.5 w-3.5 text-[#9CA3AF] shrink-0" />

        <input
          type="text"
          value={title}
          onChange={(e) => onTitleChange(e.target.value)}
          aria-label="Form title"
          className="min-w-[90px] max-w-[170px] sm:max-w-[230px] truncate rounded-[6px] px-2 py-1 text-[14px] font-semibold tracking-[-0.015em] text-[#191919] hover:bg-[#F5F3FF] focus:bg-[#F5F3FF] focus:outline-none"
        />

        <span
          className={`hidden xl:inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold shrink-0 ${
            status === "published"
              ? "bg-[#ECFDF5] text-[#047857] border border-[#A7F3D0]"
              : "bg-[#F4F3F8] text-[#6B6670] border border-[#EAE8F2]"
          }`}
        >
          {status === "published" ? "Live" : "Draft"}
        </span>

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
            { id: "content", label: "Content", Icon: LayoutGrid },
            { id: "workflow", label: "Workflow", Icon: GitBranch },
            { id: "connect", label: "Connect", Icon: Sparkles },
          ] as const
        ).map(({ id, label, Icon }) => {
          const active = id === activeTab;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onTabChange(id)}
              className={`relative flex h-full items-center gap-1.5 px-3 text-[13.5px] transition-colors ${
                active
                  ? "font-semibold text-[#6D28D9]"
                  : "font-medium text-[#6B6670] hover:text-[#191919]"
              }`}
            >
              <span
                className={`inline-flex items-center gap-1.5 rounded-[8px] px-2.5 py-1 transition-colors ${
                  active ? "bg-[#F3EEFF]" : "hover:bg-[#F5F5F8]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </span>
              {active && (
                <span className="absolute bottom-0 left-3 right-3 h-[2.5px] rounded-full bg-[#6D28D9]" />
              )}
            </button>
          );
        })}
        {onShareClick && (
          <button
            type="button"
            onClick={onShareClick}
            className="relative flex h-full items-center gap-1.5 px-3 text-[13.5px] font-medium text-[#6B6670] hover:text-[#191919] transition-colors"
          >
            <Share2 className="h-3.5 w-3.5" />
            <span>Share</span>
          </button>
        )}
        {formId && (
          <Link
            href={`/results/${formId}`}
            className="relative flex h-full items-center gap-1.5 px-3 text-[13.5px] font-medium text-[#6B6670] hover:text-[#191919] transition-colors"
          >
            <BarChart3 className="h-3.5 w-3.5" />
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
          className={`inline-flex items-center gap-1.5 rounded-[9px] px-3 py-1.5 text-[12.5px] font-semibold transition-all active:scale-[0.98] ${
            status === "published"
              ? "border border-[#C6E3DF] bg-[#EFF8F7] text-[#1F7A70]"
              : "bg-[#6D28D9] text-white shadow-[0_2px_8px_rgba(109,40,217,0.28)] hover:bg-[#5B21B6]"
          }`}
        >
          <Globe className="h-3.5 w-3.5" />
          <span>{status === "published" ? "Published" : "Publish"}</span>
        </button>

        <button
          type="button"
          onClick={() => onOpenComingSoon("View plans (Demo)")}
          className="hidden sm:inline-flex items-center rounded-[9px] bg-[#F3EEFF] px-3 py-1.5 text-[12.5px] font-semibold text-[#6D28D9] hover:bg-[#EAE1FF] transition-colors"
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
