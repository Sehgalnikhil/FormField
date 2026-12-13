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
      className="flex h-[52px] items-end gap-1.5 px-4 border-b border-[#E5E5E5] bg-white overflow-x-auto no-scrollbar shrink-0"
    >
      {TABS.map(({ id, label, Icon }) => {
        const active = id === activeTab;
        return (
          <button
            key={id}
            type="button"
            onClick={() => onChange(id)}
            className={`relative flex items-center gap-1.5 px-3.5 py-2.5 text-[13.5px] whitespace-nowrap rounded-t-[8px] transition-colors ${
              active
                ? "bg-[#F3F3F3] font-medium text-[#29252B]"
                : "text-[#666666] hover:bg-[#F8F8F8] hover:text-[#29252B]"
            }`}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span>{label}</span>
            {active && (
              <motion.span
                layoutId="workspace-tab-indicator"
                transition={reducedMotion ? { duration: 0 } : { duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
                className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#29252B]"
              />
            )}
          </button>
        );
      })}
    </nav>
  );
}
