"use client";

export interface DemoSession {
  id: string;
  name: string;
  email: string;
  provider: "google-demo" | "microsoft-demo" | "email-demo";
  createdAt: string;
}

const SESSION_KEY = "formfield_demo_session";

export const demoAuth = {
  getSession(): DemoSession | null {
    if (typeof window === "undefined") return null;
    try {
      const raw = localStorage.getItem(SESSION_KEY);
      return raw ? (JSON.parse(raw) as DemoSession) : null;
    } catch {
      return null;
    }
  },

  login(params: {
    name: string;
    email: string;
    provider: DemoSession["provider"];
  }): DemoSession {
    const session: DemoSession = {
      id: `demo-${Date.now()}`,
      name: params.name.trim() || "Demo Creator",
      email: params.email.trim() || "creator@demo.local",
      provider: params.provider,
      createdAt: new Date().toISOString(),
    };
    try {
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    } catch {
      // ignore storage errors
    }
    return session;
  },

  logout(): void {
    try {
      localStorage.removeItem(SESSION_KEY);
    } catch {
      // ignore
    }
  },
};
