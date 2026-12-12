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
} from "lucide-react";
import { QuestionType } from "@/lib/api";
import { AddContentMenu } from "./AddContentMenu";
import { SyncToContactsPopover } from "./SyncToContactsPopover";

interface EditorToolbarProps {
  device: "desktop" | "mobile";
  onDeviceChange: (device: "desktop" | "mobile") => void;
  rightSidebarOpen: boolean;
  onToggleRightSidebar: () => void;
  onAddQuestion: (type: QuestionType) => void;
  onOpenAddModal?: () => void;
  onOpenDesign: () => void;
  onOpenPreview: () => void;
  onOpenAccessibility: () => void;
  onOpenLanguage: () => void;
  onOpenSettings: () => void;
}

export function EditorToolbar({
  device,
  onDeviceChange,
  rightSidebarOpen,
  onToggleRightSidebar,
  onAddQuestion,
  onOpenAddModal,
  onOpenDesign,
  onOpenPreview,
  onOpenAccessibility,
  onOpenLanguage,
  onOpenSettings,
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
            className="inline-flex h-[31px] items-center gap-1.5 rounded-[8px] bg-[#3C323F] px-3 text-[13px] font-medium text-white hover:bg-[#29252B] transition-colors"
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

        <span className="mx-1 h-4 w-px bg-[#E5E5E5]" />

        <button
          type="button"
          onClick={() =>
            onDeviceChange(device === "desktop" ? "mobile" : "desktop")
          }
          title={
            device === "desktop"
              ? "Switch to mobile preview"
              : "Switch to desktop preview"
          }
          aria-label="Toggle device preview"
          className="inline-flex h-[30px] w-[30px] items-center justify-center rounded-[7px] text-[#666666] hover:bg-[#F6F6F6] hover:text-[#29252B] transition-colors"
        >
          {device === "desktop" ? (
            <Monitor className="h-4 w-4" />
          ) : (
            <Smartphone className="h-4 w-4 text-[#8F43EE]" />
          )}
        </button>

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
            onClick={() => setSyncOpen(true)}
            className="hidden sm:inline-flex h-[30px] items-center gap-1.5 rounded-[7px] border border-[#E5E5E5] bg-white px-2.5 text-[12px] font-medium text-[#29252B] hover:bg-[#F6F6F6] transition-colors"
          >
            <Users className="h-3.5 w-3.5 text-[#666666]" />
            <span>Sync to contacts</span>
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
