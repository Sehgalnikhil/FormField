"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { AlertCircle, Check, ChevronDown, ChevronUp, Search } from "lucide-react";
import { api, FormRecord } from "@/lib/api";

const COUNTRIES = [
  "United States",
  "United Kingdom",
  "Canada",
  "India",
  "Germany",
  "France",
  "Australia",
  "Singapore",
  "Netherlands",
  "Spain",
  "Brazil",
  "Japan",
  "American Samoa",
  "Bangladesh",
  "British Indian Ocean Territory",
  "Cambodia",
  "Christmas Island",
  "Ireland",
  "Israel",
  "Italy",
  "Mexico",
  "New Zealand",
  "Norway",
  "Poland",
  "Portugal",
  "South Korea",
  "Sweden",
  "Switzerland",
  "United Arab Emirates",
];

const NEEDS_OPTIONS = [
  "AI Moderated Research Flow",
  "CRM Integration",
  "HIPAA Compliance",
  "Local Data Residency",
  "Custom Domain and White Labeling",
  "Admin Features",
  "Single Sign-On (SSO) Integration",
  "Video Questions",
  "ReCAPTCHA",
  "Lead Enrichment",
  "Additional Seats",
  "Other",
];

const SIZE_OPTIONS = ["1-50", "51-250", "251-1000", "1001+"];

const HELP_OPTIONS = [
  "I'd like to talk to Sales about Formfield plan options",
  "I need help with my existing Formfield account",
];

const EASE = [0.22, 1, 0.36, 1] as const;

export function ContactSalesFlow({ form }: { form: FormRecord }) {
  const reducedMotion = useReducedMotion();
  const [step, setStep] = useState(0);
  const [direction, setDirection] = useState(1);
  const [helpTopic, setHelpTopic] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [companySize, setCompanySize] = useState("");
  const [country, setCountry] = useState("");
  const [countryQuery, setCountryQuery] = useState("");
  const [needs, setNeeds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const sessionIdRef = useRef("");

  useEffect(() => {
    if (!sessionIdRef.current) {
      sessionIdRef.current = `sales-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    }
    void api.recordFormEvent(form.slug, {
      sessionId: sessionIdRef.current,
      eventType: "view",
    });
  }, [form.slug]);

  const filteredCountries = useMemo(() => {
    const q = countryQuery.trim().toLowerCase();
    if (!q) return COUNTRIES;
    return COUNTRIES.filter((c) => c.toLowerCase().includes(q));
  }, [countryQuery]);

  const validateStep = useCallback(
    (s: number): string | null => {
      if (s === 0 && !helpTopic) return "Please select an option to continue.";
      if (s === 1) {
        if (!firstName.trim()) return "Please enter your first name.";
        if (!lastName.trim()) return "Please enter your last name.";
      }
      if (s === 2) {
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.trim())) {
          return "Please enter a valid business email address.";
        }
      }
      if (s === 3 && !company.trim()) return "Please enter your company name.";
      if (s === 4 && !companySize) return "Please select your company size.";
      if (s === 5 && !country) return "Please select your country.";
      if (s === 6 && needs.length === 0) {
        return "Please select at least one need.";
      }
      return null;
    },
    [helpTopic, firstName, lastName, email, company, companySize, country, needs],
  );

  const handleSubmit = useCallback(async () => {
    const err = validateStep(6);
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      await api.submitResponse(
        form.slug,
        {
          q1: helpTopic,
          q2_first: firstName.trim(),
          q2_last: lastName.trim(),
          q3: email.trim(),
          q4: company.trim(),
          q5: companySize,
          q6: country,
          q7: needs.join(", "),
        },
        sessionIdRef.current,
      );
      setSubmitted(true);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Failed to submit your request.",
      );
    } finally {
      setSubmitting(false);
    }
  }, [
    validateStep,
    form.slug,
    helpTopic,
    firstName,
    lastName,
    email,
    company,
    companySize,
    country,
    needs,
  ]);

  const goNext = useCallback(() => {
    const err = validateStep(step);
    if (err) {
      setError(err);
      return;
    }
    setError(null);
    if (step < 6) {
      setDirection(1);
      setStep((s) => s + 1);
    } else {
      void handleSubmit();
    }
  }, [step, validateStep, handleSubmit]);

  const goPrev = useCallback(() => {
    setError(null);
    if (step > 0) {
      setDirection(-1);
      setStep((s) => s - 1);
    }
  }, [step]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (submitted) return;
      if (e.key === "Enter" && !e.shiftKey) {
        const tag = (e.target as HTMLElement)?.tagName;
        if (tag === "TEXTAREA") return;
        e.preventDefault();
        goNext();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [goNext, submitted]);

  const toggleNeed = (item: string) => {
    setError(null);
    setNeeds((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item],
    );
  };

  const progress = submitted ? 1 : (step + 1) / 7;

  return (
    <div
      className="relative min-h-screen flex flex-col justify-between text-white overflow-hidden"
      style={{
        background:
          "radial-gradient(ellipse 65% 55% at 15% 10%, rgba(122, 68, 148, 0.48), transparent 70%), #261F28",
      }}
    >
      {/* Top 2px Progress Bar */}
      <div className="fixed top-0 left-0 right-0 z-30 h-[2px] bg-white/15">
        <div
          className="h-full bg-white origin-left transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{ transform: `scaleX(${progress})` }}
        />
      </div>

      {/* Top-Left Brand Header */}
      <header className="relative z-20 flex items-center justify-between px-6 py-5">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-white hover:opacity-90"
        >
          <svg
            viewBox="0 0 36 26"
            width="28"
            height="20"
            fill="currentColor"
            aria-hidden="true"
          >
            <rect x="1" y="1" width="9" height="24" rx="4.5" />
            <path d="M14 6a5 5 0 0 1 5-5h12a5 5 0 0 1 5 5v2a4 4 0 0 1-4 4H20v8a5 5 0 0 1-5 5h-1z" />
          </svg>
          <span className="text-[17px] font-semibold tracking-tight">
            Formfield
          </span>
        </Link>
      </header>

      {/* Main Centered Question Stage */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-6 py-10">
        <div className="w-full max-w-[920px] flex justify-center">
          {submitted ? (
            <motion.div
              initial={reducedMotion ? false : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, ease: EASE }}
              className="max-w-[540px] text-center space-y-5"
            >
              <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-white text-[#261F28]">
                <Check className="h-6 w-6" />
              </div>
              <h1 className="text-[30px] font-medium tracking-tight">
                Thanks, {firstName}! Our sales team will be in touch shortly.
              </h1>
              <p className="text-[15px] text-white/75">
                Your inquiry for <strong>{company}</strong> ({companySize}) has
                been saved to the workspace database and synced to Contacts.
              </p>
              <div className="pt-3 flex flex-wrap items-center justify-center gap-3">
                <Link
                  href={`/results/${form.id}`}
                  className="rounded-[6px] bg-white px-5 py-2.5 text-[14px] font-semibold text-[#261F28] hover:bg-white/90"
                >
                  View submitted response
                </Link>
                <Link
                  href="/"
                  className="rounded-[6px] border border-white/25 px-5 py-2.5 text-[14px] text-white hover:bg-white/10"
                >
                  Back to Home
                </Link>
              </div>
            </motion.div>
          ) : (
            <AnimatePresence mode="wait" custom={direction}>
              <motion.div
                key={step}
                initial={
                  reducedMotion
                    ? false
                    : { opacity: 0, y: direction >= 0 ? 28 : -24 }
                }
                animate={{ opacity: 1, y: 0 }}
                exit={
                  reducedMotion
                    ? undefined
                    : { opacity: 0, y: direction >= 0 ? -24 : 28 }
                }
                transition={{ duration: 0.28, ease: EASE }}
                className="w-full"
              >
                {step === 2 ? (
                  <div className="grid items-center gap-10 md:grid-cols-[1fr_390px]">
                    <div>
                      <QuestionHeading
                        num={3}
                        title="What's your business email address?*"
                      />
                      <div className="mt-7">
                        <input
                          type="email"
                          autoFocus
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            setError(null);
                          }}
                          placeholder="name@example.com"
                          className="w-full border-b border-white/40 bg-transparent pb-2.5 text-[22px] text-white placeholder:text-white/35 focus:border-white focus:outline-none"
                        />
                      </div>
                      <ErrorBanner error={error} />
                      <OkButton onClick={goNext} />
                    </div>

                    <div className="rounded-[6px] bg-black/85 px-6 py-5 text-center border border-white/10">
                      <p className="text-[12.5px] font-medium text-white/90">
                        Big brands get big results with Formfield Enterprise
                      </p>
                      <div className="mt-4 flex flex-wrap items-center justify-center gap-5 text-[12px] font-semibold tracking-wide text-white/80">
                        <span className="font-serif tracking-widest">L&apos;OCCITANE</span>
                        <span>headspace</span>
                        <span className="font-serif tracking-wider">HERMÈS</span>
                        <span className="font-bold">lyft</span>
                        <span className="tracking-widest">BARRY&apos;S</span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="mx-auto max-w-[650px]">
                    {step === 0 && (
                      <>
                        <QuestionHeading
                          num={1}
                          title="How can we help you today?*"
                          subtitle="We'll connect you with the right people."
                        />
                        <div className="mt-7 space-y-2.5 max-w-[430px]">
                          {HELP_OPTIONS.map((opt, idx) => {
                            const selected = helpTopic === opt;
                            const letter = String.fromCharCode(65 + idx);
                            return (
                              <button
                                key={opt}
                                type="button"
                                onClick={() => {
                                  setHelpTopic(opt);
                                  setError(null);
                                  setTimeout(() => {
                                    setDirection(1);
                                    setStep(1);
                                  }, 160);
                                }}
                                className={`flex w-full items-center gap-3 rounded-[6px] border px-3.5 py-2.5 text-left text-[15px] transition-colors ${
                                  selected
                                    ? "border-white bg-white/20"
                                    : "border-white/25 bg-white/[0.08] hover:bg-white/[0.14]"
                                }`}
                              >
                                <KeyBadge letter={letter} active={selected} />
                                <span>{opt}</span>
                              </button>
                            );
                          })}
                        </div>
                        <ErrorBanner error={error} />
                        <OkButton onClick={goNext} />
                      </>
                    )}

                    {step === 1 && (
                      <>
                        <QuestionHeading
                          num={2}
                          title="We'll get you connected with our sales team in under 2 minutes. We just have a few questions to get you to the right person.*"
                          subtitle="For more information on Enterprise plans, visit Formfield Enterprise."
                        />
                        <div className="mt-7 space-y-6 max-w-[540px]">
                          <div>
                            <label className="block text-[14px] text-white/90 mb-1.5">
                              What is your first name?*
                            </label>
                            <input
                              type="text"
                              autoFocus
                              value={firstName}
                              onChange={(e) => {
                                setFirstName(e.target.value);
                                setError(null);
                              }}
                              placeholder="Type your answer here..."
                              className="w-full border-b border-white/40 bg-transparent pb-2 text-[20px] text-white placeholder:text-white/35 focus:border-white focus:outline-none"
                            />
                          </div>
                          <div>
                            <label className="block text-[14px] text-white/90 mb-1.5">
                              What is your last name?*
                            </label>
                            <input
                              type="text"
                              value={lastName}
                              onChange={(e) => {
                                setLastName(e.target.value);
                                setError(null);
                              }}
                              placeholder="Type your answer here..."
                              className="w-full border-b border-white/40 bg-transparent pb-2 text-[20px] text-white placeholder:text-white/35 focus:border-white focus:outline-none"
                            />
                          </div>
                        </div>
                        <ErrorBanner error={error} />
                        <OkButton onClick={goNext} />
                      </>
                    )}

                    {step === 3 && (
                      <>
                        <QuestionHeading
                          num={4}
                          title="Tell us about your company!*"
                          subtitle="What is the name of your company?*"
                        />
                        <div className="mt-7 max-w-[540px]">
                          <input
                            type="text"
                            autoFocus
                            value={company}
                            onChange={(e) => {
                              setCompany(e.target.value);
                              setError(null);
                            }}
                            placeholder="Type your answer here..."
                            className="w-full border-b border-white/40 bg-transparent pb-2.5 text-[22px] text-white placeholder:text-white/35 focus:border-white focus:outline-none"
                          />
                        </div>
                        <ErrorBanner error={error} />
                        <OkButton onClick={goNext} />
                      </>
                    )}

                    {step === 4 && (
                      <>
                        <QuestionHeading
                          num={5}
                          title="What is the size of your company?*"
                        />
                        <div className="mt-7 grid grid-cols-1 sm:grid-cols-3 gap-2.5 max-w-[560px]">
                          {SIZE_OPTIONS.map((opt, idx) => {
                            const selected = companySize === opt;
                            const letter = String.fromCharCode(65 + idx);
                            return (
                              <button
                                key={opt}
                                type="button"
                                onClick={() => {
                                  setCompanySize(opt);
                                  setError(null);
                                  setTimeout(() => {
                                    setDirection(1);
                                    setStep(5);
                                  }, 160);
                                }}
                                className={`flex items-center gap-2.5 rounded-[6px] border px-3.5 py-2.5 text-left text-[15px] transition-colors ${
                                  selected
                                    ? "border-white bg-white/20"
                                    : "border-white/25 bg-white/[0.08] hover:bg-white/[0.14]"
                                }`}
                              >
                                <KeyBadge letter={letter} active={selected} />
                                <span>{opt}</span>
                              </button>
                            );
                          })}
                        </div>
                        <ErrorBanner error={error} />
                        <OkButton onClick={goNext} />
                      </>
                    )}

                    {step === 5 && (
                      <>
                        <QuestionHeading
                          num={6}
                          title="Please let us know what country you are based in*"
                          subtitle="Start typing and select from the drop down"
                        />
                        <div className="mt-6 max-w-[540px] rounded-[10px] border border-white/20 bg-white/[0.04] p-4">
                          <div className="relative flex items-center border-b border-white/35 pb-2">
                            <input
                              type="text"
                              autoFocus
                              value={countryQuery}
                              onChange={(e) => setCountryQuery(e.target.value)}
                              placeholder="Type or select an option"
                              className="w-full bg-transparent pr-7 text-[18px] text-white placeholder:text-white/40 focus:outline-none"
                            />
                            <Search className="h-4 w-4 text-white/70 shrink-0" />
                          </div>
                          <div className="mt-3 max-h-[220px] space-y-1.5 overflow-y-auto pr-1">
                            {filteredCountries.map((c) => {
                              const selected = country === c;
                              return (
                                <button
                                  key={c}
                                  type="button"
                                  onClick={() => {
                                    setCountry(c);
                                    setCountryQuery(c);
                                    setError(null);
                                  }}
                                  className={`flex w-full items-center justify-between rounded-[6px] border px-3.5 py-2.5 text-left text-[14px] transition-colors ${
                                    selected
                                      ? "border-white bg-white/20 font-medium"
                                      : "border-white/15 bg-white/[0.06] hover:bg-white/[0.12]"
                                  }`}
                                >
                                  <span>{c}</span>
                                  {selected && <Check className="h-4 w-4" />}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                        <ErrorBanner error={error} />
                        <OkButton onClick={goNext} />
                      </>
                    )}

                    {step === 6 && (
                      <>
                        <QuestionHeading
                          num={7}
                          title="What are your organization's needs? *"
                          subtitle="choose all that apply"
                        />
                        <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-2.5 max-w-[660px]">
                          {NEEDS_OPTIONS.map((opt, idx) => {
                            const selected = needs.includes(opt);
                            const letter = String.fromCharCode(65 + idx);
                            return (
                              <button
                                key={opt}
                                type="button"
                                onClick={() => toggleNeed(opt)}
                                className={`flex items-start gap-2.5 rounded-[6px] border px-3 py-2.5 text-left text-[13.5px] leading-snug transition-colors ${
                                  selected
                                    ? "border-white bg-white/20"
                                    : "border-white/25 bg-white/[0.08] hover:bg-white/[0.14]"
                                }`}
                              >
                                <KeyBadge letter={letter} active={selected} />
                                <span>{opt}</span>
                              </button>
                            );
                          })}
                        </div>
                        <ErrorBanner error={error} />
                        <OkButton
                          label={submitting ? "Submitting..." : "Submit"}
                          disabled={submitting}
                          onClick={goNext}
                        />
                      </>
                    )}
                  </div>
                )}
              </motion.div>
            </AnimatePresence>
          )}
        </div>
      </main>

      {/* Bottom-Right Navigation Controls & Powered by Formfield */}
      {!submitted && (
        <footer className="relative z-20 flex items-center justify-end gap-2 px-6 py-5">
          <div className="inline-flex overflow-hidden rounded-[6px] border border-white/20 bg-white/10">
            <button
              type="button"
              disabled={step === 0}
              onClick={goPrev}
              aria-label="Previous question"
              className="p-2 text-white hover:bg-white/15 disabled:opacity-35"
            >
              <ChevronUp className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={step >= 6}
              onClick={goNext}
              aria-label="Next question"
              className="border-l border-white/20 p-2 text-white hover:bg-white/15 disabled:opacity-35"
            >
              <ChevronDown className="h-4 w-4" />
            </button>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-[6px] bg-white px-3 py-1.5 text-[12px] font-medium text-[#261F28] shadow-sm hover:bg-white/95"
          >
            <span className="text-black/70">Powered by</span>
            <strong>Formfield</strong>
          </Link>
        </footer>
      )}
    </div>
  );
}

function QuestionHeading({
  num,
  title,
  subtitle,
}: {
  num: number;
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="flex items-start gap-2.5">
      <span className="mt-1.5 inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-[3px] bg-white text-[11px] font-bold text-[#261F28]">
        {num}
      </span>
      <div>
        <h1 className="text-[22px] sm:text-[24px] font-normal leading-[1.35] text-white">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1.5 text-[14.5px] text-white/70">{subtitle}</p>
        )}
      </div>
    </div>
  );
}

function KeyBadge({ letter, active }: { letter: string; active: boolean }) {
  return (
    <span
      className={`mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-[3px] border text-[11px] font-semibold ${
        active
          ? "border-white bg-white text-[#261F28]"
          : "border-white/40 bg-transparent text-white/85"
      }`}
    >
      {letter}
    </span>
  );
}

function OkButton({
  onClick,
  label = "OK",
  disabled = false,
}: {
  onClick: () => void;
  label?: string;
  disabled?: boolean;
}) {
  return (
    <div className="mt-5">
      <button
        type="button"
        disabled={disabled}
        onClick={onClick}
        className="rounded-[5px] bg-white px-4 py-1.5 text-[14px] font-bold text-[#261F28] shadow-sm transition-colors hover:bg-white/90 disabled:opacity-60"
      >
        {label}
      </button>
    </div>
  );
}

function ErrorBanner({ error }: { error: string | null }) {
  if (!error) return null;
  return (
    <div className="mt-3 inline-flex items-center gap-1.5 rounded-[6px] bg-rose-500/20 border border-rose-300/35 px-3 py-1.5 text-[13px] text-rose-100">
      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
      <span>{error}</span>
    </div>
  );
}
