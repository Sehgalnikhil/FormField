"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { arrayMove } from "@dnd-kit/sortable";
import { motion, AnimatePresence } from "framer-motion";
import {
  Loader2,
  X,
  Monitor,
  Smartphone,
  ArrowRight,
  Check,
  CheckCircle2,
  AlertCircle,
  GitBranch,
  Send,
  RotateCcw,
} from "lucide-react";
import {
  api,
  EndingScreen,
  FormRecord,
  FormTheme,
  QuestionItem,
  QuestionType,
  WelcomeScreen,
} from "@/lib/api";
import { demoAuth, DemoSession } from "@/lib/auth";
import { BuilderHeader, BuilderTopTab } from "@/components/builder/BuilderHeader";
import { LeftPagesPanel, EditorSelection } from "@/components/builder/LeftPagesPanel";
import { EditorToolbar } from "@/components/builder/EditorToolbar";
import { CentralCanvas } from "@/components/builder/CentralCanvas";
import { RightSettingsPanel } from "@/components/builder/RightSettingsPanel";
import { DesignDrawer } from "@/components/builder/DesignDrawer";
import { LogicModal } from "@/components/builder/LogicModal";
import { createDefaultQuestion } from "@/components/builder/questionTypes";
import {
  FormElementsModal,
  SelectedElementPayload,
  buildQuestionsFromElement,
} from "@/components/workspace/FormElementsModal";
import { TurnResponsesToContactsModal } from "@/components/builder/TurnResponsesToContactsModal";
import {
  AccessibilityAuditModal,
  VersionHistoryModal,
  FormSettingsModal,
} from "@/components/builder/BuilderToolsModals";
import { BuilderCopilotSidebar } from "@/components/builder/BuilderCopilotSidebar";
import { FormMode } from "@/components/builder/LeftPagesPanel";
import { ShareModal } from "@/components/builder/ShareModal";
import { ShareConnectView } from "@/components/builder/ShareConnectView";
import { FORM_LANGUAGES, getFormStrings, normalizeFormLanguage } from "@/lib/formI18n";

const DEFAULT_WELCOME: WelcomeScreen = {
  enabled: false,
  title: "Welcome to our form",
  description: "Takes about 1 minute to complete.",
  buttonText: "Start",
  imageUrl: "",
};

const DEFAULT_ENDING: EndingScreen = {
  enabled: true,
  title: "Thanks for completing this form!",
  description: "Your response has been saved.",
  buttonText: "Submit another",
  buttonUrl: "",
};

function BuilderContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const searchParams = useSearchParams();
  const selectParam = searchParams.get("select");
  const initialSelectRef = useRef(selectParam);
  const formId = params.id;

  const [form, setForm] = useState<FormRecord | null>(null);
  const [elementsModalOpen, setElementsModalOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [session, setSession] = useState<DemoSession | null>(null);

  const tabParam = searchParams.get("tab");
  const initialTab: BuilderTopTab =
    tabParam === "workflow" || tabParam === "connect" ? tabParam : "content";
  const [activeTopTab, setActiveTopTab] = useState<BuilderTopTab>(initialTab);
  const [selection, setSelection] = useState<EditorSelection>({
    kind: "question",
    id: "",
  });
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [rightSidebarOpen, setRightSidebarOpen] = useState(true);
  const [designOpen, setDesignOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [contactsSyncOpen, setContactsSyncOpen] = useState(false);
  const [versionHistoryOpen, setVersionHistoryOpen] = useState(false);
  const [modeSetupModal, setModeSetupModal] = useState<FormMode | null>(null);
  const [copilotSidebarOpen, setCopilotSidebarOpen] = useState(true);
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [a11yOpen, setA11yOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [comments, setComments] = useState<string[]>([
    "Check question clarity before publishing.",
  ]);
  const [commentInput, setCommentInput] = useState("");
  const [infoModal, setInfoModal] = useState<{ title: string; body: string } | null>(
    null
  );

  const [saving, setSaving] = useState(false);
  const [saveState, setSaveState] = useState<
    "idle" | "dirty" | "saving" | "saved" | "failed"
  >("idle");
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const retryTimerRef = useRef<number | null>(null);
  const dirtyRef = useRef(false);
  const inFlightSaveRef = useRef<Promise<boolean> | null>(null);
  const flushRef = useRef<(() => Promise<boolean>) | null>(null);
  const saveSeqRef = useRef(0);
  const latestFormRef = useRef<FormRecord | null>(null);

  // Interactive Preview state
  const [previewStep, setPreviewStep] = useState<number>(-1);
  const [previewAnswers, setPreviewAnswers] = useState<Record<string, string>>({});
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [logicModalOpen, setLogicModalOpen] = useState(false);
  const [publishModalOpen, setPublishModalOpen] = useState(false);
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);

  const showToast = useCallback((msg: string, type: "success" | "error" = "success") => {
    setToast({ msg, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(t);
  }, [toast]);
  const [copilotPrompt, setCopilotPrompt] = useState("");
  const [canUndo, setCanUndo] = useState(false);
  const pastFormsRef = useRef<FormRecord[]>([]);

  useEffect(() => {
    const t = window.setTimeout(() => setSession(demoAuth.getSession()), 0);
    api
      .getForm(formId)
      .then((data) => {
        setForm(data);
        latestFormRef.current = data;
        if (initialSelectRef.current === "welcome") {
          setSelection({ kind: "welcome" });
        } else if (initialSelectRef.current === "ending") {
          setSelection({ kind: "ending" });
        } else if (
          initialSelectRef.current &&
          data.questions.some((q) => q.id === initialSelectRef.current)
        ) {
          setSelection({ kind: "question", id: initialSelectRef.current });
        } else if (data.questions.length > 0) {
          setSelection({ kind: "question", id: data.questions[0].id });
        }
        setLoading(false);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Failed to load form");
        setLoading(false);
      });
    return () => {
      window.clearTimeout(t);
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
      if (retryTimerRef.current) window.clearTimeout(retryTimerRef.current);
    };
  }, [formId]);

  useEffect(() => {
    if (saveState !== "dirty" && saveState !== "saving" && saveState !== "failed") {
      return;
    }
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [saveState]);

  const flushSave = useCallback(
    async (statusOverride?: "draft" | "published"): Promise<boolean> => {
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      if (retryTimerRef.current) {
        window.clearTimeout(retryTimerRef.current);
        retryTimerRef.current = null;
      }
      if (statusOverride && latestFormRef.current) {
        latestFormRef.current = { ...latestFormRef.current, status: statusOverride };
        dirtyRef.current = true;
      }
      if (inFlightSaveRef.current) {
        dirtyRef.current = true;
        return inFlightSaveRef.current;
      }

      const run = (async (): Promise<boolean> => {
        let allOk = true;
        while (dirtyRef.current) {
          const target = latestFormRef.current;
          if (!target) break;
          dirtyRef.current = false;
          const seq = ++saveSeqRef.current;
          setSaving(true);
          setSaveState("saving");
          try {
            const updated = await api.updateForm(target.id, {
              title: target.title,
              description: target.description,
              theme: target.theme,
              questions: target.questions,
              status: target.status,
            });
            if (!dirtyRef.current && seq === saveSeqRef.current) {
              setForm(updated);
              latestFormRef.current = updated;
              setSavedAt(new Date().toLocaleTimeString());
              setSaveState("saved");
              setError(null);
            }
          } catch (err) {
            allOk = false;
            dirtyRef.current = true;
            setSaveState("failed");
            setError(err instanceof Error ? err.message : "Autosave failed");
            retryTimerRef.current = window.setTimeout(() => {
              void flushRef.current?.();
            }, 2500);
            break;
          }
        }
        setSaving(false);
        return allOk;
      })();

      inFlightSaveRef.current = run;
      try {
        return await run;
      } finally {
        inFlightSaveRef.current = null;
      }
    },
    [],
  );

  useEffect(() => {
    flushRef.current = () => flushSave();
  }, [flushSave]);

  const scheduleAutosave = (nextForm: FormRecord, skipHistory = false) => {
    if (!skipHistory && latestFormRef.current) {
      pastFormsRef.current = [...pastFormsRef.current.slice(-29), latestFormRef.current];
      setCanUndo(true);
    }
    setForm(nextForm);
    latestFormRef.current = nextForm;
    dirtyRef.current = true;
    setSaveState("dirty");
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    if (retryTimerRef.current) {
      window.clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
    saveTimerRef.current = window.setTimeout(() => {
      void flushSave();
    }, 450);
  };

  const handleUndo = () => {
    if (pastFormsRef.current.length === 0) return;
    const prev = pastFormsRef.current[pastFormsRef.current.length - 1];
    pastFormsRef.current = pastFormsRef.current.slice(0, -1);
    setCanUndo(pastFormsRef.current.length > 0);
    scheduleAutosave(prev, true);
  };

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-white text-[#29252B] text-[13px]">
        <Loader2 className="h-5 w-5 animate-spin mr-2" /> Loading editor...
      </div>
    );
  }

  if (!form) {
    return (
      <div className="h-screen flex flex-col items-center justify-center bg-white text-[#29252B] p-6">
        <p className="text-[16px] font-medium">{error || "Form not found"}</p>
        <Link href="/workspace" className="mt-3 text-[13px] underline">
          Back to Workspace
        </Link>
      </div>
    );
  }

  const welcome: WelcomeScreen = form.theme.welcomeScreen || DEFAULT_WELCOME;
  const ending: EndingScreen = form.theme.endingScreen || DEFAULT_ENDING;

  const activeQuestion =
    selection.kind === "question"
      ? form.questions.find((q) => q.id === selection.id) || form.questions[0]
      : null;

  const handleAddQuestion = (type: QuestionType, variant?: string) => {
    const newQ = createDefaultQuestion(type, variant);
    const next = { ...form, questions: [...form.questions, newQ] };
    scheduleAutosave(next);
    setSelection({ kind: "question", id: newQ.id });
    showToast(`Added ${(variant || type).replace("_", " ")} question`);
  };

  const handleDuplicateQuestion = (id: string) => {
    const idx = form.questions.findIndex((q) => q.id === id);
    if (idx < 0) return;
    const orig = form.questions[idx];
    const copy: QuestionItem = {
      ...orig,
      id: `q-${Date.now()}`,
      title: orig.title ? `${orig.title} (Copy)` : "",
      children: orig.children?.map((c, cIdx) => ({
        ...c,
        id: `q-${Date.now()}-${cIdx}-${Math.random().toString(36).slice(2, 5)}`,
      })),
    };
    const nextQs = [...form.questions];
    nextQs.splice(idx + 1, 0, copy);
    scheduleAutosave({ ...form, questions: nextQs });
    setSelection({ kind: "question", id: copy.id });
    showToast("Question duplicated");
  };

  const handleDeleteQuestion = (id: string) => {
    if (form.questions.length <= 1) {
      showToast("Form must have at least one question", "error");
      return;
    }
    const nextQs = form.questions.filter((q) => q.id !== id);
    scheduleAutosave({ ...form, questions: nextQs });
    if (selection.kind === "question" && selection.id === id) {
      setSelection({ kind: "question", id: nextQs[0].id });
    }
    showToast("Question deleted");
  };

  const handleUpdateChild = (
    parentId: string,
    childId: string,
    patch: Partial<QuestionItem>
  ) => {
    const nextQs = form.questions.map((q) => {
      if (q.id !== parentId) return q;
      return {
        ...q,
        children: (q.children || []).map((c) =>
          c.id === childId ? { ...c, ...patch } : c
        ),
      };
    });
    scheduleAutosave({ ...form, questions: nextQs });
  };

  const handleAddChild = (parentId: string) => {
    const newChild = createDefaultQuestion("short_text");
    newChild.title = "New field";
    newChild.placeholder = "Type your answer...";
    const nextQs = form.questions.map((q) =>
      q.id === parentId
        ? { ...q, children: [...(q.children || []), newChild] }
        : q
    );
    scheduleAutosave({ ...form, questions: nextQs });
    setSelection({ kind: "question", id: parentId, childId: newChild.id });
  };

  const handleDeleteChild = (parentId: string, childId: string) => {
    const nextQs = form.questions.map((q) => {
      if (q.id !== parentId) return q;
      const children = q.children || [];
      if (children.length <= 1) return q;
      return { ...q, children: children.filter((c) => c.id !== childId) };
    });
    scheduleAutosave({ ...form, questions: nextQs });
    if (
      selection.kind === "question" &&
      selection.id === parentId &&
      selection.childId === childId
    ) {
      setSelection({ kind: "question", id: parentId });
    }
  };

  const handleReorderChild = (
    parentId: string,
    fromIdx: number,
    toIdx: number
  ) => {
    const nextQs = form.questions.map((q) => {
      if (q.id !== parentId || !q.children) return q;
      const copy = [...q.children];
      const [moved] = copy.splice(fromIdx, 1);
      copy.splice(toIdx, 0, moved);
      return { ...q, children: copy };
    });
    scheduleAutosave({ ...form, questions: nextQs });
  };

  const handleReorderQuestions = (activeId: string, overId: string) => {
    const oldIdx = form.questions.findIndex((q) => q.id === activeId);
    const newIdx = form.questions.findIndex((q) => q.id === overId);
    if (oldIdx < 0 || newIdx < 0) return;
    const nextQs = arrayMove(form.questions, oldIdx, newIdx);
    scheduleAutosave({ ...form, questions: nextQs });
  };

  const handleUpdateQuestion = (id: string, patch: Partial<QuestionItem>) => {
    const nextQs = form.questions.map((q) =>
      q.id === id ? { ...q, ...patch } : q
    );
    scheduleAutosave({ ...form, questions: nextQs });
  };

  const handleUpdateTheme = (patch: Partial<FormTheme>) => {
    scheduleAutosave({ ...form, theme: { ...form.theme, ...patch } });
  };

  const handlePublishToggle = async () => {
    const nextStatus = form.status === "published" ? "draft" : "published";
    const ok = await flushSave(nextStatus);
    if (ok && nextStatus === "published") {
      setPublishModalOpen(true);
      showToast("Form published & live!");
    } else if (ok) {
      showToast("Form moved to draft");
    } else {
      showToast("Failed to update publish status", "error");
    }
  };

  const publicUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/f/${form.slug}`
      : `/f/${form.slug}`;

  const formLang = normalizeFormLanguage(form.theme.language);
  const t = getFormStrings(form.theme.language);

  const previewQ =
    previewStep >= 0 && previewStep < form.questions.length
      ? form.questions[previewStep]
      : null;

  const handleShareClick = async () => {
    if (form.status !== "published") {
      await handlePublishToggle();
    } else {
      setPublishModalOpen(true);
    }
  };

  const handlePreviewNext = () => {
    if (!previewQ) return;
    const validateField = (item: QuestionItem, raw: string): string | null => {
      const val = raw.trim();
      if (item.required && !val) {
        return item.title
          ? `"${item.title}" is required.`
          : "This question is required.";
      }
      if (!val) return null;
      if (item.type === "email" && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(val)) {
        return t.invalidEmail;
      }
      if (item.type === "number" && Number.isNaN(Number(val))) {
        return t.invalidNumber;
      }
      if (item.variant === "phone") {
        const digits = val.replace(/\D/g, "");
        if (digits.length < 7 || digits.length > 15) {
          return "Please enter a valid phone number.";
        }
      }
      return null;
    };

    if (previewQ.children && previewQ.children.length > 0) {
      for (const child of previewQ.children) {
        const msg = validateField(child, previewAnswers[child.id] || "");
        if (msg) {
          setPreviewError(msg);
          return;
        }
      }
    } else {
      const msg = validateField(previewQ, previewAnswers[previewQ.id] || "");
      if (msg) {
        setPreviewError(msg);
        return;
      }
    }
    setPreviewError(null);

    const ans = (previewAnswers[previewQ.id] || "").trim();
    const matchedRule = (previewQ.logicRules || []).find((r) => r.answer === ans);
    const jumpTarget = matchedRule?.jumpToQuestionId || previewQ.alwaysGoTo || "";
    if (jumpTarget === "__END__") {
      setPreviewStep(form.questions.length);
      return;
    }
    if (jumpTarget) {
      const idx = form.questions.findIndex((q) => q.id === jumpTarget);
      if (idx > previewStep) {
        setPreviewStep(idx);
        return;
      }
    }
    setPreviewStep((s) => s + 1);
  };

  return (
    <div className="h-screen w-full overflow-hidden flex flex-col bg-white text-[#29252B]">
      {/* Top 50px Header */}
      <BuilderHeader
        formId={form.id}
        title={form.title}
        onTitleChange={(title) => scheduleAutosave({ ...form, title })}
        activeTab={activeTopTab}
        onTabChange={setActiveTopTab}
        status={form.status}
        slug={form.slug}
        saving={saving}
        saveState={saveState}
        savedAt={savedAt}
        onRetrySave={() => void flushSave()}
        onNavigateWorkspace={() => {
          void flushSave().then((saved) => {
            if (saved) router.push("/workspace");
          });
        }}
        onPublishToggle={handlePublishToggle}
        onShareClick={handleShareClick}
        onOpenComingSoon={(label) =>
          setInfoModal({
            title: label,
            body:
              label === "Editor Help"
                ? "Click any question title or description to edit inline. Drag questions in the left Pages panel to reorder. Changes autosave to SQLite."
                : "All local workspace features are free to use in this educational clone.",
          })
        }
        session={session}
      />

      {error && (
        <div className="bg-rose-50 border-b border-rose-200 px-4 py-1.5 text-[12px] text-rose-700">
          {error}
        </div>
      )}

      {/* Main 3-Panel Editor Body */}
      {activeTopTab === "content" ? (
        <div className="flex-1 flex min-h-0 p-[14px] gap-[14px] overflow-hidden">
          <BuilderCopilotSidebar
            open={copilotSidebarOpen}
            onCollapse={() => setCopilotSidebarOpen(false)}
            onRunCommand={async (cmd) => {
              const res = await api.aiCopilot({
                command: cmd,
                questions: form.questions,
                theme: form.theme,
              });
              scheduleAutosave({
                ...form,
                questions: res.questions,
                theme: res.theme,
              });
              if (res.questions.length > form.questions.length) {
                const last = res.questions[res.questions.length - 1];
                setSelection({ kind: "question", id: last.id });
              }
              return res.summary;
            }}
          />

          <LeftPagesPanel
            questions={form.questions}
            selection={selection}
            welcomeEnabled={welcome.enabled}
            layoutMode={form.theme.layoutMode || "universal"}
            formMode={form.theme.formMode || "universal"}
            onChangeLayoutMode={(mode) => handleUpdateTheme({ layoutMode: mode })}
            onChangeFormMode={(mode) => {
              handleUpdateTheme({ formMode: mode });
              if (mode !== "universal") {
                setModeSetupModal(mode);
              }
            }}
            onSelect={setSelection}
            onAddQuestion={handleAddQuestion}
            onOpenAddModal={() => setElementsModalOpen(true)}
            onDuplicateQuestion={handleDuplicateQuestion}
            onDeleteQuestion={handleDeleteQuestion}
            onReorderQuestions={handleReorderQuestions}
            onReorderChild={handleReorderChild}
            onDeleteChild={handleDeleteChild}
            onEnableWelcome={() => {
              handleUpdateTheme({
                welcomeScreen: { ...welcome, enabled: true },
              });
              setSelection({ kind: "welcome" });
            }}
            onOpenAiModal={() => setCopilotSidebarOpen(true)}
          />

          {/* Center Editor */}
          <main className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
            <EditorToolbar
              device={device}
              onDeviceChange={setDevice}
              rightSidebarOpen={rightSidebarOpen}
              contactsSynced={
                form.theme.syncToContacts !== false &&
                form.questions.some(
                  (q) =>
                    q.type === "email" ||
                    Boolean(q.contactProperty) ||
                    (q.children || []).some(
                      (c) => c.type === "email" || Boolean(c.contactProperty)
                    )
                )
              }
              onToggleRightSidebar={() => setRightSidebarOpen((o) => !o)}
              canUndo={canUndo}
              onUndo={handleUndo}
              onAddQuestion={handleAddQuestion}
              onOpenAddModal={() => setElementsModalOpen(true)}
              onOpenDesign={() => setDesignOpen(true)}
              onOpenPreview={() => {
                setPreviewAnswers({});
                setPreviewError(null);
                setPreviewStep(welcome.enabled ? -1 : 0);
                setPreviewOpen(true);
              }}
              onOpenAccessibility={() => setA11yOpen(true)}
              onOpenVersionHistory={() => setVersionHistoryOpen(true)}
              onOpenLanguage={() => setLangOpen(true)}
              onOpenSettings={() => setSettingsOpen(true)}
              onOpenContactsSync={() => setContactsSyncOpen(true)}
            />

            <CentralCanvas
              device={device}
              onDeviceChange={setDevice}
              theme={form.theme}
              questions={form.questions}
              selection={selection}
              welcome={welcome}
              ending={ending}
              responseCount={form.responseCount}
              onSelectQuestion={(id) => setSelection({ kind: "question", id })}
              onUpdateQuestion={handleUpdateQuestion}
              onUpdateChild={handleUpdateChild}
              onSelectChild={(childId) =>
                activeQuestion &&
                setSelection({ kind: "question", id: activeQuestion.id, childId })
              }
              onUpdateWelcome={(patch) =>
                handleUpdateTheme({ welcomeScreen: { ...welcome, ...patch } })
              }
              onUpdateEnding={(patch) =>
                handleUpdateTheme({ endingScreen: { ...ending, ...patch } })
              }
            />
          </main>

          {/* Right Settings Panel */}
          {rightSidebarOpen && (
            <RightSettingsPanel
              question={activeQuestion}
              selection={selection}
              welcome={welcome}
              ending={ending}
              onUpdateWelcome={(patch) =>
                handleUpdateTheme({ welcomeScreen: { ...welcome, ...patch } })
              }
              onUpdateEnding={(patch) =>
                handleUpdateTheme({ endingScreen: { ...ending, ...patch } })
              }
              onOpenSettings={() => setSettingsOpen(true)}
              onUpdateQuestion={handleUpdateQuestion}
              onUpdateChild={handleUpdateChild}
              onAddChild={handleAddChild}
              onDeleteChild={handleDeleteChild}
              onSelectChild={(childId) =>
                activeQuestion &&
                setSelection({ kind: "question", id: activeQuestion.id, childId })
              }
              onOpenLogic={() => setLogicModalOpen(true)}
              onOpenComments={() => setCommentsOpen(true)}
              onOpenHelp={() =>
                setInfoModal({
                  title: "Question Settings",
                  body: "Toggle Required, Multiple selection, Randomize, Other/None options, and vertical alignment. All settings persist to SQLite and apply in the live form.",
                })
              }
            />
          )}
        </div>
      ) : activeTopTab === "workflow" ? (
        <main className="flex-1 overflow-y-auto bg-[#F6F6F6] p-6 sm:p-10">
          <div className="mx-auto max-w-[820px] space-y-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="space-y-1.5">
                <div className="inline-flex items-center gap-2 rounded-full border border-[#E7D8FA] bg-[#F5EEFD] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#7C3AED]">
                  <GitBranch className="h-3 w-3" />
                  Workflow &amp; Logic
                </div>
                <h2 className="text-[26px] sm:text-[30px] font-bold tracking-[-0.03em] text-[#191919] leading-tight">
                  Form Flow &amp; Logic Overview
                </h2>
                <p className="text-[14px] font-normal text-[#666666] leading-relaxed">
                  Click any step below to edit it in Content, or add conditional branches to route respondents.
                </p>
              </div>
              <div className="flex items-center gap-2.5 shrink-0">
                <span className="hidden sm:inline-flex items-center rounded-full border border-[#E5E5E5] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#555555]">
                  {form.questions.length} {form.questions.length === 1 ? "step" : "steps"} ·{" "}
                  {form.questions.reduce((acc, q) => acc + (q.logicRules?.length || 0), 0)} branches
                </span>
                <button
                  type="button"
                  onClick={() => setActiveTopTab("content")}
                  className="rounded-[10px] bg-[#29252B] px-4 py-2.5 text-[13px] font-semibold tracking-[-0.01em] text-white shadow-xs hover:bg-[#3C323F] transition-all"
                >
                  Back to Content
                </button>
              </div>
            </div>

            <div className="relative space-y-3.5 pt-1">
              {welcome.enabled && (
                <button
                  type="button"
                  onClick={() => {
                    setSelection({ kind: "welcome" });
                    setActiveTopTab("content");
                  }}
                  className="group w-full flex items-center justify-between rounded-[14px] border border-[#E5E5E5] bg-white p-4 sm:p-5 text-left shadow-[0_1px_2px_rgba(25,25,25,0.03)] hover:border-[#8F43EE] hover:shadow-[0_4px_14px_rgba(143,67,238,0.08)] transition-all"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#F5EEFD] text-[12px] font-bold text-[#7C3AED]">
                      W
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[15px] font-semibold tracking-[-0.015em] text-[#191919]">
                        Welcome Screen: {welcome.title}
                      </p>
                      <p className="text-[12.5px] font-normal text-[#666666] mt-0.5">
                        Entry screen · Click to edit in Content
                      </p>
                    </div>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[#888888] group-hover:text-[#7C3AED] group-hover:translate-x-0.5 transition-all" />
                </button>
              )}

              {form.questions.map((q, idx) => {
                const rules = q.logicRules || [];
                const answerOptions =
                  q.options && q.options.length > 0
                    ? q.options
                    : q.type === "yes_no"
                    ? ["Yes", "No"]
                    : [];
                const formattedType = q.type
                  .split("_")
                  .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
                  .join(" ");
                return (
                  <div
                    key={q.id}
                    className="rounded-[14px] border border-[#E5E5E5] bg-white p-4 sm:p-5 space-y-3.5 shadow-[0_1px_2px_rgba(25,25,25,0.03)] hover:border-[#D3C4E8] transition-all"
                  >
                    <div className="flex items-start sm:items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setSelection({ kind: "question", id: q.id });
                          setActiveTopTab("content");
                        }}
                        className="flex items-start sm:items-center gap-3.5 text-left hover:opacity-85 transition-opacity min-w-0"
                      >
                        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#F5EEFD] text-[13px] font-bold text-[#7C3AED]">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="text-[15.5px] font-semibold tracking-[-0.015em] text-[#191919] leading-snug">
                            {q.title || "Untitled question"}
                          </p>
                          <div className="mt-1.5 flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1 rounded-md bg-[#F4F4F5] px-2 py-0.5 text-[11.5px] font-medium text-[#555555]">
                              <GitBranch className="h-3 w-3 text-[#8F43EE]" />
                              {formattedType}
                            </span>
                            <span
                              className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11.5px] font-medium ${
                                q.required
                                  ? "bg-[#F5EEFD] text-[#6D28D9]"
                                  : "bg-[#F5F5F7] text-[#666666]"
                              }`}
                            >
                              {q.required ? "Required" : "Optional"}
                            </span>
                            {rules.length > 0 && (
                              <span className="inline-flex items-center rounded-md bg-[#EFF8F7] px-2 py-0.5 text-[11.5px] font-semibold text-[#1F7A70]">
                                {rules.length} {rules.length === 1 ? "branch" : "branches"}
                              </span>
                            )}
                          </div>
                        </div>
                      </button>

                      {answerOptions.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            const nextTarget =
                              form.questions[idx + 1]?.id || "__END__";
                            const nextRules = [
                              ...rules,
                              {
                                answer: answerOptions[0],
                                jumpToQuestionId: nextTarget,
                              },
                            ];
                            const updated = form.questions.map((item) =>
                              item.id === q.id
                                ? { ...item, logicRules: nextRules }
                                : item
                            );
                            scheduleAutosave({ ...form, questions: updated });
                          }}
                          className="shrink-0 rounded-[9px] border border-[#E5E5E5] bg-[#FAFAFB] px-3 py-1.5 text-[12.5px] font-semibold text-[#29252B] hover:border-[#8F43EE] hover:bg-[#F5EEFD] hover:text-[#6D28D9] transition-colors"
                        >
                          + Add branch
                        </button>
                      )}
                    </div>

                    {rules.length > 0 && (
                      <div className="space-y-2.5 border-t border-[#F0F0F0] pt-3.5">
                        {rules.map((rule, rIdx) => (
                          <div
                            key={rIdx}
                            className="flex flex-wrap items-center gap-2.5 rounded-[10px] border border-[#EFEFF1] bg-[#FAF9FB] px-3.5 py-2.5 text-[13px]"
                          >
                            <span className="font-medium text-[#666666]">If answer is</span>
                            <select
                              value={rule.answer}
                              onChange={(e) => {
                                const nextRules = rules.map((r, i) =>
                                  i === rIdx
                                    ? { ...r, answer: e.target.value }
                                    : r
                                );
                                scheduleAutosave({
                                  ...form,
                                  questions: form.questions.map((item) =>
                                    item.id === q.id
                                      ? { ...item, logicRules: nextRules }
                                      : item
                                  ),
                                });
                              }}
                              className="rounded-[8px] border border-[#E2E1E6] bg-white px-2.5 py-1.5 text-[13px] font-medium text-[#191919] focus:border-[#8F43EE] focus:outline-none"
                            >
                              {answerOptions.map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                            <span className="font-medium text-[#666666]">jump to</span>
                            <select
                              value={rule.jumpToQuestionId}
                              onChange={(e) => {
                                const nextRules = rules.map((r, i) =>
                                  i === rIdx
                                    ? { ...r, jumpToQuestionId: e.target.value }
                                    : r
                                );
                                scheduleAutosave({
                                  ...form,
                                  questions: form.questions.map((item) =>
                                    item.id === q.id
                                      ? { ...item, logicRules: nextRules }
                                      : item
                                  ),
                                });
                              }}
                              className="rounded-[8px] border border-[#E2E1E6] bg-white px-2.5 py-1.5 text-[13px] font-medium text-[#191919] focus:border-[#8F43EE] focus:outline-none"
                            >
                              {form.questions
                                .filter((_, qIdx) => qIdx > idx)
                                .map((targetQ) => (
                                  <option key={targetQ.id} value={targetQ.id}>
                                    {form.questions.indexOf(targetQ) + 1}.{" "}
                                    {targetQ.title || "Untitled"}
                                  </option>
                                ))}
                              <option value="__END__">Ending Screen A</option>
                            </select>
                            <button
                              type="button"
                              onClick={() => {
                                const nextRules = rules.filter(
                                  (_, i) => i !== rIdx
                                );
                                scheduleAutosave({
                                  ...form,
                                  questions: form.questions.map((item) =>
                                    item.id === q.id
                                      ? { ...item, logicRules: nextRules }
                                      : item
                                  ),
                                });
                              }}
                              className="ml-auto text-[12.5px] font-medium text-rose-600 hover:text-rose-700 hover:underline"
                            >
                              Remove
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

              <button
                type="button"
                onClick={() => {
                  setSelection({ kind: "ending" });
                  setActiveTopTab("content");
                }}
                className="group w-full flex items-center justify-between rounded-[14px] border border-[#E5E5E5] bg-white p-4 sm:p-5 text-left shadow-[0_1px_2px_rgba(25,25,25,0.03)] hover:border-[#1F7A70] hover:shadow-[0_4px_14px_rgba(31,122,112,0.08)] transition-all"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#EFF8F7] text-[#1F7A70]">
                    <Check className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-[15px] font-semibold tracking-[-0.015em] text-[#191919]">
                      Ending Screen A: {ending.title}
                    </p>
                    <p className="text-[12.5px] font-normal text-[#666666] mt-0.5">
                      Completion screen · Click to customize
                    </p>
                  </div>
                </div>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#888888] group-hover:text-[#1F7A70] group-hover:translate-x-0.5 transition-all" />
              </button>
            </div>
          </div>
        </main>
      ) : (
        <ShareConnectView
          formId={form.id}
          formTitle={form.title}
          slug={form.slug}
          status={form.status}
          publicUrl={publicUrl}
          webhookUrl={form.theme.webhookUrl || ""}
          onUpdateWebhookUrl={(url) => handleUpdateTheme({ webhookUrl: url })}
          onPublishForm={handlePublishToggle}
          onBackToContent={() => setActiveTopTab("content")}
        />
      )}

      {/* Design Drawer */}
      <DesignDrawer
        open={designOpen}
        theme={form.theme}
        onChange={handleUpdateTheme}
        onClose={() => setDesignOpen(false)}
      />

      {/* Full Interactive Preview Modal */}
      {previewOpen && (
        <div
          className="fixed inset-0 z-50 flex flex-col bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Form preview"
        >
          <div className="flex items-center justify-between text-white pb-3">
            <div className="flex items-center gap-2 rounded-full border border-white/15 bg-[#241E26]/90 px-3 py-1.5 shadow-xl backdrop-blur-md">
              <button
                type="button"
                onClick={() => setDevice("desktop")}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-medium transition-colors ${
                  device === "desktop" ? "bg-white text-[#29252B]" : "text-white/80 hover:bg-white/10"
                }`}
                aria-label="Desktop preview"
              >
                <Monitor className="h-3.5 w-3.5" />
                <span>Desktop</span>
              </button>
              <button
                type="button"
                onClick={() => setDevice("mobile")}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-medium transition-colors ${
                  device === "mobile" ? "bg-white text-[#29252B]" : "text-white/80 hover:bg-white/10"
                }`}
                aria-label="Mobile preview"
              >
                <Smartphone className="h-3.5 w-3.5" />
                <span>Mobile</span>
              </button>
              <span className="h-4 w-px bg-white/20" />
              <button
                type="button"
                onClick={() => {
                  setPreviewAnswers({});
                  setPreviewError(null);
                  setPreviewStep(welcome.enabled ? -1 : 0);
                }}
                aria-label="Restart preview"
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[12px] text-white/80 hover:bg-white/10 transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Restart</span>
              </button>
            </div>
            <button
              type="button"
              onClick={() => setPreviewOpen(false)}
              aria-label="Close preview"
              className="rounded-full bg-white/10 p-2 text-white hover:bg-white/20 transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 flex items-center justify-center overflow-hidden p-4">
            <div
              style={{
                backgroundColor: form.theme.background || "#FFFFFF",
                color: form.theme.textColor || "#29252B",
              }}
              className={`relative flex flex-col justify-center transition-all duration-200 ${
                device === "mobile"
                  ? "w-[344px] h-[min(700px,82vh)] rounded-[42px] border-[6px] border-[#29252B] px-6 py-10 shadow-[0_24px_70px_rgba(0,0,0,0.45)] overflow-y-auto"
                  : "w-full max-w-[1040px] h-full rounded-[16px] p-10 shadow-2xl overflow-y-auto"
              }`}
            >
              {device === "mobile" && (
                <>
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 h-[18px] w-[88px] rounded-full bg-[#29252B]"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-2.5 left-1/2 -translate-x-1/2 h-[4px] w-[108px] rounded-full bg-current/20"
                  />
                </>
              )}
              {previewStep === -1 ? (
                <div className="space-y-4 text-center">
                  <h2 className="text-[28px] font-normal">{welcome.title}</h2>
                  <p className="text-[15px] opacity-75">{welcome.description}</p>
                  <button
                    type="button"
                    onClick={() => setPreviewStep(0)}
                    className="rounded-[8px] px-5 py-2.5 text-[14px] font-medium"
                    style={{
                      backgroundColor: form.theme.accentColor || "#3C323F",
                      color: form.theme.buttonTextColor || "#FFFFFF",
                    }}
                  >
                    {welcome.buttonText || "Start"}
                  </button>
                </div>
              ) : !previewQ ? (
                <div className="space-y-3 text-center">
                  <Check className="mx-auto h-8 w-8 text-[#1F7A70]" />
                  <h2 className="text-[26px] font-normal">{ending.title}</h2>
                  <p className="text-[14px] opacity-75">{ending.description}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewAnswers({});
                      setPreviewStep(welcome.enabled ? -1 : 0);
                    }}
                    className="mt-2 rounded-[8px] border border-current/25 px-4 py-2 text-[13px]"
                  >
                    Restart preview
                  </button>
                </div>
              ) : (
                <div className="space-y-4 max-w-lg mx-auto w-full">
                  <p className="text-[12px] opacity-65">
                    Question {previewStep + 1} of {form.questions.length}
                    {previewQ.required && " *"}
                  </p>
                  <h2 className="text-[24px] font-normal">
                    {previewQ.title || "Untitled question"}
                  </h2>
                  {previewQ.description && (
                    <p className="text-[14px] opacity-75">{previewQ.description}</p>
                  )}

                  {previewQ.children && previewQ.children.length > 0 ? (
                    <div className="space-y-4 pt-1">
                      {previewQ.children.map((child) => {
                        const ph =
                          child.placeholder?.trim() ||
                          (child.type === "email"
                            ? "name@example.com"
                            : child.variant === "phone"
                            ? "(201) 555-0123"
                            : "Type your answer...");
                        return (
                          <div key={child.id}>
                            <label className="block text-[12.5px] font-medium opacity-80 mb-1">
                              {child.title}
                              {child.required && " *"}
                            </label>
                            {child.type === "multiple_choice" &&
                            child.variant === "dropdown" ? (
                              <select
                                value={previewAnswers[child.id] || ""}
                                onChange={(e) => {
                                  setPreviewAnswers({
                                    ...previewAnswers,
                                    [child.id]: e.target.value,
                                  });
                                  setPreviewError(null);
                                }}
                                className="w-full rounded-[8px] border border-current/30 bg-transparent px-3 py-2 text-[14px]"
                              >
                                <option value="">Select...</option>
                                {(child.options || []).map((opt) => (
                                  <option key={opt} value={opt} className="text-[#191919]">
                                    {opt}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <input
                                type={child.type === "email" ? "email" : "text"}
                                value={previewAnswers[child.id] || ""}
                                onChange={(e) => {
                                  setPreviewAnswers({
                                    ...previewAnswers,
                                    [child.id]: e.target.value,
                                  });
                                  setPreviewError(null);
                                }}
                                placeholder={ph}
                                className="w-full border-b border-current/35 bg-transparent py-1.5 text-[15px] focus:outline-none"
                              />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <>
                      {previewQ.variant === "dropdown" ? (
                        <select
                          value={previewAnswers[previewQ.id] || ""}
                          onChange={(e) => {
                            setPreviewAnswers({
                              ...previewAnswers,
                              [previewQ.id]: e.target.value,
                            });
                            setPreviewError(null);
                          }}
                          className="w-full rounded-[8px] border border-current/30 bg-black/20 px-3.5 py-2.5 text-[15px] focus:outline-none"
                        >
                          <option value="">{t.selectOption}</option>
                          {previewQ.options.map((opt) => (
                            <option key={opt} value={opt} className="text-[#191919]">
                              {opt}
                            </option>
                          ))}
                        </select>
                      ) : (previewQ.type === "multiple_choice" ||
                        previewQ.type === "yes_no") && (
                        <div className="space-y-2 pt-1">
                          {[
                            ...previewQ.options,
                            ...(previewQ.otherOption ? ["Other"] : []),
                            ...(previewQ.noneOption ? ["None of the above"] : []),
                          ].map((opt) => {
                            const active = previewAnswers[previewQ.id] === opt;
                            return (
                              <button
                                key={opt}
                                type="button"
                                onClick={() => {
                                  setPreviewAnswers({
                                    ...previewAnswers,
                                    [previewQ.id]: opt,
                                  });
                                  setPreviewError(null);
                                }}
                                className={`w-full rounded-[8px] border px-3.5 py-2 text-left text-[14px] ${
                                  active
                                    ? "border-current bg-current/15 font-medium"
                                    : "border-current/25 hover:bg-current/5"
                                }`}
                              >
                                {opt}
                              </button>
                            );
                          })}
                        </div>
                      )}

                      {(previewQ.type === "short_text" ||
                        previewQ.type === "email" ||
                        previewQ.type === "number" ||
                        previewQ.type === "date") && (
                        <input
                          type={
                            previewQ.type === "email"
                              ? "email"
                              : previewQ.type === "number"
                              ? "number"
                              : previewQ.type === "date"
                              ? "date"
                              : "text"
                          }
                          value={previewAnswers[previewQ.id] || ""}
                          onChange={(e) => {
                            setPreviewAnswers({
                              ...previewAnswers,
                              [previewQ.id]: e.target.value,
                            });
                            setPreviewError(null);
                          }}
                          placeholder={previewQ.placeholder?.trim() || t.typeAnswer}
                          className="w-full border-b border-current/35 bg-transparent py-2 text-[18px] focus:outline-none"
                        />
                      )}

                      {previewQ.type === "long_text" && (
                        <textarea
                          rows={3}
                          value={previewAnswers[previewQ.id] || ""}
                          onChange={(e) => {
                            setPreviewAnswers({
                              ...previewAnswers,
                              [previewQ.id]: e.target.value,
                            });
                            setPreviewError(null);
                          }}
                          placeholder={previewQ.placeholder?.trim() || t.typeAnswer}
                          className="w-full rounded-[8px] border border-current/30 bg-transparent p-2.5 text-[15px] focus:outline-none"
                        />
                      )}

                      {previewQ.type === "rating" && (
                        <div className="flex flex-wrap gap-1.5">
                          {(previewQ.variant === "nps"
                            ? Array.from({ length: 11 }, (_, i) => String(i))
                            : previewQ.variant === "opinion_scale"
                            ? Array.from(
                                {
                                  length: Math.max(
                                    2,
                                    (previewQ.scaleMax ?? 7) -
                                      (previewQ.scaleMin ?? 1) +
                                      1
                                  ),
                                },
                                (_, i) => String((previewQ.scaleMin ?? 1) + i)
                              )
                            : ["1", "2", "3", "4", "5"]
                          ).map((n) => (
                            <button
                              key={n}
                              type="button"
                              onClick={() => {
                                setPreviewAnswers({
                                  ...previewAnswers,
                                  [previewQ.id]: n,
                                });
                                setPreviewError(null);
                              }}
                              className={`h-9 min-w-9 px-2 rounded-[8px] border text-[13px] ${
                                previewAnswers[previewQ.id] === n
                                  ? "border-current bg-current/20 font-semibold"
                                  : "border-current/30"
                              }`}
                            >
                              {n}
                            </button>
                          ))}
                        </div>
                      )}
                    </>
                  )}

                  {previewError && (
                    <p className="text-[12px] text-amber-400">{previewError}</p>
                  )}

                  <div className="pt-2">
                    <button
                      type="button"
                      onClick={handlePreviewNext}
                      className="inline-flex items-center gap-1.5 rounded-[8px] px-4 py-2 text-[13px] font-medium"
                      style={{
                        backgroundColor: form.theme.accentColor || "#3C323F",
                        color: form.theme.buttonTextColor || "#FFFFFF",
                      }}
                    >
                      <span>
                        {previewStep === form.questions.length - 1
                          ? t.submit
                          : t.ok}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Accessibility Audit Modal */}
      <AccessibilityAuditModal
        open={a11yOpen}
        theme={form.theme}
        questions={form.questions}
        onClose={() => setA11yOpen(false)}
      />

      {/* Version History Modal */}
      <VersionHistoryModal
        open={versionHistoryOpen}
        formId={form.id}
        onClose={() => setVersionHistoryOpen(false)}
        onRestored={(restored) => {
          setForm(restored);
          if (restored.questions[0]) {
            setSelection({ kind: "question", id: restored.questions[0].id });
          }
        }}
      />

      {/* Language Modal */}
      {langOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-xs rounded-[12px] border border-[#E5E5E5] bg-white p-5 shadow-xl space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-semibold">Form Language</h2>
              <button
                type="button"
                onClick={() => setLangOpen(false)}
                className="rounded p-1 text-[#666666]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-1">
              {FORM_LANGUAGES.map((l) => (
                <button
                  key={l.value}
                  type="button"
                  onClick={() => {
                    handleUpdateTheme({ language: l.value });
                    setLangOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-[7px] px-3 py-2 text-[13px] transition-colors ${
                    formLang === l.value
                      ? "bg-[#F3EEFF] font-semibold text-[#6D28D9]"
                      : "hover:bg-[#F6F6F6]"
                  }`}
                >
                  <span>
                    {l.nativeLabel}{" "}
                    {l.nativeLabel !== l.label && (
                      <span className="text-[11.5px] opacity-65">({l.label})</span>
                    )}
                  </span>
                  {formLang === l.value && <Check className="h-3.5 w-3.5 text-[#6D28D9]" />}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Comments Drawer */}
      {commentsOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-black/30"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-[300px] h-full bg-white border-l border-[#E5E5E5] p-5 flex flex-col justify-between shadow-xl">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-[#E5E5E5]">
                <h2 className="text-[15px] font-semibold">Comments</h2>
                <button
                  type="button"
                  onClick={() => setCommentsOpen(false)}
                  className="rounded p-1 text-[#666666]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mt-4 space-y-2.5">
                {comments.map((c, i) => (
                  <div
                    key={i}
                    className="rounded-[8px] border border-[#E5E5E5] bg-[#FAFAFA] p-2.5 text-[12.5px]"
                  >
                    {c}
                  </div>
                ))}
              </div>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!commentInput.trim()) return;
                setComments((prev) => [...prev, commentInput.trim()]);
                setCommentInput("");
              }}
              className="flex gap-2 pt-3 border-t border-[#E5E5E5]"
            >
              <input
                type="text"
                value={commentInput}
                onChange={(e) => setCommentInput(e.target.value)}
                placeholder="Add a note..."
                className="flex-1 rounded-[7px] border border-[#E5E5E5] px-2.5 py-1.5 text-[12.5px]"
              />
              <button
                type="submit"
                className="rounded-[7px] bg-[#3C323F] px-2.5 py-1.5 text-white"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Form Settings Modal */}
      <FormSettingsModal
        open={settingsOpen}
        form={form}
        onClose={() => setSettingsOpen(false)}
        onSave={(themePatch) => handleUpdateTheme(themePatch)}
      />

      {/* Mode Setup Modal (Lead Qualification / Knowledge Quiz / Match Quiz) */}
      {modeSetupModal && modeSetupModal !== "universal" && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#29252B]/60 p-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-[680px] rounded-[16px] bg-white p-6 shadow-2xl text-[#29252B]">
            <div className="flex items-center justify-between pb-3 border-b border-[#EFEFEF]">
              <span className="text-[12px] font-medium text-[#666666] uppercase tracking-wider">
                {modeSetupModal === "lead_qualification"
                  ? "Lead qualification mode"
                  : modeSetupModal === "knowledge_quiz"
                  ? "Knowledge quiz mode"
                  : "Match quiz mode"}
              </span>
              <button
                type="button"
                onClick={() => setModeSetupModal(null)}
                className="rounded p-1 text-[#666666] hover:bg-[#F3F3F3]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              <div className="md:col-span-6 space-y-3">
                <h2 className="text-[22px] font-normal tracking-tight">
                  {modeSetupModal === "lead_qualification"
                    ? "Lead qualification"
                    : modeSetupModal === "knowledge_quiz"
                    ? "Knowledge quiz"
                    : "Match quiz"}
                </h2>
                <p className="text-[13px] leading-relaxed text-[#555555]">
                  {modeSetupModal === "lead_qualification"
                    ? "Generate questions and lead scoring with AI. Identify and find out which potential customers are the best match for your business."
                    : modeSetupModal === "knowledge_quiz"
                    ? "Create scored quiz questions with correct answers and instant score calculation."
                    : "Generate questions and matching rules to personalize results and endings for your customers."}
                </p>
                <div className="pt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const q1 = createDefaultQuestion("multiple_choice");
                      const q2 = createDefaultQuestion("email");
                      if (modeSetupModal === "lead_qualification") {
                        q1.title = "What is your monthly team budget?";
                        q1.options = ["Less than $50", "$50–$100", "$100+"];
                        q1.calculations = [
                          { answer: "$100+", operation: "add", amount: "50" },
                          { answer: "$50–$100", operation: "add", amount: "25" },
                        ];
                        q2.title = "What is your business email?";
                      } else if (modeSetupModal === "knowledge_quiz") {
                        q1.title = "Which protocol does FormField MCP expose?";
                        q1.options = ["JSON-RPC 2.0", "SOAP XML", "FTP"];
                        q1.calculations = [
                          { answer: "JSON-RPC 2.0", operation: "add", amount: "10" },
                        ];
                        q2.title = "Enter your email for your score report";
                      } else {
                        q1.title = "Which tier fits your workflow best?";
                        q1.options = ["Gold", "Silver"];
                        q1.calculations = [
                          { answer: "Gold", operation: "add", amount: "100" },
                          { answer: "Silver", operation: "add", amount: "50" },
                        ];
                        q2.title = "Where should we send your personalized match?";
                      }
                      const nextQs = [...form.questions, q1, q2];
                      scheduleAutosave({
                        ...form,
                        questions: nextQs,
                        theme: { ...form.theme, formMode: modeSetupModal },
                      });
                      setSelection({ kind: "question", id: q1.id });
                      setModeSetupModal(null);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#29252B] px-4 py-2 text-[12.5px] font-medium text-white hover:bg-[#3B323F]"
                  >
                    <span>
                      {modeSetupModal === "lead_qualification"
                        ? "Set up lead qualification"
                        : modeSetupModal === "knowledge_quiz"
                        ? "Set up knowledge quiz"
                        : "Set up recommendation quiz"}
                    </span>
                  </button>
                  {modeSetupModal === "match_quiz" && (
                    <button
                      type="button"
                      onClick={() => {
                        const q1 = createDefaultQuestion("multiple_choice");
                        q1.title = "How do you prefer to build workflows?";
                        q1.options = ["Visual & Fast", "Automated & Data-driven"];
                        q1.calculations = [
                          { answer: "Visual & Fast", operation: "add", amount: "10" },
                          { answer: "Automated & Data-driven", operation: "add", amount: "20" },
                        ];
                        const nextQs = [...form.questions, q1];
                        scheduleAutosave({
                          ...form,
                          questions: nextQs,
                          theme: { ...form.theme, formMode: "match_quiz" },
                        });
                        setSelection({ kind: "question", id: q1.id });
                        setModeSetupModal(null);
                      }}
                      className="rounded-[8px] border border-[#E5E5E5] bg-[#F7F7F8] px-3.5 py-2 text-[12.5px] font-medium text-[#29252B] hover:bg-[#EFEFEF]"
                    >
                      Set up personality quiz
                    </button>
                  )}
                </div>
              </div>

              <div
                className={`md:col-span-6 rounded-[14px] p-5 space-y-3 ${
                  modeSetupModal === "match_quiz"
                    ? "bg-[#C9E1F8]"
                    : "bg-[#EAD3FA]"
                }`}
              >
                <div className="rounded-[8px] bg-white px-3.5 py-2 text-[12px] font-medium shadow-xs">
                  {modeSetupModal === "lead_qualification"
                    ? "Generating lead scores..."
                    : modeSetupModal === "knowledge_quiz"
                    ? "Scoring correct answers..."
                    : "Generate matching rules"}
                </div>
                <div className="rounded-[10px] bg-white p-3 space-y-2 shadow-xs text-[11.5px]">
                  <span
                    className={`inline-block rounded px-2 py-0.5 text-[10px] font-semibold ${
                      modeSetupModal === "match_quiz"
                        ? "bg-[#D8ECFF] text-[#1D4ED8]"
                        : "bg-[#F3E8FF] text-[#6B21A8]"
                    }`}
                  >
                    IF THE ANSWER IS:
                  </span>
                  <div className="rounded border border-[#8F43EE]/50 px-2.5 py-1.5 font-medium">
                    A · {modeSetupModal === "match_quiz" ? "Gold" : "Less than 50"}
                  </div>
                  <div className="rounded border border-[#E5E5E5] px-2.5 py-1.5 text-[#666666]">
                    B · {modeSetupModal === "match_quiz" ? "Silver" : "50–100"}
                  </div>
                </div>
                <div className="rounded-[10px] bg-white p-3 shadow-xs text-[12px]">
                  <span
                    className={`inline-block rounded px-2 py-0.5 text-[10px] font-semibold mb-1.5 ${
                      modeSetupModal === "match_quiz"
                        ? "bg-[#D8ECFF] text-[#1D4ED8]"
                        : "bg-[#F3E8FF] text-[#6B21A8]"
                    }`}
                  >
                    THEN
                  </span>
                  <p className="font-medium">
                    {modeSetupModal === "lead_qualification"
                      ? "High priority lead"
                      : modeSetupModal === "knowledge_quiz"
                      ? "+10 Quiz points"
                      : "Show gold"}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Template AI Modal */}
      {aiModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-[12px] border border-[#E6DAF5] bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-[#29252B]">
                Formfield AI Copilot
              </h2>
              <button
                type="button"
                onClick={() => setAiModalOpen(false)}
                className="rounded p-1 text-[#666666]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2 text-[12.5px] text-[#666666]">
              Edit this form live with natural-language commands (with Undo support):
            </p>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const cmd = copilotPrompt.trim();
                if (!cmd) return;
                setCopilotPrompt("");
                setAiModalOpen(false);
                try {
                  const res = await api.aiCopilot({
                    command: cmd,
                    questions: form.questions,
                    theme: form.theme,
                  });
                  scheduleAutosave({
                    ...form,
                    questions: res.questions,
                    theme: res.theme,
                  });
                  if (res.questions.length > form.questions.length) {
                    const last = res.questions[res.questions.length - 1];
                    setSelection({ kind: "question", id: last.id });
                  }
                } catch (err) {
                  setError(
                    err instanceof Error ? err.message : "Copilot command failed"
                  );
                }
              }}
              className="mt-3 flex gap-2"
            >
              <input
                type="text"
                value={copilotPrompt}
                onChange={(e) => setCopilotPrompt(e.target.value)}
                placeholder='e.g. "Add rating", "Switch to dark"'
                className="flex-1 rounded-[8px] border border-[#DCDCE0] px-3 py-1.5 text-[12.5px] focus:border-[#8F43EE] focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-[8px] bg-[#3C323F] px-3 py-1.5 text-[12px] font-medium text-white hover:bg-[#29252B]"
              >
                Apply
              </button>
            </form>
            <div className="mt-3 space-y-2">
              <button
                type="button"
                onClick={() => {
                  handleAddQuestion("multiple_choice");
                  setAiModalOpen(false);
                }}
                className="w-full rounded-[8px] border border-[#E5E5E5] px-3 py-2 text-left text-[12.5px] hover:bg-[#F6F6F6]"
              >
                + Add Multiple Choice question
              </button>
              <button
                type="button"
                onClick={() => {
                  handleAddQuestion("rating");
                  setAiModalOpen(false);
                }}
                className="w-full rounded-[8px] border border-[#E5E5E5] px-3 py-2 text-left text-[12.5px] hover:bg-[#F6F6F6]"
              >
                + Add Rating (1–5) question
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Info Modal */}
      {infoModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-[12px] border border-[#E5E5E5] bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-semibold">{infoModal.title}</h2>
              <button
                type="button"
                onClick={() => setInfoModal(null)}
                className="rounded p-1 text-[#666666]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2 text-[12.5px] text-[#666666]">{infoModal.body}</p>
          </div>
        </div>
      )}

      <TurnResponsesToContactsModal
        open={contactsSyncOpen}
        questions={form.questions}
        syncEnabled={form.theme.syncToContacts !== false}
        onClose={() => setContactsSyncOpen(false)}
        onSave={(syncEnabled, mappings) => {
          const propByQid = new Map(mappings.map((m) => [m.questionId, m.property]));
          const nextQuestions = form.questions.map((q) => {
            if (q.children && q.children.length > 0) {
              return {
                ...q,
                children: q.children.map((c) => ({
                  ...c,
                  contactProperty: propByQid.get(c.id) || "",
                })),
              };
            }
            return {
              ...q,
              contactProperty: propByQid.get(q.id) || "",
            };
          });
          scheduleAutosave({
            ...form,
            questions: nextQuestions,
            theme: { ...form.theme, syncToContacts: syncEnabled },
          });
        }}
      />

      {/* Shared Form Elements / Import Questions / Create with AI Modal */}
      <FormElementsModal
        open={elementsModalOpen}
        initialTab="elements"
        busy={false}
        onClose={() => setElementsModalOpen(false)}
        onSelectElement={(payload: SelectedElementPayload) => {
          if (payload.special === "welcome") {
            handleUpdateTheme({
              welcomeScreen: { ...welcome, enabled: true },
            });
            setSelection({ kind: "welcome" });
            setElementsModalOpen(false);
            return;
          }
          if (payload.special === "ending") {
            setSelection({ kind: "ending" });
            setElementsModalOpen(false);
            return;
          }
          const createdQuestions = buildQuestionsFromElement(payload);
          const nextQuestions = [...form.questions, ...createdQuestions];
          scheduleAutosave({ ...form, questions: nextQuestions });
          setSelection({ kind: "question", id: createdQuestions[0].id });
          setElementsModalOpen(false);
        }}
        onImportQuestions={(imported) => {
          if (imported.length === 0) return;
          const nextQuestions = [...form.questions, ...imported];
          scheduleAutosave({ ...form, questions: nextQuestions });
          setSelection({ kind: "question", id: imported[0].id });
          setElementsModalOpen(false);
        }}
        onGenerateWithAI={async (promptText) => {
          const created = await api.generateFormFromPrompt(promptText);
          setElementsModalOpen(false);
          router.push(`/builder/${created.id}`);
        }}
      />

      {/* Logic Rules Modal */}
      <LogicModal
        open={logicModalOpen}
        questions={form.questions}
        initialQuestionId={activeQuestion?.id}
        onClose={() => setLogicModalOpen(false)}
        onSave={(updatedQuestions) =>
          scheduleAutosave({ ...form, questions: updatedQuestions })
        }
      />

      {/* Share & Publish Celebration Modal */}
      <ShareModal
        open={publishModalOpen}
        formTitle={form.title}
        slug={form.slug}
        publicUrl={publicUrl}
        onClose={() => setPublishModalOpen(false)}
        onOpenConnectTab={() => setActiveTopTab("connect")}
      />

      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
            role="status"
            aria-live="polite"
            className={`fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-full px-4 py-2 text-[12.5px] font-medium shadow-xl border ${
              toast.type === "error"
                ? "border-rose-300 bg-rose-950 text-rose-100"
                : "border-white/10 bg-[#29252B] text-white"
            }`}
          >
            {toast.type === "error" ? (
              <AlertCircle className="h-3.5 w-3.5 text-rose-400 shrink-0" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
            )}
            <span>{toast.msg}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function BuilderPage() {
  return (
    <Suspense
      fallback={
        <div className="h-screen flex items-center justify-center bg-white text-[#29252B] text-[13px]">
          Loading editor...
        </div>
      }
    >
      <BuilderContent />
    </Suspense>
  );
}
