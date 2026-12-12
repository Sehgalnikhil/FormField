"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { demoAuth, DemoSession } from "@/lib/auth";
import { api } from "@/lib/api";
import { WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { AIAssistantPanel } from "@/components/workspace/AIAssistantPanel";
import { AccountHeader } from "@/components/workspace/AccountHeader";
import { WorkspaceTabs, WorkspaceTabId } from "@/components/workspace/WorkspaceTabs";
import { ContactsView } from "@/components/contacts/ContactsView";

function ContactsPageContent() {
  const router = useRouter();
  const [aiCollapsed, setAiCollapsed] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [session, setSession] = useState<DemoSession | null>(null);
  const [orgName, setOrgName] = useState("Demo Organization");

  useEffect(() => {
    const t = window.setTimeout(() => {
      setSession(demoAuth.getSession());
      try {
        const saved = localStorage.getItem("formfield_ai_collapsed");
        if (saved !== null) setAiCollapsed(saved === "true");
        const savedOrg = localStorage.getItem("formfield_org_name");
        if (savedOrg) setOrgName(savedOrg);
      } catch {
        // ignore
      }
    }, 0);
    return () => window.clearTimeout(t);
  }, []);

  const toggleAiCollapsed = (next: boolean) => {
    setAiCollapsed(next);
    try {
      localStorage.setItem("formfield_ai_collapsed", String(next));
    } catch {
      // ignore
    }
  };

  const handleTabChange = (tab: WorkspaceTabId) => {
    if (tab === "contacts") return;
    router.push(`/workspace?tab=${tab}`);
  };

  return (
    <WorkspaceShell
      aiCollapsed={aiCollapsed}
      aiPanel={
        <AIAssistantPanel
          onCollapse={() => toggleAiCollapsed(true)}
          onGenerateFromPrompt={async (promptText) => {
            setGenerating(true);
            try {
              const created = await api.generateFormFromPrompt(promptText);
              router.push(`/builder/${created.id}`);
            } finally {
              setGenerating(false);
            }
          }}
          generating={generating}
        />
      }
    >
      <AccountHeader
        session={session}
        orgName={orgName}
        onLogout={() => {
          demoAuth.logout();
          router.push("/signup");
        }}
        onOpenAdminSettings={() => router.push("/workspace")}
        onOpenComingSoon={() => {}}
      />
      <WorkspaceTabs activeTab="contacts" onChange={handleTabChange} />
      <ContactsView />
    </WorkspaceShell>
  );
}

export default function ContactsPage() {
  return (
    <Suspense
      fallback={
        <div className="h-screen flex items-center justify-center bg-white text-[#29252B] text-[13px]">
          Loading contacts...
        </div>
      }
    >
      <ContactsPageContent />
    </Suspense>
  );
}
