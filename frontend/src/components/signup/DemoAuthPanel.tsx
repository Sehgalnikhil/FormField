"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import { demoAuth } from "@/lib/auth";
import { LanguageSelector, SupportedLanguage } from "./LanguageSelector";

const COPY: Record<
  SupportedLanguage,
  {
    haveAccount: string;
    noAccount: string;
    login: string;
    signup: string;
    signupHeading: string;
    loginHeading: string;
    google: string;
    microsoft: string;
    or: string;
    emailBtnSignup: string;
    emailBtnLogin: string;
  }
> = {
  en: {
    haveAccount: "Already have an account?",
    noAccount: "Don't have an account?",
    login: "Log in",
    signup: "Sign up",
    signupHeading: "Sign up today. Start with a form, end with a conversation.",
    loginHeading: "Welcome back. Continue to your local Formfield workspace.",
    google: "Continue with Google (Demo)",
    microsoft: "Continue with Microsoft (Demo)",
    or: "OR",
    emailBtnSignup: "Sign up with email",
    emailBtnLogin: "Log in with email",
  },
  es: {
    haveAccount: "¿Ya tienes una cuenta?",
    noAccount: "¿No tienes una cuenta?",
    login: "Iniciar sesión",
    signup: "Registrarse",
    signupHeading:
      "Regístrate hoy. Empieza con un formulario, termina con una conversación.",
    loginHeading: "Bienvenido de nuevo. Continúa a tu espacio de trabajo.",
    google: "Continuar con Google (Demo)",
    microsoft: "Continuar con Microsoft (Demo)",
    or: "O",
    emailBtnSignup: "Registrarse con correo",
    emailBtnLogin: "Iniciar sesión con correo",
  },
  fr: {
    haveAccount: "Vous avez déjà un compte ?",
    noAccount: "Pas encore de compte ?",
    login: "Se connecter",
    signup: "S'inscrire",
    signupHeading:
      "Inscrivez-vous aujourd'hui. Commencez par un formulaire, terminez par une conversation.",
    loginHeading: "Bon retour. Accédez à votre espace Formfield local.",
    google: "Continuer avec Google (Démo)",
    microsoft: "Continuer avec Microsoft (Démo)",
    or: "OU",
    emailBtnSignup: "S'inscrire par e-mail",
    emailBtnLogin: "Se connecter par e-mail",
  },
  de: {
    haveAccount: "Bereits ein Konto?",
    noAccount: "Noch kein Konto?",
    login: "Anmelden",
    signup: "Registrieren",
    signupHeading:
      "Registriere dich heute. Starte mit einem Formular, ende mit einem Gespräch.",
    loginHeading: "Willkommen zurück. Weiter zu deinem lokalen Workspace.",
    google: "Mit Google fortfahren (Demo)",
    microsoft: "Mit Microsoft fortfahren (Demo)",
    or: "ODER",
    emailBtnSignup: "Mit E-Mail registrieren",
    emailBtnLogin: "Mit E-Mail anmelden",
  },
};

function FormfieldBrandMark() {
  return (
    <Link
      href="/"
      className="inline-flex items-center gap-2.5 text-[#29222B] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8F43EE] rounded"
    >
      <svg
        width="30"
        height="20"
        viewBox="0 0 30 20"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
      >
        <rect x="0" y="2" width="6.5" height="16" rx="3.25" fill="#29222B" />
        <rect x="9" y="0" width="21" height="20" rx="6" fill="#29222B" />
      </svg>
      <span className="font-sans text-[22px] font-bold tracking-[-0.03em] text-[#29222B]">
        Formfield
      </span>
    </Link>
  );
}

export function DemoAuthPanel() {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();

  const [lang, setLang] = useState<SupportedLanguage>("en");
  const [mode, setMode] = useState<"signup" | "login">("signup");
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [name, setName] = useState("Demo Creator");
  const [email, setEmail] = useState("creator@demo.local");
  const [error, setError] = useState<string | null>(null);

  const t = COPY[lang];

  const handleProviderDemo = (
    provider: "google-demo" | "microsoft-demo"
  ) => {
    demoAuth.login({
      name: provider === "google-demo" ? "Google Demo User" : "Microsoft Demo User",
      email:
        provider === "google-demo"
          ? "google-demo@local.test"
          : "microsoft-demo@local.test",
      provider,
    });
    router.push("/workspace");
  };

  const handleEmailDemoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !email.includes("@")) {
      setError("Please enter a valid demo email address.");
      return;
    }
    setError(null);
    demoAuth.login({
      name: name.trim() || "Demo Creator",
      email: email.trim(),
      provider: "email-demo",
    });
    setShowEmailForm(false);
    router.push("/workspace");
  };

  return (
    <div className="flex h-full w-full flex-col justify-between bg-white text-[#29222B] lg:rounded-l-[18px] px-6 sm:px-10 py-6">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-3">
        <LanguageSelector value={lang} onChange={setLang} />

        <div className="flex items-center gap-3 text-[13px]">
          <span className="hidden sm:inline text-[#5E5460]">
            {mode === "signup" ? t.haveAccount : t.noAccount}
          </span>
          <button
            type="button"
            onClick={() => {
              setMode((m) => (m === "signup" ? "login" : "signup"));
              setShowEmailForm(false);
              setError(null);
            }}
            className="rounded-[6px] border border-[#D4D2D6] bg-white px-3.5 py-1.5 text-[13px] font-medium text-[#29222B] transition-colors hover:bg-[#FAF9FB] active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8F43EE]"
          >
            {mode === "signup" ? t.login : t.signup}
          </button>
        </div>
      </div>

      {/* Centered Auth Stack */}
      <div className="mx-auto my-auto flex w-full max-w-[356px] flex-col items-center py-12">
        <FormfieldBrandMark />

        <h1 className="mt-6 text-center text-[19px] sm:text-[20px] font-normal leading-[1.35] tracking-[-0.015em] text-[#29222B]">
          {mode === "signup" ? t.signupHeading : t.loginHeading}
        </h1>

        <AnimatePresence mode="wait">
          {!showEmailForm ? (
            <motion.div
              key="provider-options"
              initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="mt-7 w-full space-y-3"
            >
              {/* Google Demo Button */}
              <button
                type="button"
                onClick={() => handleProviderDemo("google-demo")}
                className="flex h-[44px] w-full items-center justify-center gap-2.5 rounded-[6px] border border-[#D4D2D6] bg-white px-4 text-[14px] font-medium text-[#29222B] transition-all hover:bg-[#FAF9FB] active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8F43EE]"
              >
                <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.1.74-2.51 1.18-4.22 1.18-3.24 0-5.99-2.19-6.97-5.13H1.04v3.14C3.05 21.17 7.21 24 12 24Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.03 14.04A7.2 7.2 0 0 1 4.65 12c0-.71.13-1.4.38-2.04V6.82H1.04A11.98 11.98 0 0 0 0 12c0 1.94.46 3.77 1.04 5.18l3.99-3.14Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.83c1.8 0 3.41.62 4.68 1.83l3.51-3.51C18.07 1.19 15.3 0 12 0 7.21 0 3.05 2.83 1.04 6.82l3.99 3.14C6.01 7.02 8.76 4.83 12 4.83Z"
                  />
                </svg>
                <span>{t.google}</span>
              </button>

              {/* Microsoft Demo Button */}
              <button
                type="button"
                onClick={() => handleProviderDemo("microsoft-demo")}
                className="flex h-[44px] w-full items-center justify-center gap-2.5 rounded-[6px] border border-[#D4D2D6] bg-white px-4 text-[14px] font-medium text-[#29222B] transition-all hover:bg-[#FAF9FB] active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8F43EE]"
              >
                <svg className="h-4 w-4 shrink-0" viewBox="0 0 21 21" aria-hidden="true">
                  <rect x="1" y="1" width="9" height="9" fill="#F25022" />
                  <rect x="11" y="1" width="9" height="9" fill="#7FBA00" />
                  <rect x="1" y="11" width="9" height="9" fill="#00A4EF" />
                  <rect x="11" y="11" width="9" height="9" fill="#FFB900" />
                </svg>
                <span>{t.microsoft}</span>
              </button>

              {/* OR Separator */}
              <div className="py-1 text-center">
                <span className="text-[11px] font-medium uppercase tracking-wider text-[#7A727C]">
                  {t.or}
                </span>
              </div>

              {/* Primary Dark Plum Email Button */}
              <button
                type="button"
                onClick={() => setShowEmailForm(true)}
                className="flex h-[44px] w-full items-center justify-center rounded-[6px] bg-[#29222B] px-4 text-[14px] font-medium text-white transition-all hover:bg-[#3A303D] active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8F43EE]"
              >
                {mode === "signup" ? t.emailBtnSignup : t.emailBtnLogin}
              </button>
            </motion.div>
          ) : (
            <motion.form
              key="email-demo-form"
              onSubmit={handleEmailDemoSubmit}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="mt-7 w-full space-y-3.5"
            >
              <div className="rounded-[6px] border border-[#E2E0E5] bg-[#FAF9FB] px-3 py-2 text-[12px] text-[#5E5460]">
                Local demo session only — no real credentials are collected or
                verified.
              </div>

              {mode === "signup" && (
                <div>
                  <label
                    htmlFor="demo-name"
                    className="block text-[12px] font-medium text-[#5E5460] mb-1"
                  >
                    Display name (Demo)
                  </label>
                  <input
                    id="demo-name"
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="h-[42px] w-full rounded-[6px] border border-[#D4D2D6] px-3 text-[14px] text-[#29222B] focus:border-[#29222B] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="demo-email"
                  className="block text-[12px] font-medium text-[#5E5460] mb-1"
                >
                  Email address (Demo)
                </label>
                <input
                  id="demo-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="h-[42px] w-full rounded-[6px] border border-[#D4D2D6] px-3 text-[14px] text-[#29222B] focus:border-[#29222B] focus:outline-none"
                />
              </div>

              {error && (
                <p className="text-[12px] text-rose-600">{error}</p>
              )}

              <button
                type="submit"
                className="flex h-[44px] w-full items-center justify-center rounded-[6px] bg-[#29222B] px-4 text-[14px] font-medium text-white transition-all hover:bg-[#3A303D] active:scale-[0.99]"
              >
                {mode === "signup"
                  ? "Continue to Workspace (Demo)"
                  : "Restore Demo Session"}
              </button>

              <button
                type="button"
                onClick={() => setShowEmailForm(false)}
                className="flex w-full items-center justify-center gap-1.5 pt-1 text-[13px] text-[#5E5460] hover:text-[#29222B]"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Back to demo options
              </button>
            </motion.form>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom Balance Spacer */}
      <div className="h-6 text-center text-[11px] text-[#7A727C]">
        Independent educational clone · Local demo authentication
      </div>
    </div>
  );
}
