"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import {
  FileText,
  Users,
  Workflow,
  BarChart3,
  Layout,
  GitBranch,
} from "lucide-react";

export type WorkspaceTabId =
  | "forms"
  | "contacts"
  | "automations"
  | "insights"
  | "pages"
  | "research-flow";

const TABS: {
  id: WorkspaceTabId;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "forms", label: "Forms", Icon: FileText },
  { id: "contacts", label: "Contacts", Icon: Users },
  { id: "automations", label: "Automations", Icon: Workflow },
  { id: "insights", label: "Insights", Icon: BarChart3 },
  { id: "pages", label: "Pages", Icon: Layout },
  { id: "research-flow", label: "Research Flow", Icon: GitBranch },
];

interface WorkspaceTabsProps {
  activeTab: WorkspaceTabId;
  onChange: (tab: WorkspaceTabId) => void;
}

export function WorkspaceTabs({ activeTab, onChange }: WorkspaceTabsProps) {
  const reducedMotion = useReducedMotion();
  return (
    <nav
      aria-label="Workspace sections"
      className="flex h-[54px] items-center gap-1.5 px-4 sm:px-5 border-b border-[#EAEAEF] bg-white overflow-x-auto no-scrollbar shrink-0"
    >
      {TABS.map(({ id, label, Icon }) => {
        const active = id === activeTab;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onChange(id)}
            className={`relative flex items-center gap-2 px-3.5 py-2 text-[14px] tracking-[-0.01em] whitespace-nowrap rounded-[10px] transition-all ${
              active
                ? "bg-[#F5F3FF] font-semibold text-[#191919]"
                : "font-medium text-[#6B6670] hover:bg-[#F5F5F8] hover:text-[#191919]"
            }`}
          >
            <Icon
              className={`h-4 w-4 shrink-0 transition-colors ${
                active ? "text-[#7C3AED]" : "text-[#8A8591]"
              }`}
            />
            <span>{label}</span>
            {active && (
              <motion.span
                layoutId="workspace-tab-indicator"
                transition={
                  reducedMotion
                    ? { duration: 0 }
                    : { type: "spring", stiffness: 420, damping: 32 }
                }
                className="absolute -bottom-[7px] left-2 right-2 h-[2.5px] rounded-full bg-[#7C3AED]"
              />
            )}
          </button>
        );
      })}
    </nav>
  );
}
