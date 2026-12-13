"use client";

import React, { useState } from "react";
import {
  Plus,
  Palette,
  Monitor,
  Smartphone,
  Play,
  Accessibility,
  Globe,
  Settings,
  Users,
  PanelRight,
  Undo2,
  History,
} from "lucide-react";
import { QuestionType } from "@/lib/api";
import { AddContentMenu } from "./AddContentMenu";
import { SyncToContactsPopover } from "./SyncToContactsPopover";

interface EditorToolbarProps {
  device: "desktop" | "mobile";
  onDeviceChange: (device: "desktop" | "mobile") => void;
  rightSidebarOpen: boolean;
  contactsSynced?: boolean;
  canUndo?: boolean;
  onUndo?: () => void;
  onToggleRightSidebar: () => void;
  onAddQuestion: (type: QuestionType, variant?: string) => void;
  onOpenAddModal?: () => void;
  onOpenDesign: () => void;
  onOpenPreview: () => void;
  onOpenAccessibility: () => void;
  onOpenVersionHistory?: () => void;
  onOpenLanguage: () => void;
  onOpenSettings: () => void;
  onOpenContactsSync?: () => void;
}

export function EditorToolbar({
  device,
  onDeviceChange,
  rightSidebarOpen,
  contactsSynced = false,
  canUndo = false,
  onUndo,
  onToggleRightSidebar,
  onAddQuestion,
  onOpenAddModal,
  onOpenDesign,
  onOpenPreview,
  onOpenAccessibility,
  onOpenVersionHistory,
  onOpenLanguage,
  onOpenSettings,
  onOpenContactsSync,
}: EditorToolbarProps) {
  const [addOpen, setAddOpen] = useState(false);
  const [syncOpen, setSyncOpen] = useState(false);

  return (
    <div className="mx-auto flex h-[43px] w-full max-w-[1014px] shrink-0 items-center justify-between gap-2 rounded-[12px] bg-[#F6F6F6] px-2.5">
      {/* Left-aligned controls */}
      <div className="flex items-center gap-1.5">
        <div className="relative">
          <button
            type="button"
            onClick={() => {
              if (onOpenAddModal) {
                onOpenAddModal();
              } else {
                setAddOpen((o) => !o);
              }
            }}
            className="inline-flex h-[32px] items-center gap-1.5 rounded-[9px] bg-[#6D28D9] px-3.5 text-[13px] font-semibold text-white shadow-[0_2px_8px_rgba(109,40,217,0.24)] hover:bg-[#5B21B6] transition-all active:scale-[0.98]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add content</span>
          </button>
          {!onOpenAddModal && (
            <AddContentMenu
              open={addOpen}
              onClose={() => setAddOpen(false)}
              onSelectType={onAddQuestion}
            />
          )}
        </div>

        <button
          type="button"
          onClick={onOpenDesign}
          className="inline-flex h-[31px] items-center gap-1.5 rounded-[8px] px-2.5 text-[13px] font-normal text-[#29252B] hover:bg-[#EBEBEB] transition-colors"
        >
          <Palette className="h-3.5 w-3.5 text-[#666666]" />
          <span>Design</span>
        </button>

        {onUndo && (
          <button
            type="button"
            disabled={!canUndo}
            onClick={onUndo}
            title="Undo last edit (Cmd/Ctrl + Z)"
            aria-label="Undo"
            className="inline-flex h-[30px] w-[30px] items-center justify-center rounded-[7px] text-[#666666] hover:bg-[#EBEBEB] hover:text-[#29252B] disabled:opacity-35 transition-colors"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
        )}

        <span className="mx-1 h-4 w-px bg-[#E5E5E5]" />

        <div className="relative group/dev">
          <button
            type="button"
            onClick={() =>
              onDeviceChange(device === "desktop" ? "mobile" : "desktop")
            }
            aria-label={
              device === "desktop" ? "Switch to mobile view" : "Switch to desktop view"
            }
            className={`inline-flex h-[30px] w-[30px] items-center justify-center rounded-[7px] transition-colors ${
              device === "mobile"
                ? "bg-[#EBEBEB] text-[#29252B]"
                : "text-[#666666] hover:bg-[#EBEBEB] hover:text-[#29252B]"
            }`}
          >
            {device === "desktop" ? (
              <Smartphone className="h-4 w-4" />
            ) : (
              <Monitor className="h-4 w-4" />
            )}
          </button>
          <span className="pointer-events-none absolute left-1/2 top-[38px] z-30 -translate-x-1/2 whitespace-nowrap rounded-[6px] bg-[#3C323F] px-2.5 py-1 text-[11px] font-medium text-white opacity-0 shadow-md transition-opacity group-hover/dev:opacity-100">
            {device === "desktop" ? "Mobile view" : "Desktop view"}
          </span>
        </div>

        <button
          type="button"
          onClick={onOpenPreview}
          title="Preview form"
          aria-label="Preview form"
          className="inline-flex h-[30px] w-[30px] items-center justify-center rounded-[7px] text-[#666666] hover:bg-[#F6F6F6] hover:text-[#29252B] transition-colors"
        >
          <Play className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={onOpenAccessibility}
          title="Accessibility check"
          aria-label="Accessibility check"
          className="hidden sm:inline-flex h-[30px] w-[30px] items-center justify-center rounded-[7px] text-[#666666] hover:bg-[#F6F6F6] hover:text-[#29252B] transition-colors"
        >
          <Accessibility className="h-4 w-4" />
        </button>

        {onOpenVersionHistory && (
          <button
            type="button"
            onClick={onOpenVersionHistory}
            title="Version history"
            aria-label="Version history"
            className="hidden sm:inline-flex h-[30px] w-[30px] items-center justify-center rounded-[7px] text-[#666666] hover:bg-[#F6F6F6] hover:text-[#29252B] transition-colors"
          >
            <History className="h-4 w-4" />
          </button>
        )}

        <button
          type="button"
          onClick={onOpenLanguage}
          title="Form language"
          aria-label="Form language"
          className="hidden sm:inline-flex h-[30px] w-[30px] items-center justify-center rounded-[7px] text-[#666666] hover:bg-[#F6F6F6] hover:text-[#29252B] transition-colors"
        >
          <Globe className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          title="Form settings"
          aria-label="Form settings"
          className="inline-flex h-[30px] w-[30px] items-center justify-center rounded-[7px] text-[#666666] hover:bg-[#F6F6F6] hover:text-[#29252B] transition-colors"
        >
          <Settings className="h-4 w-4" />
        </button>
      </div>

      {/* Right-aligned controls */}
      <div className="flex items-center gap-1.5">
        <div
          className="relative"
          onMouseEnter={() => setSyncOpen(true)}
          onMouseLeave={() => setSyncOpen(false)}
        >
          <button
            type="button"
            onClick={() => {
              setSyncOpen(false);
              if (onOpenContactsSync) {
                onOpenContactsSync();
              } else {
                setSyncOpen(true);
              }
            }}
            className="hidden sm:inline-flex h-[30px] items-center gap-1.5 rounded-[7px] border border-[#E5E5E5] bg-white px-2.5 text-[12px] font-medium text-[#29252B] hover:bg-[#F6F6F6] transition-colors"
          >
            <Users className="h-3.5 w-3.5 text-[#666666]" />
            <span>{contactsSynced ? "Contacts synced" : "Sync to contacts"}</span>
            {contactsSynced && (
              <span className="h-1.5 w-1.5 rounded-full bg-[#1F7A70]" />
            )}
          </button>
          <SyncToContactsPopover
            open={syncOpen}
            onClose={() => setSyncOpen(false)}
          />
        </div>

        <span className="hidden sm:inline-block mx-1 h-4 w-px bg-[#E5E5E5]" />

        <button
          type="button"
          onClick={onToggleRightSidebar}
          title={rightSidebarOpen ? "Hide settings panel" : "Show settings panel"}
          aria-label="Toggle settings sidebar"
          className={`inline-flex h-[30px] w-[30px] items-center justify-center rounded-[7px] transition-colors ${
            rightSidebarOpen
              ? "bg-[#EBEBEB] text-[#29252B]"
              : "text-[#666666] hover:bg-[#F6F6F6]"
          }`}
        >
          <PanelRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
