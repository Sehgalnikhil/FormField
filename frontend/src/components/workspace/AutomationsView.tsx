"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Info,
  Mic,
  Send,
  Mail,
  Clock,
  MessageSquare,
  Filter,
  Play,
  Trash2,
  X,
  CheckCircle2,
  ArrowRight,
  Users,
  Zap,
} from "lucide-react";
import { api, AutomationRecord, FormRecord } from "@/lib/api";

export type TriggerCategory =
  | "form_submission"
  | "contact_created"
  | "scheduled";

export type DemoAutomation = AutomationRecord;

const TRIGGER_LABELS: Record<TriggerCategory, string> = {
  form_submission: "When form is submitted",
  contact_created: "When contact is updated",
  scheduled: "On specific date/time",
};

const ACTION_LABELS: Record<AutomationRecord["actionType"], string> = {
  send_email: "Send follow-up email",
  send_sms: "Send text message",
  add_contact: "Add contact to list",
  webhook: "Trigger webhook",
};

interface AutomationsViewProps {
  forms: FormRecord[];
  aiCollapsed?: boolean;
  onExpandAi?: () => void;
}

export function AutomationsView({
  forms,
  aiCollapsed = false,
  onExpandAi,
}: AutomationsViewProps) {
  const [automations, setAutomations] = useState<AutomationRecord[]>([]);
  const [selectedCategory, setSelectedCategory] =
    useState<TriggerCategory>("form_submission");
  const [createOpen, setCreateOpen] = useState(false);
  const [learnOpen, setLearnOpen] = useState(false);
  const [messagesInfoOpen, setMessagesInfoOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Create modal state
  const [newName, setNewName] = useState("");
  const [newTrigger, setNewTrigger] =
    useState<TriggerCategory>("form_submission");
  const [newFormId, setNewFormId] = useState(forms[0]?.id || "");
  const [newAction, setNewAction] =
    useState<AutomationRecord["actionType"]>("send_email");
  const [newWebhookUrl, setNewWebhookUrl] = useState("");
  const [newListName, setNewListName] = useState("Prospect List");
  const [newRecipientEmail, setNewRecipientEmail] = useState("");

  useEffect(() => {
    let cancelled = false;
    api
      .listAutomations()
      .then((rows) => {
        if (!cancelled) setAutomations(rows);
      })
      .catch(() => {
        // ignore load error
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const counts = useMemo(
    () => ({
      form_submission: automations.filter(
        (a) => a.triggerType === "form_submission"
      ).length,
      contact_created: automations.filter(
        (a) => a.triggerType === "contact_created"
      ).length,
      scheduled: automations.filter((a) => a.triggerType === "scheduled")
        .length,
    }),
    [automations]
  );

  const visibleAutomations = useMemo(
    () => automations.filter((a) => a.triggerType === selectedCategory),
    [automations, selectedCategory]
  );

  const openCreateModal = (presetTrigger?: TriggerCategory) => {
    setNewTrigger(presetTrigger || selectedCategory);
    setNewFormId(forms[0]?.id || "");
    setCreateOpen(true);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    try {
      const targetForm = forms.find((f) => f.id === newFormId) || forms[0];
      const config: Record<string, string> = {};
      if (newAction === "webhook" && newWebhookUrl.trim()) {
        config.webhookUrl = newWebhookUrl.trim();
      } else if (newAction === "add_contact" && newListName.trim()) {
        config.listName = newListName.trim();
      } else if (newAction === "send_email" && newRecipientEmail.trim()) {
        config.recipientEmail = newRecipientEmail.trim();
      }
      const created = await api.createAutomation({
        name:
          newName.trim() ||
          `${targetForm?.title || "All forms"} — ${ACTION_LABELS[newAction]}`,
        triggerType: newTrigger,
        formId: newTrigger === "form_submission" ? targetForm?.id || "" : "",
        actionType: newAction,
        config,
        active: true,
      });
      setAutomations((prev) => [created, ...prev]);
      setSelectedCategory(newTrigger);
      setNewName("");
      setNewWebhookUrl("");
      setCreateOpen(false);
      showToast(`Created automation "${created.name}"`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to create automation");
    } finally {
      setSubmitting(false);
    }
  };

  const toggleActive = async (item: AutomationRecord) => {
    const nextActive = !item.active;
    setAutomations((prev) =>
      prev.map((a) => (a.id === item.id ? { ...a, active: nextActive } : a))
    );
    try {
      const updated = await api.updateAutomation(item.id, { active: nextActive });
      setAutomations((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      showToast(nextActive ? "Automation enabled" : "Automation paused");
    } catch (err) {
      setAutomations((prev) =>
        prev.map((a) => (a.id === item.id ? { ...a, active: item.active } : a))
      );
      showToast(err instanceof Error ? err.message : "Failed to update automation");
    }
  };

  const runTest = async (id: string) => {
    try {
      const res = await api.runAutomation(id);
      setAutomations((prev) =>
        prev.map((a) => (a.id === id ? res.automation : a))
      );
      showToast(res.log.summary);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to run automation");
    }
  };

  const deleteAutomation = async (id: string) => {
    const prevSnapshot = automations;
    setAutomations((prev) => prev.filter((a) => a.id !== id));
    try {
      await api.deleteAutomation(id);
      showToast("Automation deleted");
    } catch (err) {
      setAutomations(prevSnapshot);
      showToast(err instanceof Error ? err.message : "Failed to delete automation");
    }
  };

  return (
    <div className="flex-1 flex min-h-0 bg-white border-t border-[#E5E5E5]">
      {/* Left Sidebar (matching exact Typeform Automations reference) */}
      <aside className="hidden md:flex w-[229px] shrink-0 flex-col justify-between border-r border-[#E5E5E5] bg-white px-3 py-3.5">
        <div>
          <button
            type="button"
            onClick={() => openCreateModal()}
            className="flex h-[36px] w-full items-center justify-center gap-1.5 rounded-[9px] bg-[#6D28D9] px-3 text-[13px] font-semibold text-white shadow-[0_2px_8px_rgba(109,40,217,0.24)] hover:bg-[#5B21B6] transition-all active:scale-[0.98]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Create automation</span>
          </button>

          <div className="my-3.5 h-px bg-[#EBEBEB]" />

          <div className="space-y-1">
            {[
              {
                id: "form_submission" as const,
                label: "Form submissions",
                count: counts.form_submission,
              },
              {
                id: "contact_created" as const,
                label: "Contact activity/updates",
                count: counts.contact_created,
              },
              {
                id: "scheduled" as const,
                label: "Specific date/time",
                count: counts.scheduled,
              },
            ].map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`flex w-full items-center justify-between rounded-[8px] px-2.5 py-2 text-[13px] transition-colors ${
                    active
                      ? "bg-[#F3EEFF] font-semibold text-[#29252B]"
                      : "font-medium text-[#555555] hover:bg-[#F6F6F6]"
                  }`}
                >
                  <span className="truncate">{cat.label}</span>
                  <span className="text-[12px] font-semibold text-[#666666]">{cat.count}</span>
                </button>
              );
            })}
          </div>

          <div className="my-3.5 h-px bg-[#EBEBEB]" />

          <button
            type="button"
            onClick={() => setMessagesInfoOpen(true)}
            className="flex w-full items-center justify-between rounded-[7px] px-2.5 py-2 text-[12.5px] text-[#444444] hover:bg-[#F6F6F6] transition-colors"
          >
            <span>Messages</span>
            <Info className="h-4 w-4 text-[#666666]" />
          </button>
        </div>

        {/* Bottom-mounted compact AI composer (shown when AI panel is collapsed) */}
        {aiCollapsed && (
          <button
            type="button"
            onClick={onExpandAi}
            className="flex h-[40px] w-full items-center justify-between rounded-[10px] border border-[#D8C7F3] bg-white px-3 text-left shadow-[0_1px_3px_rgba(0,0,0,0.03)] hover:border-[#B794EC] transition-colors"
          >
            <div className="flex items-center gap-2 text-[12.5px] text-[#777777]">
              <Mic className="h-3.5 w-3.5 text-[#777777]" />
              <span>Ask Formfield AI</span>
            </div>
            <span className="flex h-6 w-6 items-center justify-center rounded-[6px] bg-[#F4EDFC] text-[#8F43EE]">
              <Send className="h-3 w-3" />
            </span>
          </button>
        )}
      </aside>

      {/* Main White Content Area */}
      <main className="flex-1 overflow-y-auto bg-white flex flex-col">
        {visibleAutomations.length === 0 ? (
          /* Exact Reference Empty State */
          <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
            <div className="flex flex-col md:flex-row items-center gap-10 md:gap-12 max-w-[680px]">
              {/* Left Copy + CTA */}
              <div className="max-w-[300px] text-left">
                <h1 className="text-[25px] font-bold text-[#29252B] tracking-[-0.025em] leading-[1.22]">
                  Keep the conversation going
                </h1>
                <p className="mt-2.5 text-[14px] leading-[1.55] text-[#555555]">
                  Follow up with emails, text messages, and more actions when
                  someone completes a form.
                </p>
                <button
                  type="button"
                  onClick={() => openCreateModal()}
                  className="mt-5 inline-flex h-[38px] items-center gap-1.5 rounded-[9px] bg-[#6D28D9] px-4 text-[13px] font-semibold text-white shadow-[0_2px_8px_rgba(109,40,217,0.24)] hover:bg-[#5B21B6] transition-all active:scale-[0.98]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Create automation</span>
                </button>
                <p className="mt-3.5 text-[12px] text-[#666666]">
                  Or,{" "}
                  <button
                    type="button"
                    onClick={() => setLearnOpen(true)}
                    className="underline hover:text-[#29252B]"
                  >
                    learn about automations.
                  </button>
                </p>
              </div>

              {/* Right Visual Card (Recreated in HTML/CSS) */}
              <div
                aria-hidden="true"
                className="relative h-[206px] w-[290px] shrink-0 overflow-hidden rounded-[14px] border border-[#EFEFEF] p-4"
                style={{
                  background:
                    "linear-gradient(135deg, #EADCF8 0%, #F4E9F7 48%, #FBF0DF 100%)",
                }}
              >
                {/* Phone Mockup on Left */}
                <div className="absolute left-5 top-5 h-[185px] w-[124px] rounded-t-[20px] border-[4px] border-[#2C282D] bg-[#F7F1EB] shadow-md overflow-hidden">
                  <div className="relative h-[76px] w-full bg-[#4A3B31] overflow-hidden">
                    <div
                      className="absolute inset-0 opacity-85"
                      style={{
                        background:
                          "radial-gradient(circle at 60% 40%, #8C6248 0%, #3E2A1E 75%)",
                      }}
                    />
                    <span className="relative z-10 block pt-2 text-center text-[7px] font-semibold tracking-[0.14em] text-white/95">
                      ROAST &amp; GRIND
                    </span>
                  </div>
                  <div className="px-3 pt-4 text-left">
                    <p className="text-[11px] font-medium leading-[14px] text-[#8F3D4B]">
                      Thanks for filling out our form!
                    </p>
                  </div>
                </div>

                {/* Vertical Workflow Nodes on Right */}
                <div className="relative z-10 ml-[128px] mt-1 flex flex-col items-center">
                  {/* Node 1: Form completed */}
                  <div className="flex h-[34px] w-[132px] items-center gap-2 rounded-[8px] border border-[#E5E5E5] bg-white px-2.5 shadow-sm">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] bg-[#E8F1FD] text-[#2B6CB0]">
                      <Filter className="h-3 w-3" />
                    </span>
                    <span className="text-[10.5px] font-medium text-[#29252B] whitespace-nowrap">
                      Form completed
                    </span>
                  </div>

                  <span className="my-0.5 text-[9px] leading-none text-[#555555]">
                    ↕
                  </span>

                  {/* Node 2: Email */}
                  <div className="flex h-[34px] w-[132px] items-center gap-2 rounded-[8px] border border-[#E5E5E5] bg-white px-2.5 shadow-sm">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] bg-[#F4EDFC] text-[#8F43EE]">
                      <Mail className="h-3 w-3" />
                    </span>
                    <span className="h-1.5 w-16 rounded-full bg-[#D9D9DF]" />
                  </div>

                  <span className="my-0.5 text-[9px] leading-none text-[#555555]">
                    ↕
                  </span>

                  {/* Node 3: Delay */}
                  <div className="flex h-[34px] w-[132px] items-center gap-2 rounded-[8px] border border-[#E5E5E5] bg-white px-2.5 shadow-sm">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] bg-[#F1F1F3] text-[#555555]">
                      <Clock className="h-3 w-3" />
                    </span>
                    <span className="h-1.5 w-14 rounded-full bg-[#D9D9DF]" />
                  </div>

                  <span className="my-0.5 text-[9px] leading-none text-[#555555]">
                    ↕
                  </span>

                  {/* Node 4: Partial bottom node */}
                  <div className="flex h-[28px] w-[132px] items-center gap-2 rounded-[8px] border border-[#E5E5E5] bg-white px-2.5 shadow-sm">
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-[5px] bg-[#F4EDFC] text-[#8F43EE]">
                      <MessageSquare className="h-3 w-3" />
                    </span>
                    <span className="h-1.5 w-12 rounded-full bg-[#D9D9DF]" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Active Automations List for Selected Category */
          <div className="mx-auto w-full max-w-[980px] px-6 py-6">
            <div className="flex items-center justify-between border-b border-[#E5E5E5] pb-3">
              <div>
                <h1 className="text-[20px] font-normal text-[#29252B]">
                  {selectedCategory === "form_submission"
                    ? "Form submissions"
                    : selectedCategory === "contact_created"
                    ? "Contact activity/updates"
                    : "Specific date/time"}
                </h1>
                <p className="text-[12.5px] text-[#666666]">
                  {visibleAutomations.length} workflow
                  {visibleAutomations.length === 1 ? "" : "s"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => openCreateModal()}
                className="flex items-center gap-1.5 rounded-[7px] bg-[#3C323F] px-3 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#29252B]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Create automation</span>
              </button>
            </div>

            <div className="mt-4 divide-y divide-[#EFEFEF] rounded-[10px] border border-[#E5E5E5] bg-white">
              {visibleAutomations.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-[#FAFAFA]"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-[#F4EDFC] text-[#8F43EE]">
                      {item.actionType === "send_email" ? (
                        <Mail className="h-4 w-4" />
                      ) : item.actionType === "send_sms" ? (
                        <MessageSquare className="h-4 w-4" />
                      ) : item.actionType === "add_contact" ? (
                        <Users className="h-4 w-4" />
                      ) : (
                        <Zap className="h-4 w-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-[13.5px] font-medium text-[#29252B]">
                        {item.name}
                      </p>
                      <p className="flex flex-wrap items-center gap-1.5 text-[12px] text-[#666666]">
                        <span>{TRIGGER_LABELS[item.triggerType]}</span>
                        <ArrowRight className="h-3 w-3 text-[#999999]" />
                        {item.formId ? (
                          <Link
                            href={`/builder/${item.formId}`}
                            className="font-medium text-[#3C323F] hover:underline"
                          >
                            {item.formTitle}
                          </Link>
                        ) : (
                          <span className="font-medium text-[#3C323F]">
                            {item.formTitle}
                          </span>
                        )}
                        <span>·</span>
                        <span>{ACTION_LABELS[item.actionType]}</span>
                      </p>
                      {item.logs?.[0] && (
                        <p className="mt-1 truncate text-[11px] text-[#888888]">
                          Last run: {item.logs[0].summary}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <span className="text-[12px] text-[#666666]">
                      {item.runs} runs ·{" "}
                      {item.lastRunAt
                        ? new Date(item.lastRunAt).toLocaleTimeString([], {
                            hour: "2-digit",
                            minute: "2-digit",
                          })
                        : "Ready"}
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={item.active}
                      onClick={() => void toggleActive(item)}
                      className={`relative inline-flex h-[18px] w-[32px] items-center rounded-full transition-colors ${
                        item.active ? "bg-[#3C323F]" : "bg-[#D4D4D4]"
                      }`}
                    >
                      <span
                        className={`inline-block h-[14px] w-[14px] transform rounded-full bg-white transition-transform ${
                          item.active
                            ? "translate-x-[16px]"
                            : "translate-x-[2px]"
                        }`}
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => runTest(item.id)}
                      className="inline-flex items-center gap-1 rounded-[6px] border border-[#E5E5E5] px-2.5 py-1 text-[12px] text-[#29252B] hover:bg-[#F3F3F3]"
                    >
                      <Play className="h-3 w-3" />
                      Test
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteAutomation(item.id)}
                      className="rounded-[6px] p-1 text-[#777777] hover:bg-rose-50 hover:text-rose-600"
                      aria-label={`Delete ${item.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {/* Create Automation Modal */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleCreate}
            className="w-full max-w-md rounded-[12px] border border-[#E5E5E5] bg-white p-5 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-[#29252B]">
                Create automation
              </h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-[6px] p-1 text-[#666666] hover:bg-[#F3F3F3]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-[12px] font-medium text-[#29252B]">
                  Automation name
                </label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g., Follow up on new form submission"
                  className="mt-1 w-full rounded-[7px] border border-[#E5E5E5] px-3 py-2 text-[13px] focus:border-[#3C323F] focus:outline-none"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#29252B]">
                  Trigger
                </label>
                <select
                  value={newTrigger}
                  onChange={(e) =>
                    setNewTrigger(e.target.value as TriggerCategory)
                  }
                  className="mt-1 w-full rounded-[7px] border border-[#E5E5E5] px-3 py-2 text-[13px] focus:border-[#3C323F] focus:outline-none"
                >
                  <option value="form_submission">Form submissions</option>
                  <option value="contact_created">
                    Contact activity/updates
                  </option>
                  <option value="scheduled">Specific date/time</option>
                </select>
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#29252B]">
                  Form
                </label>
                <select
                  value={newFormId}
                  onChange={(e) => setNewFormId(e.target.value)}
                  className="mt-1 w-full rounded-[7px] border border-[#E5E5E5] px-3 py-2 text-[13px] focus:border-[#3C323F] focus:outline-none"
                >
                  {forms.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#29252B]">
                  Action
                </label>
                <select
                  value={newAction}
                  onChange={(e) =>
                    setNewAction(e.target.value as DemoAutomation["actionType"])
                  }
                  className="mt-1 w-full rounded-[7px] border border-[#E5E5E5] px-3 py-2 text-[13px] focus:border-[#3C323F] focus:outline-none"
                >
                  <option value="send_email">Send follow-up email</option>
                  <option value="send_sms">Send text message</option>
                  <option value="add_contact">Add contact to list</option>
                  <option value="webhook">Trigger webhook</option>
                </select>
              </div>

              {newAction === "webhook" && (
                <div>
                  <label className="block text-[12px] font-medium text-[#29252B]">
                    Webhook URL
                  </label>
                  <input
                    type="url"
                    required
                    value={newWebhookUrl}
                    onChange={(e) => setNewWebhookUrl(e.target.value)}
                    placeholder="https://example.com/webhook"
                    className="mt-1 w-full rounded-[7px] border border-[#E5E5E5] px-3 py-2 text-[13px] focus:border-[#3C323F] focus:outline-none"
                  />
                </div>
              )}

              {newAction === "add_contact" && (
                <div>
                  <label className="block text-[12px] font-medium text-[#29252B]">
                    Target contact list
                  </label>
                  <input
                    type="text"
                    value={newListName}
                    onChange={(e) => setNewListName(e.target.value)}
                    placeholder="Prospect List"
                    className="mt-1 w-full rounded-[7px] border border-[#E5E5E5] px-3 py-2 text-[13px] focus:border-[#3C323F] focus:outline-none"
                  />
                </div>
              )}

              {newAction === "send_email" && (
                <div>
                  <label className="block text-[12px] font-medium text-[#29252B]">
                    Recipient override (optional)
                  </label>
                  <input
                    type="email"
                    value={newRecipientEmail}
                    onChange={(e) => setNewRecipientEmail(e.target.value)}
                    placeholder="Defaults to respondent email"
                    className="mt-1 w-full rounded-[7px] border border-[#E5E5E5] px-3 py-2 text-[13px] focus:border-[#3C323F] focus:outline-none"
                  />
                </div>
              )}
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-[7px] border border-[#E5E5E5] px-3 py-1.5 text-[12.5px] text-[#29252B] hover:bg-[#F6F6F6]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-[7px] bg-[#3C323F] px-3.5 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#29252B] disabled:opacity-60"
              >
                {submitting ? "Creating..." : "Create automation"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Learn About Automations Modal */}
      {learnOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-[12px] border border-[#E5E5E5] bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-[#29252B]">
                About Automations (Demo)
              </h2>
              <button
                type="button"
                onClick={() => setLearnOpen(false)}
                className="rounded-[6px] p-1 text-[#666666] hover:bg-[#F3F3F3]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2.5 text-[13px] leading-relaxed text-[#555555]">
              Automations let you trigger follow-up emails, text messages, and
              contact updates whenever a respondent completes a Formfield form,
              a contact is updated, or on a scheduled date.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setLearnOpen(false);
                  openCreateModal();
                }}
                className="rounded-[7px] bg-[#3C323F] px-3.5 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#29252B]"
              >
                Create your first automation
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Messages Info Modal */}
      {messagesInfoOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-[12px] border border-[#E5E5E5] bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-[#29252B]">
                Messages (Demo)
              </h2>
              <button
                type="button"
                onClick={() => setMessagesInfoOpen(false)}
                className="rounded-[6px] p-1 text-[#666666] hover:bg-[#F3F3F3]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2.5 text-[13px] leading-relaxed text-[#555555]">
              Automated email and SMS message delivery is simulated in this
              educational demo. No external messages are sent.
            </p>
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setMessagesInfoOpen(false)}
                className="rounded-[7px] bg-[#3C323F] px-3.5 py-1.5 text-[12.5px] font-medium text-white"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-[8px] bg-[#29252B] px-3.5 py-2 text-[12.5px] text-white shadow-lg">
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
