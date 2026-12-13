"use client";

import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2, X } from "lucide-react";
import { api, FormRecord, QuestionItem, WorkspaceInviteRecord } from "@/lib/api";
import { demoAuth, DemoSession } from "@/lib/auth";
import { WorkspaceShell } from "@/components/workspace/WorkspaceShell";
import { AIAssistantPanel, AIChatMessage } from "@/components/workspace/AIAssistantPanel";
import { AccountHeader } from "@/components/workspace/AccountHeader";
import { ResponseUsageBanner } from "@/components/workspace/ResponseUsageBanner";
import { WorkspaceTabs, WorkspaceTabId } from "@/components/workspace/WorkspaceTabs";
import { WorkspaceSidebar } from "@/components/workspace/WorkspaceSidebar";
import {
  WorkspaceHeader,
  SortKey,
  ViewMode,
} from "@/components/workspace/WorkspaceHeader";
import {
  TemplateSuggestionCard,
  TemplateSuggestion,
} from "@/components/workspace/TemplateSuggestionCard";
import { FormsList } from "@/components/workspace/FormsList";
import { FormsGrid } from "@/components/workspace/FormsGrid";
import { CreateFormDialog } from "@/components/workspace/CreateFormDialog";
import { ContactsView } from "@/components/contacts/ContactsView";
import { AutomationsView } from "@/components/workspace/AutomationsView";
import { InsightsView } from "@/components/workspace/InsightsView";
import { PagesView } from "@/components/workspace/PagesView";
import { ResearchFlowView } from "@/components/workspace/ResearchFlowView";

const INITIAL_TEMPLATES: TemplateSuggestion[] = [
  {
    id: "request-intake",
    title: "Request intake form",
    description:
      "Collect incoming team requests with priority, category, and requester email.",
  },
  {
    id: "project-kickoff",
    title: "Project kickoff form",
    description:
      "Align stakeholders on goals, timeline, and key deliverables from day one.",
  },
];

function buildTemplateQuestions(templateKey?: string): QuestionItem[] {
  if (templateKey === "request-intake") {
    return [
      {
        id: "q1",
        type: "short_text",
        title: "What is the title of your request?",
        description: "Give us a concise summary.",
        required: true,
        options: [],
      },
      {
        id: "q2",
        type: "multiple_choice",
        title: "How urgent is this request?",
        description: "",
        required: true,
        options: ["Low", "Medium", "High", "Critical"],
      },
      {
        id: "q3",
        type: "email",
        title: "Where should we send status updates?",
        description: "",
        required: true,
        options: [],
      },
    ];
  }
  if (templateKey === "project-kickoff") {
    return [
      {
        id: "q1",
        type: "short_text",
        title: "What is the primary goal of this project?",
        description: "",
        required: true,
        options: [],
      },
      {
        id: "q2",
        type: "multiple_choice",
        title: "Target launch timeframe",
        description: "",
        required: true,
        options: ["2 weeks", "1 month", "This quarter", "Flexible"],
      },
      {
        id: "q3",
        type: "email",
        title: "Project lead email",
        description: "",
        required: true,
        options: [],
      },
    ];
  }
  return [
    {
      id: "q1",
      type: "rating",
      title: "How satisfied are you with our product?",
      description: "",
      required: true,
      options: ["1", "2", "3", "4", "5"],
    },
    {
      id: "q2",
      type: "short_text",
      title: "What could we improve next?",
      description: "",
      required: false,
      options: [],
    },
  ];
}

function WorkspaceContent({ defaultTab = "forms" }: { defaultTab?: WorkspaceTabId }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialPrompt = searchParams.get("prompt") || "";
  const paramTab = searchParams.get("tab") as WorkspaceTabId | null;
  const [initialPromptDismissed, setInitialPromptDismissed] = useState(false);

  const [forms, setForms] = useState<FormRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [session, setSession] = useState<DemoSession | null>(null);

  // Shell & UI states (AI collapsed by default per reference, persisted across navigation)
  const [aiCollapsed, setAiCollapsed] = useState(true);
  const [orgName, setOrgName] = useState("Demo Organization");
  const [adminSettingsOpen, setAdminSettingsOpen] = useState(false);
  const [orgDraft, setOrgDraft] = useState("Demo Organization");
  const [bannerVisible, setBannerVisible] = useState(true);
  const [activeTab, setActiveTab] = useState<WorkspaceTabId>(
    paramTab || defaultTab
  );
  const [workspaceName, setWorkspaceName] = useState("My workspace");
  const [workspaces, setWorkspaces] = useState<string[]>(["My workspace"]);
  const [formWorkspaceMap, setFormWorkspaceMap] = useState<Record<string, string>>({});
  const [addWorkspaceOpen, setAddWorkspaceOpen] = useState(false);
  const [newWorkspaceName, setNewWorkspaceName] = useState("");
  const [moveTarget, setMoveTarget] = useState<FormRecord | null>(null);
  const [moveDestWorkspace, setMoveDestWorkspace] = useState("My workspace");

  const [aiMessages, setAiMessages] = useState<AIChatMessage[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const saved = localStorage.getItem("formfield_ai_messages");
      return saved ? (JSON.parse(saved) as AIChatMessage[]) : [];
    } catch {
      return [];
    }
  });
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortKey>("created");
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [templates, setTemplates] = useState<TemplateSuggestion[]>(INITIAL_TEMPLATES);

  // Dialog & action states
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [renameTarget, setRenameTarget] = useState<FormRecord | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<FormRecord | null>(null);
  const [comingSoonFeature, setComingSoonFeature] = useState<string | null>(null);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [invites, setInvites] = useState<WorkspaceInviteRecord[]>([]);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<"admin" | "editor" | "viewer">("editor");
  const [inviteError, setInviteError] = useState<string | null>(null);
  const [inviteBusy, setInviteBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const msgCounterRef = useRef(0);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2600);
  };

  useEffect(() => {
    let cancelled = false;
    const t = window.setTimeout(() => {
      if (cancelled) return;
      setSession(demoAuth.getSession());
      try {
        const savedCollapsed = localStorage.getItem("formfield_ai_collapsed");
        if (savedCollapsed !== null) setAiCollapsed(savedCollapsed === "true");
        const savedOrg = localStorage.getItem("formfield_org_name");
        if (savedOrg) setOrgName(savedOrg);
        const savedWs = localStorage.getItem("formfield_workspaces");
        if (savedWs) {
          const parsedWs = JSON.parse(savedWs) as string[];
          if (Array.isArray(parsedWs) && parsedWs.length > 0) setWorkspaces(parsedWs);
        }
        const savedMap = localStorage.getItem("formfield_form_workspaces");
        if (savedMap) setFormWorkspaceMap(JSON.parse(savedMap));
      } catch {
        // ignore storage errors
      }
    }, 0);

    const refreshForms = () => {
      if (typeof document !== "undefined" && document.visibilityState !== "visible") {
        return;
      }
      api
        .listForms()
        .then((data) => {
          if (!cancelled) {
            setForms(data);
            setLoading(false);
          }
        })
        .catch((err) => {
          if (!cancelled) {
            setError(
              err instanceof Error
                ? err.message
                : "Unable to connect to the backend API."
            );
            setLoading(false);
          }
        });
    };

    refreshForms();
    const interval = window.setInterval(refreshForms, 5000);
    window.addEventListener("focus", refreshForms);

    return () => {
      cancelled = true;
      window.clearTimeout(t);
      window.clearInterval(interval);
      window.removeEventListener("focus", refreshForms);
    };
  }, []);

  const totalResponses = useMemo(
    () => forms.reduce((acc, f) => acc + (f.responseCount || 0), 0),
    [forms]
  );

  const workspaceCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const ws of workspaces) counts[ws] = 0;
    for (const f of forms) {
      const ws = formWorkspaceMap[f.id] || workspaces[0] || "My workspace";
      counts[ws] = (counts[ws] || 0) + 1;
    }
    return counts;
  }, [forms, workspaces, formWorkspaceMap]);

  const filteredForms = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = forms.filter((f) => {
      const assigned = formWorkspaceMap[f.id] || workspaces[0] || "My workspace";
      if (assigned !== workspaceName) return false;
      return q ? f.title.toLowerCase().includes(q) : true;
    });

    list.sort((a, b) => {
      if (sortBy === "name") return a.title.localeCompare(b.title);
      if (sortBy === "created") {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
    return list;
  }, [forms, searchQuery, sortBy, workspaceName, formWorkspaceMap, workspaces]);

  const handleLogout = () => {
    demoAuth.logout();
    setSession(null);
    router.push("/signup");
  };

  const handleGenerateFromPrompt = async (promptText: string) => {
    setCreating(true);
    try {
      const created = await api.generateFormFromPrompt(promptText);
      router.push(`/builder/${created.id}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to generate form");
      setCreating(false);
    }
  };

  const persistMessages = (next: AIChatMessage[]) => {
    setAiMessages(next);
    try {
      if (next.length === 0) {
        localStorage.removeItem("formfield_ai_messages");
      } else {
        localStorage.setItem("formfield_ai_messages", JSON.stringify(next));
      }
    } catch {
      // ignore
    }
  };

  const handleClearAiChat = () => {
    persistMessages([]);
    setInitialPromptDismissed(true);
    if (initialPrompt) {
      router.replace("/workspace", { scroll: false });
    }
  };

  const handleSendAiMessage = async (text: string) => {
    msgCounterRef.current += 2;
    const seq = msgCounterRef.current;
    const userMsg: AIChatMessage = {
      id: `m-u-${seq}`,
      role: "user",
      text,
    };
    const withUser = [...aiMessages, userMsg];
    persistMessages(withUser);
    setCreating(true);
    try {
      const res = await api.aiChat(text);
      if (res.createdForm) {
        setForms((prev) => [res.createdForm!, ...prev]);
      }
      const assistantMsg: AIChatMessage = {
        id: `m-a-${seq + 1}`,
        role: "assistant",
        text: res.reply,
        createdFormId: res.createdForm?.id,
        createdFormTitle: res.createdForm?.title,
      };
      persistMessages([...withUser, assistantMsg]);
    } catch (err) {
      const assistantMsg: AIChatMessage = {
        id: `m-a-${seq + 1}`,
        role: "assistant",
        text: err instanceof Error ? err.message : "Formfield AI request failed.",
        suggestedPrompt: text,
      };
      persistMessages([...withUser, assistantMsg]);
    } finally {
      setCreating(false);
    }
  };

  const handleCreateTemplate = (tpl: TemplateSuggestion) => {
    toggleAiCollapsed(false);
    msgCounterRef.current += 2;
    const seq = msgCounterRef.current;
    const userMsg: AIChatMessage = {
      id: `m-u-${seq}`,
      role: "user",
      text: tpl.description,
    };
    const assistantMsg: AIChatMessage = {
      id: `m-a-${seq + 1}`,
      role: "assistant",
      text: `Would you like me to create a ${tpl.title.toLowerCase()} for this, ${session?.name || "Demo Creator"}?`,
      suggestedPrompt: `${tpl.title}: ${tpl.description}`,
    };
    persistMessages([...aiMessages, userMsg, assistantMsg]);
  };

  const handleCreateDialogSubmit = async (opts: {
    mode: "scratch" | "template";
    title: string;
    templateKey?: string;
  }) => {
    setCreating(true);
    try {
      const created = await api.createForm({
        title: opts.title,
        description:
          opts.mode === "template"
            ? "Created from workspace template"
            : "Created from scratch",
        questions:
          opts.mode === "template"
            ? buildTemplateQuestions(opts.templateKey)
            : undefined,
      });
      setCreateOpen(false);
      router.push(`/builder/${created.id}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to create form");
      setCreating(false);
    }
  };

  const handleDuplicate = async (form: FormRecord) => {
    try {
      const dup = await api.duplicateForm(form.id);
      const sourceWs = formWorkspaceMap[form.id] || workspaceName;
      const nextMap = { ...formWorkspaceMap, [dup.id]: sourceWs };
      setFormWorkspaceMap(nextMap);
      try {
        localStorage.setItem("formfield_form_workspaces", JSON.stringify(nextMap));
      } catch {
        // ignore
      }
      setForms((prev) => [dup, ...prev]);
      showToast(`Duplicated "${form.title}"`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Duplicate failed");
    }
  };

  const handleTogglePublish = async (form: FormRecord) => {
    const nextStatus = form.status === "published" ? "draft" : "published";
    try {
      const updated = await api.updateForm(form.id, { status: nextStatus });
      setForms((prev) => prev.map((f) => (f.id === form.id ? updated : f)));
      showToast(
        nextStatus === "published"
          ? `Published "${form.title}"`
          : `Unpublished "${form.title}"`
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Status update failed");
    }
  };

  const handleCopyLink = async (form: FormRecord) => {
    const url = `${window.location.origin}/f/${form.slug}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast(
        form.status === "published"
          ? "Public form link copied"
          : "Link copied — publish the form before sharing"
      );
    } catch {
      showToast(url);
    }
  };

  const confirmRename = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renameTarget || !renameDraft.trim()) return;
    try {
      const updated = await api.updateForm(renameTarget.id, {
        title: renameDraft.trim(),
      });
      setForms((prev) =>
        prev.map((f) => (f.id === renameTarget.id ? updated : f))
      );
      setRenameTarget(null);
      showToast("Form renamed");
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Rename failed");
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.deleteForm(deleteTarget.id);
      setForms((prev) => prev.filter((f) => f.id !== deleteTarget.id));
      showToast(`Deleted "${deleteTarget.title}"`);
      setDeleteTarget(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Delete failed");
    }
  };

  const toggleAiCollapsed = (next: boolean) => {
    setAiCollapsed(next);
    try {
      localStorage.setItem("formfield_ai_collapsed", String(next));
    } catch {
      // ignore
    }
  };

  return (
    <WorkspaceShell
      aiCollapsed={aiCollapsed}
      aiPanel={
        <AIAssistantPanel
          onCollapse={() => toggleAiCollapsed(true)}
          messages={
            aiMessages.length === 0 && initialPrompt && !initialPromptDismissed
              ? [
                  { id: "init-u", role: "user", text: initialPrompt },
                  {
                    id: "init-a",
                    role: "assistant",
                    text: `Would you like me to create a form for "${initialPrompt}"?`,
                    suggestedPrompt: initialPrompt,
                  },
                ]
              : aiMessages
          }
          onSendMessage={handleSendAiMessage}
          onClearChat={handleClearAiChat}
          onGenerateFromPrompt={handleGenerateFromPrompt}
          generating={creating}
        />
      }
    >
      {/* Top Account Navigation */}
      <AccountHeader
        session={session}
        orgName={orgName}
        onLogout={handleLogout}
        onOpenAdminSettings={() => {
          setOrgDraft(orgName);
          setAdminSettingsOpen(true);
        }}
        onOpenComingSoon={(feat) => setComingSoonFeature(feat)}
      />

      {/* Response Allowance Banner (only on Forms & Insights per reference) */}
      {(activeTab === "forms" || activeTab === "insights") && (
        <ResponseUsageBanner
          totalResponses={totalResponses}
          visible={bannerVisible}
          onDismiss={() => setBannerVisible(false)}
          onAction={() =>
            setComingSoonFeature("Demo Plan Allowance (100 responses/month)")
          }
        />
      )}

      {/* Primary Application Tabs */}
      <WorkspaceTabs activeTab={activeTab} onChange={setActiveTab} />

      {/* Main Workspace Area */}
      {activeTab === "contacts" ? (
        <ContactsView />
      ) : activeTab === "automations" ? (
        <AutomationsView
          forms={forms}
          aiCollapsed={aiCollapsed}
          onExpandAi={() => toggleAiCollapsed(false)}
        />
      ) : activeTab === "insights" ? (
        <InsightsView forms={forms} />
      ) : activeTab === "pages" ? (
        <PagesView
          forms={forms}
          workspaceName={workspaceName}
          aiCollapsed={aiCollapsed}
          onExpandAi={() => toggleAiCollapsed(false)}
        />
      ) : activeTab === "research-flow" ? (
        <ResearchFlowView />
      ) : (
        <div className="flex-1 flex min-h-0 bg-[#F6F6F6] border-t border-[#E5E5E5]/60 rounded-b-[12px]">
          <WorkspaceSidebar
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            workspaceName={workspaceName}
            workspaces={workspaces}
            workspaceCounts={workspaceCounts}
            onSelectWorkspace={(ws) => setWorkspaceName(ws)}
            formCount={filteredForms.length}
            totalResponses={totalResponses}
            aiCollapsed={aiCollapsed}
            onExpandAi={() => toggleAiCollapsed(false)}
            onOpenCreateDialog={() => router.push("/workspace/create")}
            onAddWorkspace={() => {
              setNewWorkspaceName("");
              setAddWorkspaceOpen(true);
            }}
            onUsageAction={() =>
              setComingSoonFeature("Demo Plan Allowance (100 responses/month)")
            }
          />

          <main className="flex-1 overflow-y-auto px-[20px] sm:px-[30px] py-4">
            <div className="mx-auto max-w-[1100px]">
              <WorkspaceHeader
                workspaceName={workspaceName}
                onRenameWorkspace={(name) => {
                  setWorkspaceName(name);
                  showToast(`Workspace renamed to "${name}"`);
                }}
                onInvite={() => {
                  setInviteError(null);
                  setInviteOpen(true);
                  api
                    .listWorkspaceInvites()
                    .then(setInvites)
                    .catch(() => {});
                }}
                sortBy={sortBy}
                onSortChange={setSortBy}
                viewMode={viewMode}
                onViewModeChange={setViewMode}
                onMobileCreate={() => router.push("/workspace/create")}
              />

              {/* Suggested Form Templates */}
              {templates.length > 0 && (
                <div className="mb-5 grid grid-cols-1 md:grid-cols-2 gap-3">
                  {templates.map((tpl) => (
                    <TemplateSuggestionCard
                      key={tpl.id}
                      template={tpl}
                      creating={false}
                      onCreate={handleCreateTemplate}
                      onDismiss={(id) =>
                        setTemplates((prev) => prev.filter((t) => t.id !== id))
                      }
                    />
                  ))}
                </div>
              )}

              {/* Error Banner */}
              {error && (
                <div className="mb-4 rounded-[8px] border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] text-rose-700">
                  {error}
                </div>
              )}

              {/* Forms List / Grid */}
              {loading ? (
                <div className="space-y-2.5">
                  {[1, 2, 3].map((n) => (
                    <div
                      key={n}
                      className="h-12 rounded-[10px] border border-[#E5E5E5] bg-white animate-pulse"
                    />
                  ))}
                </div>
              ) : filteredForms.length === 0 ? (
                <div className="rounded-[10px] border border-dashed border-[#D4D2D6] bg-white p-10 text-center">
                  <p className="text-[14px] font-medium text-[#29252B]">
                    {searchQuery
                      ? "No forms match your search"
                      : "No forms in this workspace yet"}
                  </p>
                  <button
                    type="button"
                    onClick={() => router.push("/workspace/create")}
                    className="mt-3 rounded-[7px] bg-[#3C323F] px-4 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#29252B]"
                  >
                    Create your first form
                  </button>
                </div>
              ) : viewMode === "list" ? (
                <FormsList
                  forms={filteredForms}
                  onOpen={(f) => router.push(`/builder/${f.id}`)}
                  onRename={(f) => {
                    setRenameTarget(f);
                    setRenameDraft(f.title);
                  }}
                  onDuplicate={handleDuplicate}
                  onMoveWorkspace={(f) => {
                    setMoveTarget(f);
                    setMoveDestWorkspace(
                      formWorkspaceMap[f.id] || workspaces[0] || "My workspace"
                    );
                  }}
                  onPreview={(f) => {
                    if (f.status !== "published") {
                      showToast("Opening draft in builder (publish to preview public link)");
                      router.push(`/builder/${f.id}`);
                      return;
                    }
                    window.open(`/f/${f.slug}`, "_blank");
                  }}
                  onTogglePublish={handleTogglePublish}
                  onCopyLink={handleCopyLink}
                  onViewResults={(f) => router.push(`/results/${f.id}`)}
                  onDelete={(f) => setDeleteTarget(f)}
                />
              ) : (
                <FormsGrid
                  forms={filteredForms}
                  onOpen={(f) => router.push(`/builder/${f.id}`)}
                  onRename={(f) => {
                    setRenameTarget(f);
                    setRenameDraft(f.title);
                  }}
                  onDuplicate={handleDuplicate}
                  onMoveWorkspace={(f) => {
                    setMoveTarget(f);
                    setMoveDestWorkspace(
                      formWorkspaceMap[f.id] || workspaces[0] || "My workspace"
                    );
                  }}
                  onPreview={(f) => {
                    if (f.status !== "published") {
                      showToast("Opening draft in builder (publish to preview public link)");
                      router.push(`/builder/${f.id}`);
                      return;
                    }
                    window.open(`/f/${f.slug}`, "_blank");
                  }}
                  onTogglePublish={handleTogglePublish}
                  onCopyLink={handleCopyLink}
                  onViewResults={(f) => router.push(`/results/${f.id}`)}
                  onDelete={(f) => setDeleteTarget(f)}
                />
              )}
            </div>
          </main>
        </div>
      )}

      {/* Create Form Modal */}
      <CreateFormDialog
        open={createOpen}
        creating={creating}
        onClose={() => setCreateOpen(false)}
        onCreate={handleCreateDialogSubmit}
      />

      {/* Rename Form Modal */}
      {renameTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={confirmRename}
            className="w-full max-w-sm rounded-[12px] border border-[#E5E5E5] bg-white p-5 shadow-xl"
          >
            <h2 className="text-[15px] font-semibold text-[#29252B]">
              Rename form
            </h2>
            <input
              type="text"
              value={renameDraft}
              onChange={(e) => setRenameDraft(e.target.value)}
              className="mt-3 w-full rounded-[7px] border border-[#E5E5E5] px-3 py-2 text-[13px] focus:border-[#3C323F] focus:outline-none"
              autoFocus
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRenameTarget(null)}
                className="rounded-[7px] border border-[#E5E5E5] px-3 py-1.5 text-[12px]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-[7px] bg-[#3C323F] px-3.5 py-1.5 text-[12px] font-medium text-white"
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Add Workspace Modal */}
      {addWorkspaceOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const trimmed = newWorkspaceName.trim();
              if (!trimmed) return;
              const nextList = workspaces.includes(trimmed)
                ? workspaces
                : [...workspaces, trimmed];
              setWorkspaces(nextList);
              setWorkspaceName(trimmed);
              try {
                localStorage.setItem("formfield_workspaces", JSON.stringify(nextList));
              } catch {
                // ignore
              }
              setAddWorkspaceOpen(false);
              showToast(`Created workspace "${trimmed}"`);
            }}
            className="w-full max-w-sm rounded-[12px] border border-[#E5E5E5] bg-white p-5 shadow-xl"
          >
            <h2 className="text-[15px] font-semibold text-[#29252B]">
              Create workspace
            </h2>
            <input
              type="text"
              value={newWorkspaceName}
              onChange={(e) => setNewWorkspaceName(e.target.value)}
              placeholder="e.g., Marketing Team"
              className="mt-3 w-full rounded-[7px] border border-[#E5E5E5] px-3 py-2 text-[13px] focus:border-[#3C323F] focus:outline-none"
              autoFocus
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddWorkspaceOpen(false)}
                className="rounded-[7px] border border-[#E5E5E5] px-3 py-1.5 text-[12px]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-[7px] bg-[#3C323F] px-3.5 py-1.5 text-[12px] font-medium text-white"
              >
                Create workspace
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Move to Workspace Modal */}
      {moveTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const nextMap = { ...formWorkspaceMap, [moveTarget.id]: moveDestWorkspace };
              setFormWorkspaceMap(nextMap);
              try {
                localStorage.setItem("formfield_form_workspaces", JSON.stringify(nextMap));
              } catch {
                // ignore
              }
              showToast(`Moved "${moveTarget.title}" to "${moveDestWorkspace}"`);
              setMoveTarget(null);
            }}
            className="w-full max-w-sm rounded-[12px] border border-[#E5E5E5] bg-white p-5 shadow-xl"
          >
            <h2 className="text-[15px] font-semibold text-[#29252B]">
              Move &ldquo;{moveTarget.title}&rdquo;
            </h2>
            <select
              value={moveDestWorkspace}
              onChange={(e) => setMoveDestWorkspace(e.target.value)}
              className="mt-3 w-full rounded-[7px] border border-[#E5E5E5] px-3 py-2 text-[13px] focus:border-[#3C323F] focus:outline-none"
            >
              {workspaces.map((ws) => (
                <option key={ws} value={ws}>
                  {ws}
                </option>
              ))}
            </select>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setMoveTarget(null)}
                className="rounded-[7px] border border-[#E5E5E5] px-3 py-1.5 text-[12px]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-[7px] bg-[#3C323F] px-3.5 py-1.5 text-[12px] font-medium text-white"
              >
                Move form
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-[12px] border border-[#E5E5E5] bg-white p-5 shadow-xl">
            <h2 className="text-[15px] font-semibold text-[#29252B]">
              Delete &ldquo;{deleteTarget.title}&rdquo;?
            </h2>
            <p className="mt-1.5 text-[12.5px] text-[#666666]">
              This permanently removes the form and all collected responses from
              SQLite.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="rounded-[7px] border border-[#E5E5E5] px-3 py-1.5 text-[12px]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="rounded-[7px] bg-rose-600 px-3.5 py-1.5 text-[12px] font-medium text-white hover:bg-rose-700"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Coming Soon / Demo Feature Modal */}
      {comingSoonFeature && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-[12px] border border-[#E5E5E5] bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-[#29252B]">
                {comingSoonFeature}
              </h2>
              <button
                type="button"
                onClick={() => setComingSoonFeature(null)}
                className="rounded p-1 text-[#666666] hover:bg-[#F6F6F6]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2 text-[12.5px] leading-[1.5] text-[#666666]">
              This feature is a clearly labelled demo placeholder outside the
              core form builder and response collection scope.
            </p>
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setComingSoonFeature(null)}
                className="rounded-[7px] bg-[#3C323F] px-4 py-1.5 text-[12px] font-medium text-white"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Admin Settings Modal */}
      {adminSettingsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (orgDraft.trim()) {
                setOrgName(orgDraft.trim());
                try {
                  localStorage.setItem("formfield_org_name", orgDraft.trim());
                } catch {
                  // ignore
                }
                showToast("Organization settings saved");
              }
              setAdminSettingsOpen(false);
            }}
            className="w-full max-w-sm rounded-[12px] border border-[#E5E5E5] bg-white p-5 shadow-xl"
          >
            <h2 className="text-[15px] font-semibold text-[#29252B]">
              Organization Admin Settings
            </h2>
            <p className="mt-1 text-[12px] text-[#666666]">
              Update your local demo organization name.
            </p>
            <input
              type="text"
              value={orgDraft}
              onChange={(e) => setOrgDraft(e.target.value)}
              className="mt-3 w-full rounded-[7px] border border-[#E5E5E5] px-3 py-2 text-[13px] focus:border-[#3C323F] focus:outline-none"
              autoFocus
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAdminSettingsOpen(false)}
                className="rounded-[7px] border border-[#E5E5E5] px-3 py-1.5 text-[12px]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-[7px] bg-[#3C323F] px-3.5 py-1.5 text-[12px] font-medium text-white"
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Live Team Invitations Modal */}
      {inviteOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-[12px] border border-[#E5E5E5] bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E5E5E5] pb-3">
              <div>
                <h2 className="text-[15px] font-semibold text-[#29252B]">
                  Invite to {workspaceName}
                </h2>
                <p className="text-[11.5px] text-[#666666]">
                  Send role-based invitations and copy shareable invite links.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInviteOpen(false)}
                className="rounded-[6px] p-1 text-[#666666] hover:bg-[#F3F3F3]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {inviteError && (
              <p className="mt-3 rounded-[6px] bg-rose-50 px-3 py-2 text-[12px] text-rose-700">
                {inviteError}
              </p>
            )}

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!inviteEmail.trim() || inviteBusy) return;
                setInviteError(null);
                setInviteBusy(true);
                try {
                  const created = await api.createWorkspaceInvite({
                    email: inviteEmail.trim(),
                    role: inviteRole,
                    workspaceName,
                  });
                  setInvites((prev) => [created, ...prev]);
                  setInviteEmail("");
                  showToast(`Invited ${created.email}`);
                } catch (err) {
                  setInviteError(
                    err instanceof Error ? err.message : "Failed to send invite"
                  );
                } finally {
                  setInviteBusy(false);
                }
              }}
              className="mt-4 flex flex-col sm:flex-row gap-2"
            >
              <input
                type="email"
                required
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="teammate@company.com"
                className="flex-1 rounded-[7px] border border-[#E5E5E5] px-3 py-1.5 text-[12.5px] focus:border-[#3C323F] focus:outline-none"
                autoFocus
              />
              <select
                value={inviteRole}
                onChange={(e) =>
                  setInviteRole(e.target.value as "admin" | "editor" | "viewer")
                }
                className="rounded-[7px] border border-[#E5E5E5] bg-white px-2.5 py-1.5 text-[12px] focus:border-[#3C323F] focus:outline-none"
              >
                <option value="editor">Editor</option>
                <option value="admin">Admin</option>
                <option value="viewer">Viewer</option>
              </select>
              <button
                type="submit"
                disabled={inviteBusy}
                className="rounded-[7px] bg-[#3C323F] px-3.5 py-1.5 text-[12px] font-medium text-white hover:bg-[#29252B] disabled:opacity-60"
              >
                {inviteBusy ? "Sending..." : "Invite"}
              </button>
            </form>

            <div className="mt-4 max-h-52 overflow-y-auto divide-y divide-[#EFEFEF]">
              {invites
                .filter((inv) => inv.workspaceName === workspaceName)
                .map((inv) => (
                  <div
                    key={inv.id}
                    className="flex items-center justify-between py-2.5 text-[12.5px]"
                  >
                    <div className="min-w-0 pr-2">
                      <p className="truncate font-medium text-[#29252B]">
                        {inv.email}
                      </p>
                      <p className="text-[11px] text-[#666666] capitalize">
                        {inv.role} · {inv.status}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          const url = `${window.location.origin}/signup?invite=${inv.token}`;
                          navigator.clipboard?.writeText(url).catch(() => {});
                          showToast("Invite link copied");
                        }}
                        className="rounded-[6px] border border-[#E5E5E5] px-2 py-1 text-[11px] text-[#29252B] hover:bg-[#F3F3F3]"
                      >
                        Copy link
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await api.deleteWorkspaceInvite(inv.id);
                            setInvites((prev) =>
                              prev.filter((x) => x.id !== inv.id)
                            );
                            showToast(`Revoked invite for ${inv.email}`);
                          } catch {
                            showToast("Failed to revoke invite");
                          }
                        }}
                        className="rounded-[6px] px-2 py-1 text-[11px] text-rose-600 hover:bg-rose-50"
                      >
                        Revoke
                      </button>
                    </div>
                  </div>
                ))}
              {invites.filter((inv) => inv.workspaceName === workspaceName)
                .length === 0 && (
                <p className="py-4 text-center text-[12px] text-[#888888]">
                  No pending invitations for {workspaceName}.
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Subtle Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-4 right-4 z-50 rounded-[8px] bg-[#29252B] px-4 py-2.5 text-[12.5px] font-medium text-white shadow-lg"
        >
          {toast}
        </div>
      )}
    </WorkspaceShell>
  );
}

export default function WorkspacePage() {
  return (
    <Suspense
      fallback={
        <div className="h-screen flex items-center justify-center bg-white text-[#29252B]">
          <Loader2 className="h-5 w-5 animate-spin mr-2" />
          <span className="text-[13px]">Loading workspace...</span>
        </div>
      }
    >
      <WorkspaceContent />
    </Suspense>
  );
}
