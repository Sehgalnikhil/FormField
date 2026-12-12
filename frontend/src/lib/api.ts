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
  multipleSelection?: boolean;
  randomize?: boolean;
  otherOption?: boolean;
  noneOption?: boolean;
  verticalAlignment?: boolean;
  mediaUrl?: string;
  variant?: string;
  logicRules?: { answer: string; jumpToQuestionId: string }[];
}

export interface ContactRecord {
  id: string;
  name: string;
  email: string;
  source: "manual" | "imported";
  listName: string;
  createdAt: string;
}

export interface WelcomeScreen {
  enabled: boolean;
  title: string;
  description: string;
  buttonText: string;
  imageUrl?: string;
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
  answers: Record<string, string>;
  submittedAt: string;
}

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "http://127.0.0.1:8008";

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
  submitResponse: (slug: string, answers: Record<string, string>) =>
    request<{ id: string; formId: string; submittedAt: string }>(
      `/api/public/forms/${slug}/responses`,
      {
        method: "POST",
        body: JSON.stringify({ answers }),
      }
    ),
  getFormResponses: (id: string) =>
    request<{ form: FormRecord; responses: FormResponseRecord[] }>(
      `/api/forms/${id}/responses`
    ),
  listContacts: () => request<ContactRecord[]>("/api/contacts"),
  createContact: (data: {
    name: string;
    email: string;
    source?: "manual" | "imported";
    listName?: string;
  }) =>
    request<ContactRecord>("/api/contacts", {
      method: "POST",
      body: JSON.stringify(data),
    }),
  deleteContact: (id: string) =>
    request<{ deleted: boolean; id: string }>(`/api/contacts/${id}`, {
      method: "DELETE",
    }),
};
