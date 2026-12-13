"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { arrayMove } from "@dnd-kit/sortable";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  Loader2,
  X,
  Monitor,
  Smartphone,
  ArrowRight,
  Check,
  Copy,
  GitBranch,
  Send,
  Sparkles,
  ExternalLink,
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

  const [activeTopTab, setActiveTopTab] = useState<BuilderTopTab>("content");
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
  const [formLang, setFormLang] = useState("English");
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [comments, setComments] = useState<string[]>([
    "Check question clarity before publishing.",
  ]);
  const [commentInput, setCommentInput] = useState("");
  const [infoModal, setInfoModal] = useState<{ title: string; body: string } | null>(
    null
  );
  const [copiedCode, setCopiedCode] = useState(false);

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
  const [publishCopied, setPublishCopied] = useState(false);
  const [copilotPrompt, setCopilotPrompt] = useState("");
  const [canUndo, setCanUndo] = useState(false);
  const pastFormsRef = useRef<FormRecord[]>([]);
  const reducedMotion = useReducedMotion();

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

  const handleAddQuestion = (type: QuestionType) => {
    const newQ = createDefaultQuestion(type);
    const next = { ...form, questions: [...form.questions, newQ] };
    scheduleAutosave(next);
    setSelection({ kind: "question", id: newQ.id });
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
  };

  const handleDeleteQuestion = (id: string) => {
    if (form.questions.length <= 1) return;
    const nextQs = form.questions.filter((q) => q.id !== id);
    scheduleAutosave({ ...form, questions: nextQs });
    if (selection.kind === "question" && selection.id === id) {
      setSelection({ kind: "question", id: nextQs[0].id });
    }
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
      setPublishCopied(false);
      setPublishModalOpen(true);
    }
  };

  const publicUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/f/${form.slug}`
      : `/f/${form.slug}`;

  const previewQ =
    previewStep >= 0 && previewStep < form.questions.length
      ? form.questions[previewStep]
      : null;

  const handleShareClick = async () => {
    if (form.status !== "published") {
      await handlePublishToggle();
    } else {
      setPublishCopied(false);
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
        return "Please enter a valid email address.";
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
          <div className="mx-auto max-w-3xl space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-[20px] font-medium text-[#29252B]">
                  Form Flow &amp; Logic Overview
                </h2>
                <p className="text-[13px] text-[#666666]">
                  Click any step below to jump directly to editing it in Content.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveTopTab("content")}
                className="rounded-[8px] bg-[#3C323F] px-4 py-2 text-[12.5px] font-medium text-white"
              >
                Back to Content
              </button>
            </div>

            <div className="space-y-3 pt-2">
              {welcome.enabled && (
                <button
                  type="button"
                  onClick={() => {
                    setSelection({ kind: "welcome" });
                    setActiveTopTab("content");
                  }}
                  className="w-full flex items-center justify-between rounded-[12px] border border-[#E5E5E5] bg-white p-4 text-left hover:border-[#3C323F]"
                >
                  <span className="text-[13.5px] font-medium">
                    Welcome Screen: {welcome.title}
                  </span>
                  <ArrowRight className="h-4 w-4 text-[#666666]" />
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
                return (
                  <div
                    key={q.id}
                    className="rounded-[12px] border border-[#E5E5E5] bg-white p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => {
                          setSelection({ kind: "question", id: q.id });
                          setActiveTopTab("content");
                        }}
                        className="flex items-center gap-3 text-left hover:opacity-80"
                      >
                        <GitBranch className="h-4 w-4 text-[#8F43EE]" />
                        <div>
                          <p className="text-[13.5px] font-medium text-[#29252B]">
                            {idx + 1}. {q.title || "Untitled question"}
                          </p>
                          <p className="text-[11.5px] text-[#666666]">
                            {q.type.replace("_", " ")} ·{" "}
                            {q.required ? "Required" : "Optional"}
                          </p>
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
                          className="rounded-[7px] border border-[#E5E5E5] px-2.5 py-1 text-[12px] font-medium text-[#29252B] hover:bg-[#F6F6F6]"
                        >
                          + Add branch
                        </button>
                      )}
                    </div>

                    {rules.length > 0 && (
                      <div className="space-y-2 border-t border-[#F0F0F0] pt-3">
                        {rules.map((rule, rIdx) => (
                          <div
                            key={rIdx}
                            className="flex flex-wrap items-center gap-2 text-[12.5px]"
                          >
                            <span className="text-[#666666]">If answer is</span>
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
                              className="rounded-[6px] border border-[#E5E5E5] bg-white px-2 py-1 text-[#29252B]"
                            >
                              {answerOptions.map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                            <span className="text-[#666666]">jump to</span>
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
                              className="rounded-[6px] border border-[#E5E5E5] bg-white px-2 py-1 text-[#29252B]"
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
                              className="ml-auto text-[12px] text-rose-600 hover:underline"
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
                className="w-full flex items-center justify-between rounded-[12px] border border-[#E5E5E5] bg-white p-4 text-left hover:border-[#3C323F]"
              >
                <span className="text-[13.5px] font-medium">
                  Ending Screen A: {ending.title}
                </span>
                <Check className="h-4 w-4 text-[#1F7A70]" />
              </button>
            </div>
          </div>
        </main>
      ) : (
        <main className="flex-1 overflow-y-auto bg-[#F6F6F6] p-6 sm:p-10">
          <div className="mx-auto max-w-2xl rounded-[12px] border border-[#E5E5E5] bg-white p-6 space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-[18px] font-medium text-[#29252B]">
                Share &amp; Connect
              </h2>
              <button
                type="button"
                onClick={() => setActiveTopTab("content")}
                className="rounded-[8px] bg-[#3C323F] px-3.5 py-1.5 text-[12px] font-medium text-white"
              >
                Back to Content
              </button>
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#666666] mb-1.5">
                Public Respondent URL
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  readOnly
                  value={publicUrl}
                  className="flex-1 rounded-[7px] border border-[#E5E5E5] bg-[#FAFAFA] px-3 py-2 text-[13px]"
                />
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(publicUrl);
                    setCopiedCode(true);
                    setTimeout(() => setCopiedCode(false), 1800);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-[7px] bg-[#3C323F] px-3.5 py-2 text-[12px] font-medium text-white"
                >
                  <Copy className="h-3.5 w-3.5" />
                  <span>{copiedCode ? "Copied" : "Copy"}</span>
                </button>
              </div>
            </div>

            <div className="border-t border-[#EFEFEF] pt-4">
              <label className="block text-[12px] font-medium text-[#666666] mb-1">
                Webhook URL (Live HTTP POST on submit)
              </label>
              <p className="text-[11.5px] text-[#888888] mb-2">
                Dispatches a JSON payload with formId, responseId, and answers whenever a respondent submits.
              </p>
              <input
                type="url"
                value={form.theme.webhookUrl || ""}
                onChange={(e) =>
                  handleUpdateTheme({ webhookUrl: e.target.value })
                }
                placeholder="https://your-endpoint.example.com/webhook"
                className="w-full rounded-[8px] border border-[#E5E5E5] bg-white px-3 py-2 text-[12.5px] focus:border-[#3C323F] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#666666] mb-1.5">
                Embed Snippet
              </label>
              <pre className="rounded-[8px] border border-[#E5E5E5] bg-[#FAFAFA] p-3 text-[11.5px] overflow-x-auto text-[#29252B]">
                {`<iframe src="${publicUrl}" width="100%" height="560" style="border:0;"></iframe>`}
              </pre>
            </div>

            <div className="pt-2 flex gap-3">
              <Link
                href={`/f/${form.slug}`}
                target="_blank"
                className="rounded-[7px] border border-[#E5E5E5] px-4 py-2 text-[12.5px] font-medium hover:bg-[#F6F6F6]"
              >
                Open Live Form →
              </Link>
              <Link
                href={`/results/${form.id}`}
                className="rounded-[7px] border border-[#E5E5E5] px-4 py-2 text-[12.5px] font-medium hover:bg-[#F6F6F6]"
              >
                View Results →
              </Link>
            </div>
          </div>
        </main>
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
                      {(previewQ.type === "multiple_choice" ||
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
                          placeholder={previewQ.placeholder?.trim() || "Type your answer..."}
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
                          placeholder={previewQ.placeholder?.trim() || "Type your answer..."}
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
                          ? "Submit"
                          : "OK"}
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
              {["English", "Español", "Français", "Deutsch"].map((l) => (
                <button
                  key={l}
                  type="button"
                  onClick={() => {
                    setFormLang(l);
                    setLangOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-[7px] px-3 py-2 text-[13px] ${
                    formLang === l
                      ? "bg-[#EBEBEB] font-medium"
                      : "hover:bg-[#F6F6F6]"
                  }`}
                >
                  <span>{l}</span>
                  {formLang === l && <Check className="h-3.5 w-3.5" />}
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

      {/* Publish Celebration & Unique Public Link Modal */}
      <AnimatePresence>
        {publishModalOpen && (
          <motion.div
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reducedMotion ? undefined : { opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#29252B]/60 p-4 backdrop-blur-[2px]"
            role="dialog"
            aria-modal="true"
            aria-label="Form published"
            onClick={(e) => {
              if (e.target === e.currentTarget) setPublishModalOpen(false);
            }}
          >
            <motion.div
              initial={
                reducedMotion
                  ? false
                  : { opacity: 0, scale: 0.92, x: 48 }
              }
              animate={{ opacity: 1, scale: 1, x: 0 }}
              exit={
                reducedMotion
                  ? undefined
                  : { opacity: 0, scale: 0.94, x: -32 }
              }
              transition={{ duration: 0.36, ease: [0.22, 1, 0.36, 1] }}
              className="relative w-full max-w-[460px] overflow-hidden rounded-[18px] border border-[#FBCFE8] bg-white shadow-[0_24px_60px_rgba(236,72,153,0.22)]"
            >
              {/* Pink Right-to-Left Animated Sweep Banner */}
              <div className="relative h-[108px] overflow-hidden bg-gradient-to-l from-[#EC4899] via-[#F472B6] to-[#BE185D] px-6 flex items-center justify-between text-white">
                {!reducedMotion && (
                  <motion.div
                    aria-hidden="true"
                    initial={{ x: "100%" }}
                    animate={{ x: "-100%" }}
                    transition={{
                      repeat: Infinity,
                      duration: 2.6,
                      ease: "linear",
                    }}
                    className="pointer-events-none absolute inset-y-0 w-1/2 bg-gradient-to-l from-transparent via-white/35 to-transparent skew-x-[-20deg]"
                  />
                )}
                <div className="relative z-10 flex items-center gap-3">
                  <motion.span
                    initial={reducedMotion ? false : { scale: 0.5, rotate: -15 }}
                    animate={{ scale: 1, rotate: 0 }}
                    transition={{ type: "spring", stiffness: 280, damping: 18 }}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-white/20 backdrop-blur-sm border border-white/30"
                  >
                    <Sparkles className="h-5 w-5 text-white" />
                  </motion.span>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-white/85">
                      Published &amp; Live
                    </p>
                    <h2 className="text-[20px] font-semibold leading-tight">
                      Your form is live!
                    </h2>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPublishModalOpen(false)}
                  aria-label="Close publish modal"
                  className="relative z-10 rounded-lg p-1.5 text-white/80 hover:bg-white/20 hover:text-white transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Unique Public Link Body */}
              <div className="p-6 space-y-4">
                <p className="text-[13.5px] leading-relaxed text-[#55525B]">
                  Anyone with this unique link can open your form and submit
                  responses right away—no login required.
                </p>

                <div className="flex items-center gap-2 rounded-[10px] border border-[#F3D0E3] bg-[#FFF5FA] p-1.5 pl-3">
                  <input
                    type="text"
                    readOnly
                    value={publicUrl}
                    aria-label="Unique public form link"
                    onClick={(e) => e.currentTarget.select()}
                    className="flex-1 min-w-0 bg-transparent text-[12.5px] font-medium text-[#29252B] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(publicUrl);
                      setPublishCopied(true);
                      window.setTimeout(() => setPublishCopied(false), 2000);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-[7px] bg-[#DB2777] px-3 py-1.5 text-[12px] font-medium text-white hover:bg-[#BE185D] transition-colors shrink-0"
                  >
                    {publishCopied ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy link</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setPublishModalOpen(false)}
                    className="rounded-[8px] px-3.5 py-2 text-[12.5px] font-medium text-[#55525B] hover:bg-[#F5F5F7]"
                  >
                    Back to editor
                  </button>
                  <Link
                    href={`/f/${form.slug}`}
                    target="_blank"
                    className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#3C323F] px-4 py-2 text-[12.5px] font-medium text-white hover:bg-[#29252B] transition-colors"
                  >
                    <span>Open live form</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </motion.div>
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
