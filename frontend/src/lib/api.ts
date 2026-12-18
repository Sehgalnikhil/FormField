export type QuestionType =
  | "short_text"
  | "long_text"
  | "multiple_choice"
  | "email"
  | "number"
  | "rating"
  | "yes_no"
  | "date";

export interface QuestionItem {
  id: string;
  type: QuestionType;
  title: string;
  description: string;
  required: boolean;
  options: string[];
  columns?: string[];
  multipleSelection?: boolean;
  randomize?: boolean;
  otherOption?: boolean;
  noneOption?: boolean;
  verticalAlignment?: boolean;
  mediaUrl?: string;
  variant?: string;
  placeholder?: string;
  customPlaceholder?: boolean;
  maxLengthEnabled?: boolean;
  maxLength?: number | null;
  contactProperty?: string;
  countryCode?: string;
  autofill?: boolean;
  scaleMin?: number;
  scaleMax?: number;
  leftLabel?: string;
  rightLabel?: string;
  groupId?: string;
  groupTitle?: string;
  children?: QuestionItem[];
  logicRules?: { answer: string; jumpToQuestionId: string }[];
  alwaysGoTo?: string;
  hideRules?: {
    sourceQuestionId: string;
    operator: "is" | "is_not" | "contains" | "not_contains";
    value: string;
  }[];
  calculations?: { answer: string; operation: "add" | "subtract"; amount: string }[];
}

export interface AutomationLog {
  id: string;
  status: string;
  summary: string;
  createdAt: string;
}

export interface AutomationRecord {
  id: string;
  name: string;
  triggerType: "form_submission" | "contact_created" | "scheduled";
  formId: string;
  formTitle: string;
  actionType: "send_email" | "send_sms" | "add_contact" | "webhook";
  config: Record<string, string>;
  active: boolean;
  runs: number;
  lastRunAt: string;
  createdAt: string;
  logs: AutomationLog[];
}

export interface PageRecord {
  id: string;
  title: string;
  slug: string;
  headline: string;
  subheadline: string;
  ctaLabel: string;
  embeddedFormId: string;
  embeddedFormTitle: string;
  embeddedFormSlug: string;
  themePreset: "plum" | "olive" | "midnight" | "paper";
  heroLayout: "split" | "centered" | "banner";
  accentColor: string;
  bgColor: string;
  highlights: string[];
  status: "draft" | "published";
  views: number;
  createdAt: string;
  updatedAt: string;
  embeddedForm?: FormRecord | null;
}

export interface FormVersionRecord {
  id: string;
  formId: string;
  versionNum: number;
  label: string;
  title: string;
  description: string;
  theme: FormTheme;
  questions: QuestionItem[];
  createdAt: string;
}

export interface WorkspaceInviteRecord {
  id: string;
  workspaceName: string;
  email: string;
  role: "admin" | "editor" | "viewer";
  status: string;
  token: string;
  createdAt: string;
}

export interface ContactRecord {
  id: string;
  name: string;
  email: string;
  source: "manual" | "imported" | "form";
  listName: string;
  createdAt: string;
}

export interface WelcomeScreen {
  enabled: boolean;
  title: string;
  description: string;
  buttonText: string;
  imageUrl?: string;
  showTimeToComplete?: boolean;
  showSubmissions?: boolean;
}

export interface EndingScreen {
  enabled: boolean;
  title: string;
  description: string;
  buttonText: string;
  buttonUrl?: string;
}

export interface FormTheme {
  background: string;
  textColor: string;
  accentColor: string;
  buttonTextColor: string;
  fontFamily?: string;
  backgroundImage?: string;
  welcomeScreen?: WelcomeScreen;
  endingScreen?: EndingScreen;
  multipleEndings?: EndingScreen[];
  maxResponses?: number | null;
  closeDate?: string;
  closedMessage?: string;
  bgOverlay?: "none" | "dark" | "light";
  webhookUrl?: string;
  layoutMode?: "universal" | "classic" | "card";
  syncToContacts?: boolean;
  showBranding?: boolean;
  showNavigationArrows?: boolean;
  showProgressBar?: boolean;
  formMode?: "universal" | "lead_qualification" | "knowledge_quiz" | "match_quiz";
  language?: string;
}

export interface FormAnalytics {
  totalViews: number;
  totalStarts?: number;
  completedCount: number;
  completionRate: number;
  avgDurationSec: number;
  fastestDurationSec?: number;
  slowestDurationSec?: number;
  partialCount: number;
  recent24hCount?: number;
  viewsByQuestion: Record<string, number>;
  responsesPerDay?: { date: string; completed: number; partial: number }[];
}

export interface FormRecord {
  id: string;
  title: string;
  description: string;
  slug: string;
  theme: FormTheme;
  status: "draft" | "published";
  questions: QuestionItem[];
  responseCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface FormResponseRecord {
  id: string;
  formId: string;
  sessionId?: string;
  answers: Record<string, string>;
  submittedAt: string;
  isPartial?: boolean;
  durationSec?: number | null;
  stepsViewed?: number;
  answeredCount?: number;
  totalQuestions?: number;
  completionPercent?: number;
}

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "http://127.0.0.1:8008";

export function readSessionCache<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function writeSessionCache<T>(key: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
    cache: "no-store",
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(body || `Request failed with status ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  warmupBackend: () => {
    if (typeof window === "undefined") return;
    fetch(`${API_BASE}/api/health`, { cache: "no-store" }).catch(() => undefined);
  },
  getWorkspaceAnalytics: () =>
    request<{
      metricsByForm: Record<
        string,
        { responses: FormResponseRecord[]; analytics?: FormAnalytics }
      >;
    }>("/api/analytics/workspace"),
  listForms: () => request<FormRecord[]>("/api/forms"),
  getForm: (id: string) => request<FormRecord>(`/api/forms/${id}`),
  createForm: (data: {
    title: string;
    description?: string;
    questions?: QuestionItem[];
  }) =>
    request<FormRecord>("/api/forms", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  generateFormFromPrompt: (prompt: string) =>
    request<FormRecord>("/api/forms/generate", {
      method: "POST",
      body: JSON.stringify({ prompt }),
    }),
  importQuestionsFromFile: async (file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch(`${API_BASE}/api/forms/import-file`, {
      method: "POST",
      body: fd,
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(body || `Import failed with status ${res.status}`);
    }
    return res.json() as Promise<{
      fileName: string;
      title: string;
      extractedText: string;
      questions: QuestionItem[];
    }>;
  },
  updateForm: (
    id: string,
    data: Partial<
      Pick<FormRecord, "title" | "description" | "slug" | "theme" | "status" | "questions">
    >
  ) =>
    request<FormRecord>(`/api/forms/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  publishForm: (id: string) =>
    request<FormRecord>(`/api/forms/${id}/publish`, { method: "POST" }),
  duplicateForm: (id: string) =>
    request<FormRecord>(`/api/forms/${id}/duplicate`, { method: "POST" }),
  deleteForm: (id: string) =>
    request<{ deleted: boolean; id: string }>(`/api/forms/${id}`, {
      method: "DELETE",
    }),
  getPublicForm: (slug: string) =>
    request<FormRecord>(`/api/public/forms/${slug}`),
  submitResponse: (
    slug: string,
    answers: Record<string, string>,
    sessionId?: string
  ) =>
    request<{ id: string; formId: string; submittedAt: string; score?: string | null }>(
      `/api/public/forms/${slug}/responses`,
      {
        method: "POST",
        body: JSON.stringify({ answers, sessionId: sessionId || "" }),
      }
    ),
  savePartialResponse: (
    slug: string,
    sessionId: string,
    answers: Record<string, string>
  ) =>
    fetch(`${API_BASE}/api/public/forms/${slug}/partial`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId, answers }),
    }).catch(() => undefined),
  uploadPublicFile: async (slug: string, file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch(`${API_BASE}/api/public/forms/${slug}/upload`, {
      method: "POST",
      body: fd,
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(body || `Upload failed with status ${res.status}`);
    }
    return res.json() as Promise<{ fileName: string; sizeKb: number; url: string }>;
  },
  recordFormEvent: (
    slug: string,
    payload: {
      sessionId: string;
      eventType: "view" | "step" | "partial" | "complete";
      questionId?: string;
      durationMs?: number;
    }
  ) =>
    fetch(`${API_BASE}/api/public/forms/${slug}/events`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }).catch(() => undefined),
  getFormResponses: (id: string) =>
    request<{
      form: FormRecord;
      responses: FormResponseRecord[];
      analytics?: FormAnalytics;
    }>(`/api/forms/${id}/responses`),
  uploadMedia: async (file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch(`${API_BASE}/api/media/upload`, {
      method: "POST",
      body: fd,
    });
    if (!res.ok) {
      const body = await res.text().catch(() => "");
      throw new Error(body || `Upload failed with status ${res.status}`);
    }
    const data = (await res.json()) as { fileName: string; url: string; sizeKb: number };
    return { ...data, fullUrl: `${API_BASE}${data.url}` };
  },
  listMedia: async () => {
    const items = await request<{ fileName: string; url: string; sizeKb: number }[]>(
      "/api/media"
    );
    return items.map((it) => ({ ...it, fullUrl: `${API_BASE}${it.url}` }));
  },
  listContacts: () => request<ContactRecord[]>("/api/contacts"),
  createContact: (data: {
    name: string;
    email: string;
    source?: "manual" | "imported" | "form";
    listName?: string;
  }) =>
    request<ContactRecord>("/api/contacts", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateContact: (
    id: string,
    data: { name?: string; email?: string; listName?: string }
  ) =>
    request<ContactRecord>(`/api/contacts/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  exportContactsCsvUrl: () => `${API_BASE}/api/contacts/export.csv`,
  deleteContact: (id: string) =>
    request<{ deleted: boolean; id: string }>(`/api/contacts/${id}`, {
      method: "DELETE",
    }),
  listAutomations: () => request<AutomationRecord[]>("/api/automations"),
  createAutomation: (data: {
    name: string;
    triggerType: "form_submission" | "contact_created" | "scheduled";
    formId?: string;
    actionType: "send_email" | "send_sms" | "add_contact" | "webhook";
    config?: Record<string, string>;
    active?: boolean;
  }) =>
    request<AutomationRecord>("/api/automations", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updateAutomation: (
    id: string,
    data: Partial<{
      name: string;
      triggerType: "form_submission" | "contact_created" | "scheduled";
      formId: string;
      actionType: "send_email" | "send_sms" | "add_contact" | "webhook";
      config: Record<string, string>;
      active: boolean;
    }>
  ) =>
    request<AutomationRecord>(`/api/automations/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  runAutomation: (id: string) =>
    request<{ automation: AutomationRecord; log: AutomationLog }>(
      `/api/automations/${id}/run`,
      { method: "POST" }
    ),
  deleteAutomation: (id: string) =>
    request<{ deleted: boolean; id: string }>(`/api/automations/${id}`, {
      method: "DELETE",
    }),
  listPages: () => request<PageRecord[]>("/api/pages"),
  createPage: (data: {
    title: string;
    slug?: string;
    headline?: string;
    subheadline?: string;
    ctaLabel?: string;
    embeddedFormId?: string;
    themePreset?: PageRecord["themePreset"];
    heroLayout?: PageRecord["heroLayout"];
    accentColor?: string;
    bgColor?: string;
    highlights?: string[];
  }) =>
    request<PageRecord>("/api/pages", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  updatePage: (
    id: string,
    data: Partial<{
      title: string;
      slug: string;
      headline: string;
      subheadline: string;
      ctaLabel: string;
      embeddedFormId: string;
      themePreset: PageRecord["themePreset"];
      heroLayout: PageRecord["heroLayout"];
      accentColor: string;
      bgColor: string;
      highlights: string[];
      status: "draft" | "published";
    }>
  ) =>
    request<PageRecord>(`/api/pages/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),
  deletePage: (id: string) =>
    request<{ deleted: boolean; id: string }>(`/api/pages/${id}`, {
      method: "DELETE",
    }),
  getPublicPage: (slug: string) =>
    request<PageRecord>(`/api/public/pages/${encodeURIComponent(slug)}`),
  aiChat: (message: string) =>
    request<{ reply: string; createdForm?: FormRecord | null; mode: string }>(
      "/api/ai/chat",
      {
        method: "POST",
        body: JSON.stringify({ message }),
      }
    ),
  aiCopilot: (data: {
    command: string;
    questions: QuestionItem[];
    theme: FormTheme;
  }) =>
    request<{
      summary: string;
      questions: QuestionItem[];
      theme: FormTheme;
      mode: string;
    }>("/api/ai/copilot", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  listWorkspaceInvites: () =>
    request<WorkspaceInviteRecord[]>("/api/workspace/invites"),
  createWorkspaceInvite: (data: {
    email: string;
    role: "admin" | "editor" | "viewer";
    workspaceName: string;
  }) =>
    request<WorkspaceInviteRecord>("/api/workspace/invites", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  deleteWorkspaceInvite: (id: string) =>
    request<{ deleted: boolean; id: string }>(`/api/workspace/invites/${id}`, {
      method: "DELETE",
    }),
  listFormVersions: (formId: string) =>
    request<FormVersionRecord[]>(`/api/forms/${formId}/versions`),
  createFormVersion: (formId: string) =>
    request<{ id: string; formId: string; versionNum: number; label: string; createdAt: string }>(
      `/api/forms/${formId}/versions`,
      { method: "POST" }
    ),
  restoreFormVersion: (formId: string, versionId: string) =>
    request<FormRecord>(`/api/forms/${formId}/versions/${versionId}/restore`, {
      method: "POST",
    }),
};
