"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Search,
  UserPlus,
  ChevronDown,
  HelpCircle,
  ArrowUpDown,
  Diamond,
  Compass,
  LayoutGrid,
  X,
} from "lucide-react";
import { api } from "@/lib/api";
import { demoAuth, DemoSession } from "@/lib/auth";

type SettingsSection =
  | "admin"
  | "channels"
  | "members"
  | "billing"
  | "apps";

const NAV_ITEMS: { id: SettingsSection; label: string }[] = [
  { id: "admin", label: "Admin settings" },
  { id: "channels", label: "Communication channels" },
  { id: "members", label: "Members" },
  { id: "billing", label: "Plan & billing" },
  { id: "apps", label: "Developer apps" },
];

interface DemoApp {
  id: string;
  name: string;
  redirectUri: string;
  createdAt: string;
}

function AdminSettingsContent() {
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get("tab") as SettingsSection) || "admin";

  const [section, setSection] = useState<SettingsSection>(
    NAV_ITEMS.some((i) => i.id === initialTab) ? initialTab : "admin"
  );
  const [session] = useState<DemoSession | null>(() =>
    typeof window !== "undefined" ? demoAuth.getSession() : null
  );
  const [orgName, setOrgName] = useState(() => {
    if (typeof window === "undefined") return "Demo Organization";
    try {
      return localStorage.getItem("formfield_org_name") || "Demo Organization";
    } catch {
      return "Demo Organization";
    }
  });
  const [editingName, setEditingName] = useState(false);
  const [nameDraft, setNameDraft] = useState("");

  const [domain, setDomain] = useState(() => {
    if (typeof window === "undefined") return "form.formfield.local";
    try {
      return localStorage.getItem("formfield_org_domain") || "form.formfield.local";
    } catch {
      return "form.formfield.local";
    }
  });
  const [editingDomain, setEditingDomain] = useState(false);
  const [domainDraft, setDomainDraft] = useState(domain);

  // Members state
  const [memberSearch, setMemberSearch] = useState("");
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");

  // Billing state
  const [billingModalOpen, setBillingModalOpen] = useState(false);
  const [billingCompany, setBillingCompany] = useState("");
  const [savedBillingCompany, setSavedBillingCompany] = useState("");

  // Developer apps state
  const [apps, setApps] = useState<DemoApp[]>([]);
  const [registerAppOpen, setRegisterAppOpen] = useState(false);
  const [appName, setAppName] = useState("");
  const [appRedirect, setAppRedirect] = useState("https://localhost:3000/callback");

  const [exporting, setExporting] = useState(false);
  const [plansOpen, setPlansOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nameDraft.trim();
    if (!trimmed) return;
    setOrgName(trimmed);
    setEditingName(false);
    try {
      localStorage.setItem("formfield_org_name", trimmed);
    } catch {
      // ignore
    }
    showToast("Organization name updated");
  };

  const handleSaveDomain = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = domainDraft.trim() || "form.formfield.local";
    setDomain(trimmed);
    setEditingDomain(false);
    try {
      localStorage.setItem("formfield_org_domain", trimmed);
    } catch {
      // ignore
    }
    showToast("Organization domain updated (Demo)");
  };

  const handleRequestExport = async () => {
    setExporting(true);
    try {
      const [forms, contacts] = await Promise.all([
        api.listForms().catch(() => []),
        api.listContacts().catch(() => []),
      ]);
      const payload = {
        exportedAt: new Date().toISOString(),
        organization: { name: orgName, domain },
        owner: session?.email || "demo@formfield.local",
        forms,
        contacts,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "formfield-organization-export.json";
      a.click();
      URL.revokeObjectURL(url);
      showToast("Organization data export downloaded");
    } finally {
      setExporting(false);
    }
  };

  const handleRegisterApp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!appName.trim()) return;
    setApps((prev) => [
      {
        id: `app-${Date.now()}`,
        name: appName.trim(),
        redirectUri: appRedirect.trim(),
        createdAt: "Just now",
      },
      ...prev,
    ]);
    setAppName("");
    setRegisterAppOpen(false);
    showToast("Registered demo app");
  };

  const orgInitial = (orgName[0] || "D").toUpperCase();
  const userName = session?.name || "Demo Creator";
  const userEmail = session?.email || "demo@formfield.local";
  const userInitials =
    userName
      .split(" ")
      .filter(Boolean)
      .map((w) => w[0])
      .join("")
      .slice(0, 2)
      .toUpperCase() || "DC";

  const memberMatches =
    !memberSearch.trim() ||
    userName.toLowerCase().includes(memberSearch.toLowerCase()) ||
    userEmail.toLowerCase().includes(memberSearch.toLowerCase());

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#29252B]">
      {/* Top Bar */}
      <header className="flex h-[56px] shrink-0 items-center justify-between border-b border-[#E5E5E5] bg-white px-5">
        <Link
          href="/workspace"
          className="inline-flex items-center gap-2 rounded-[7px] px-2 py-1.5 text-[13px] font-medium text-[#29252B] hover:bg-[#F6F6F6] transition-colors"
        >
          <ArrowLeft className="h-4 w-4 text-[#555555]" />
          <span>Workspaces</span>
        </Link>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setPlansOpen(true)}
            className="rounded-[7px] bg-[#137A63] px-3.5 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#0F6350] transition-colors"
          >
            View plans
          </button>
          <Link
            href="/workspace"
            title={userName}
            className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F6D6E4] text-[11px] font-semibold text-[#9B2C5E]"
          >
            {userInitials}
          </Link>
        </div>
      </header>

      {/* Main Split Layout */}
      <div className="flex flex-1 min-h-0">
        {/* Left Navigation Sidebar */}
        <aside className="hidden sm:block w-[229px] shrink-0 border-r border-[#E5E5E5] bg-white px-3 py-5">
          <p className="px-2.5 pb-2 text-[12.5px] font-medium text-[#666666]">
            Organization
          </p>
          <nav className="space-y-0.5" aria-label="Organization settings">
            {NAV_ITEMS.map((item) => {
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`flex w-full items-center rounded-[7px] px-2.5 py-2 text-left text-[13px] transition-colors ${
                    active
                      ? "bg-[#EFEFEF] font-medium text-[#29252B]"
                      : "text-[#444444] hover:bg-[#F7F7F7]"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Right Content Canvas */}
        <main className="flex-1 overflow-y-auto bg-[#F6F6F6] px-6 py-10">
          {/* Admin settings */}
          {section === "admin" && (
            <div className="mx-auto max-w-[600px]">
              <h1 className="text-[22px] font-normal text-[#29252B] tracking-[-0.01em]">
                Admin settings
              </h1>
              <p className="mt-1.5 text-[13px] text-[#666666]">
                Change your organization name and URL, set up custom email
                settings, or request Formfield data.
              </p>

              <section className="mt-6 rounded-[12px] border border-[#EAEAEA] bg-white p-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[7px] bg-[#C85A44] text-[14px] font-semibold text-white">
                    {orgInitial}
                  </div>
                  <span className="text-[15px] font-medium text-[#29252B]">
                    {orgName}
                  </span>
                </div>

                {!editingName ? (
                  <button
                    type="button"
                    onClick={() => {
                      setNameDraft(orgName);
                      setEditingName(true);
                    }}
                    className="mt-4 rounded-[7px] border border-[#E5E5E5] bg-white px-3.5 py-1.5 text-[12.5px] font-medium text-[#29252B] hover:bg-[#FAFAFA]"
                  >
                    Change name
                  </button>
                ) : (
                  <form
                    onSubmit={handleSaveName}
                    className="mt-4 flex flex-wrap items-center gap-2"
                  >
                    <input
                      type="text"
                      value={nameDraft}
                      onChange={(e) => setNameDraft(e.target.value)}
                      className="h-[34px] w-64 rounded-[7px] border border-[#D4D4D4] px-3 text-[13px] focus:border-[#3C323F] focus:outline-none"
                      autoFocus
                    />
                    <button
                      type="submit"
                      className="h-[34px] rounded-[7px] bg-[#3C323F] px-3.5 text-[12.5px] font-medium text-white hover:bg-[#29252B]"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingName(false)}
                      className="h-[34px] rounded-[7px] border border-[#E5E5E5] px-3 text-[12.5px] text-[#555555] hover:bg-[#F6F6F6]"
                    >
                      Cancel
                    </button>
                  </form>
                )}
              </section>

              <section className="mt-4 rounded-[12px] border border-[#EAEAEA] bg-white p-6">
                <h2 className="text-[13.5px] font-semibold text-[#29252B]">
                  Organization domains
                </h2>
                <p className="mt-1 text-[12.5px] text-[#666666]">
                  Web links (URLs) for all forms created by your organization.
                </p>

                {!editingDomain ? (
                  <div className="mt-4 flex items-center justify-between rounded-[8px] bg-[#F7F7F8] px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <span className="text-[13px] font-medium text-[#29252B]">
                        {domain}
                      </span>
                      <span className="rounded-[5px] bg-[#F4EDFC] px-2 py-0.5 text-[11px] font-medium text-[#7C3AED]">
                        Default
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setDomainDraft(domain);
                        setEditingDomain(true);
                      }}
                      className="text-[12.5px] font-medium text-[#555555] hover:text-[#29252B]"
                    >
                      Change
                    </button>
                  </div>
                ) : (
                  <form
                    onSubmit={handleSaveDomain}
                    className="mt-4 flex flex-wrap items-center gap-2"
                  >
                    <input
                      type="text"
                      value={domainDraft}
                      onChange={(e) => setDomainDraft(e.target.value)}
                      className="h-[34px] w-64 rounded-[7px] border border-[#D4D4D4] px-3 text-[13px] focus:border-[#3C323F] focus:outline-none"
                      autoFocus
                    />
                    <button
                      type="submit"
                      className="h-[34px] rounded-[7px] bg-[#3C323F] px-3.5 text-[12.5px] font-medium text-white hover:bg-[#29252B]"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingDomain(false)}
                      className="h-[34px] rounded-[7px] border border-[#E5E5E5] px-3 text-[12.5px] text-[#555555] hover:bg-[#F6F6F6]"
                    >
                      Cancel
                    </button>
                  </form>
                )}
              </section>

              <section className="mt-4 rounded-[12px] border border-[#EAEAEA] bg-white p-6">
                <h2 className="text-[13.5px] font-semibold text-[#29252B]">
                  Formfield data
                </h2>
                <p className="mt-1.5 text-[12.5px] leading-[19px] text-[#666666]">
                  Request a JSON archive to review organization members,
                  workspaces, and form data such as questions, answer options,
                  and logic jumps. Only the account owner can request this data
                  export.
                </p>
                <button
                  type="button"
                  onClick={handleRequestExport}
                  disabled={exporting}
                  className="mt-4 inline-flex items-center gap-2 rounded-[7px] border border-[#E5E5E5] bg-white px-3.5 py-1.5 text-[12.5px] font-medium text-[#29252B] hover:bg-[#FAFAFA] disabled:opacity-60"
                >
                  {exporting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>Request data file</span>
                </button>
              </section>
            </div>
          )}

          {/* Communication channels */}
          {section === "channels" && (
            <div className="mx-auto max-w-[600px]">
              <h1 className="text-[22px] font-normal text-[#29252B]">
                Communication channels
              </h1>
              <p className="mt-1.5 text-[13px] text-[#666666]">
                Configure sender addresses and messaging channels (Demo).
              </p>
              <section className="mt-6 rounded-[12px] border border-[#EAEAEA] bg-white p-6">
                <h2 className="text-[13.5px] font-semibold text-[#29252B]">
                  Default email sender
                </h2>
                <p className="mt-1 text-[12.5px] text-[#666666]">
                  notifications@formfield.local (Illustrative demo sender)
                </p>
              </section>
            </div>
          )}

          {/* Organization members (exact match to Image 1) */}
          {section === "members" && (
            <div className="mx-auto max-w-[900px]">
              <h1 className="text-[22px] font-normal text-[#29252B] tracking-[-0.01em]">
                Organization members
              </h1>
              <p className="mt-1.5 text-[13px] text-[#666666]">
                Invite people and assign organization roles.
              </p>

              <div className="mt-5 flex flex-col lg:flex-row items-start gap-5">
                {/* Left Main Column */}
                <div className="w-full flex-1">
                  <div className="flex items-center justify-between gap-4">
                    <button
                      type="button"
                      onClick={() => setInviteOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-[7px] bg-[#3C323F] px-3.5 py-2 text-[12.5px] font-medium text-white hover:bg-[#29252B]"
                    >
                      <UserPlus className="h-3.5 w-3.5" />
                      <span>Invite members</span>
                    </button>

                    <div className="w-40">
                      <div className="flex items-center justify-between text-[12px] text-[#666666]">
                        <span>Editor seats</span>
                        <span className="font-medium text-[#29252B]">1/1</span>
                      </div>
                      <div className="mt-1.5 h-[3px] w-full overflow-hidden rounded-full bg-[#E2E2E2]">
                        <div className="h-full w-full bg-[#29252B]" />
                      </div>
                    </div>
                  </div>

                  {/* Members Card */}
                  <div className="mt-4 rounded-[12px] border border-[#EAEAEA] bg-white p-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h2 className="text-[14px] font-medium text-[#29252B]">
                        Organization members (1)
                      </h2>
                      <div className="relative flex-1 max-w-[340px]">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#777777]" />
                        <input
                          type="text"
                          value={memberSearch}
                          onChange={(e) => setMemberSearch(e.target.value)}
                          placeholder="Search by name or email"
                          className="h-[32px] w-full rounded-[7px] border border-[#E5E5E5] bg-white pl-8 pr-3 text-[12.5px] placeholder:text-[#888888] focus:border-[#3C323F] focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-b border-[#EFEFEF] pb-2.5 text-[12px] text-[#666666]">
                      <span className="inline-flex items-center gap-1 rounded-[5px] bg-[#F5F5F5] px-2 py-1 font-medium text-[#29252B]">
                        Name <ArrowUpDown className="h-3 w-3 text-[#777777]" />
                      </span>
                      <span className="inline-flex items-center gap-1 pr-2">
                        Role <HelpCircle className="h-3.5 w-3.5 text-[#777777]" />{" "}
                        <ArrowUpDown className="h-3 w-3 text-[#777777]" />
                      </span>
                    </div>

                    {memberMatches ? (
                      <div className="flex items-center justify-between border-b border-[#EFEFEF] py-3.5">
                        <div className="flex items-center gap-3">
                          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F6D6E4] text-[11px] font-semibold text-[#9B2C5E]">
                            {userInitials}
                          </span>
                          <div>
                            <p className="text-[13px] font-medium text-[#29252B]">
                              {userName}
                            </p>
                            <p className="text-[12px] text-[#666666]">
                              {userEmail}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            showToast("Owner role cannot be changed in demo")
                          }
                          className="inline-flex items-center gap-1.5 rounded-[7px] border border-[#E5E5E5] bg-[#FAFAFA] px-3 py-1 text-[12px] text-[#777777]"
                        >
                          <span>Owner</span>
                          <ChevronDown className="h-3 w-3" />
                        </button>
                      </div>
                    ) : (
                      <p className="py-6 text-center text-[12.5px] text-[#666666]">
                        No members match your search.
                      </p>
                    )}

                    <p className="mt-4 text-[12px] text-[#666666]">
                      Learn more about{" "}
                      <button
                        type="button"
                        onClick={() =>
                          showToast("Owner manages all workspaces and settings")
                        }
                        className="underline hover:text-[#29252B]"
                      >
                        roles and permissions
                      </button>
                      .
                    </p>
                  </div>
                </div>

                {/* Right Promo Cards */}
                <div className="w-full lg:w-[215px] shrink-0 space-y-3">
                  <div className="rounded-[12px] border border-[#C3E0D8] bg-[#F2FBF8] p-4">
                    <Diamond className="h-4 w-4 text-[#137A63]" />
                    <h3 className="mt-2.5 text-[13px] font-medium text-[#29252B]">
                      Need more space?
                    </h3>
                    <p className="mt-1 text-[12px] leading-[17px] text-[#555555]">
                      Invite more people to your organization and team up on
                      forms.
                    </p>
                    <button
                      type="button"
                      onClick={() => setPlansOpen(true)}
                      className="mt-3 rounded-[7px] bg-[#137A63] px-3 py-1.5 text-[12px] font-medium text-white hover:bg-[#0F6350]"
                    >
                      Get more seats
                    </button>
                  </div>

                  <div className="rounded-[12px] border border-[#DFC7F7] bg-[#FAF6FE] p-4">
                    <Compass className="h-4 w-4 text-[#8F43EE]" />
                    <h3 className="mt-2.5 text-[13px] font-medium text-[#29252B]">
                      Team up with agencies
                    </h3>
                    <p className="mt-1 text-[12px] leading-[17px] text-[#555555]">
                      <button
                        type="button"
                        onClick={() => showToast("Agency directory (Demo)")}
                        className="underline"
                      >
                        Find an agency
                      </button>{" "}
                      to build, design, and optimize your forms and workflows.
                    </p>
                    <button
                      type="button"
                      onClick={() => setInviteOpen(true)}
                      className="mt-3 rounded-[7px] border border-[#E5E5E5] bg-white px-3 py-1.5 text-[12px] font-medium text-[#29252B] hover:bg-[#FAFAFA]"
                    >
                      Invite agencies
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Plan and billing (exact match to Image 2) */}
          {section === "billing" && (
            <div className="mx-auto max-w-[600px]">
              <h1 className="text-[22px] font-normal text-[#29252B] tracking-[-0.01em]">
                Plan and billing
              </h1>
              <p className="mt-1.5 text-[13px] text-[#666666]">
                Change or cancel your plan, update your billing info, and
                download your invoices.
              </p>

              {/* Free Plan Card */}
              <section className="mt-6 rounded-[12px] border border-[#EAEAEA] bg-white p-6">
                <h2 className="text-[14px] font-semibold text-[#29252B]">
                  Free
                </h2>
                <p className="mt-1 text-[12.5px] text-[#666666]">
                  Discover the possibilities of conversational forms.{" "}
                  <button
                    type="button"
                    onClick={() => setPlansOpen(true)}
                    className="underline text-[#29252B]"
                  >
                    View plan features
                  </button>
                  .
                </p>

                <div className="mt-4">
                  <div className="flex items-center justify-between text-[12.5px]">
                    <span className="text-[#555555]">Responses</span>
                    <span className="text-[#29252B]">
                      <strong>0</strong> / 10 per month (Demo)
                    </span>
                  </div>
                  <div className="mt-1.5 h-[4px] w-full overflow-hidden rounded-full bg-[#A8A8A8]">
                    <div className="h-full w-0 bg-[#3C323F]" />
                  </div>
                  <p className="mt-1.5 text-[11px] text-[#777777]">
                    Demo allowance resets monthly.
                  </p>
                </div>

                <div className="mt-4 border-t border-[#F0F0F0] pt-4">
                  <button
                    type="button"
                    onClick={() => setPlansOpen(true)}
                    className="rounded-[7px] bg-[#3C323F] px-3.5 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#29252B]"
                  >
                    Upgrade
                  </button>
                </div>
              </section>

              {/* Billing Details Card */}
              <section className="mt-4 rounded-[12px] border border-[#EAEAEA] bg-white p-6">
                <h2 className="text-[14px] font-semibold text-[#29252B]">
                  Billing details
                </h2>
                <p className="mt-1.5 text-[12.5px] text-[#666666]">
                  {savedBillingCompany
                    ? `Billing company: ${savedBillingCompany}`
                    : "You haven't added any billing information yet"}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setBillingCompany(savedBillingCompany);
                    setBillingModalOpen(true);
                  }}
                  className="mt-4 rounded-[7px] border border-[#E5E5E5] bg-white px-3.5 py-1.5 text-[12.5px] font-medium text-[#29252B] hover:bg-[#FAFAFA]"
                >
                  Edit billing details
                </button>
              </section>

              {/* Payment Method Card */}
              <section className="mt-4 rounded-[12px] border border-[#EAEAEA] bg-white p-6">
                <h2 className="text-[14px] font-semibold text-[#29252B]">
                  Payment method
                </h2>
                <p className="mt-1 text-[12.5px] text-[#666666]">
                  Manage your primary and backup payment methods.
                </p>
                <p className="mt-3 text-[12.5px] text-[#444444]">
                  You haven&apos;t added any billing information yet
                </p>
                <button
                  type="button"
                  onClick={() =>
                    showToast("Payment methods are disabled in demo mode")
                  }
                  className="mt-4 rounded-[7px] bg-[#3C323F] px-3.5 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#29252B]"
                >
                  Add payment method
                </button>
              </section>

              {/* Invoices Card */}
              <section className="mt-4 rounded-[12px] border border-[#EAEAEA] bg-white p-6">
                <h2 className="text-[14px] font-semibold text-[#29252B]">
                  Invoices
                </h2>
                <p className="mt-1.5 text-[12.5px] text-[#666666]">
                  No invoices available on the Free Demo Plan.
                </p>
              </section>
            </div>
          )}

          {/* Developer apps (exact match to Image 3) */}
          {section === "apps" && (
            <div className="flex min-h-[540px] items-center justify-center">
              {apps.length === 0 ? (
                <div className="max-w-sm text-center">
                  <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-[10px] bg-[#E8E8EA] text-[#29252B]">
                    <LayoutGrid className="h-5 w-5" />
                  </div>
                  <h1 className="mt-4 text-[18px] font-medium text-[#29252B]">
                    No apps registered yet
                  </h1>
                  <p className="mt-1.5 text-[13px] leading-[19px] text-[#555555]">
                    Register a new app to get started, or visit the{" "}
                    <button
                      type="button"
                      onClick={() =>
                        showToast(`REST API docs: ${(process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "http://127.0.0.1:8008")}/docs`)
                      }
                      className="underline text-[#29252B]"
                    >
                      Developer Portal
                    </button>{" "}
                    to learn about tools and APIs.
                  </p>
                  <button
                    type="button"
                    onClick={() => setRegisterAppOpen(true)}
                    className="mt-5 rounded-[7px] bg-[#3C323F] px-4 py-2 text-[12.5px] font-medium text-white hover:bg-[#29252B]"
                  >
                    Register a new app
                  </button>
                </div>
              ) : (
                <div className="w-full max-w-[600px] self-start">
                  <div className="flex items-center justify-between">
                    <h1 className="text-[22px] font-normal text-[#29252B]">
                      Developer apps ({apps.length})
                    </h1>
                    <button
                      type="button"
                      onClick={() => setRegisterAppOpen(true)}
                      className="rounded-[7px] bg-[#3C323F] px-3.5 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#29252B]"
                    >
                      Register a new app
                    </button>
                  </div>
                  <div className="mt-4 divide-y divide-[#EFEFEF] rounded-[12px] border border-[#EAEAEA] bg-white">
                    {apps.map((app) => (
                      <div
                        key={app.id}
                        className="flex items-center justify-between px-5 py-3.5"
                      >
                        <div>
                          <p className="text-[13.5px] font-medium text-[#29252B]">
                            {app.name}
                          </p>
                          <p className="text-[12px] text-[#666666]">
                            {app.redirectUri} · Created {app.createdAt}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setApps((prev) =>
                              prev.filter((a) => a.id !== app.id)
                            )
                          }
                          className="text-[12px] text-rose-600 hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </main>
      </div>

      {/* Invite Members Modal */}
      {inviteOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setInviteOpen(false);
              setInviteEmail("");
              showToast("Team invitations are a demo placeholder");
            }}
            className="w-full max-w-sm rounded-[12px] border border-[#E5E5E5] bg-white p-5 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-[#29252B]">
                Invite members (Demo)
              </h2>
              <button
                type="button"
                onClick={() => setInviteOpen(false)}
                className="rounded-[6px] p-1 text-[#666666] hover:bg-[#F3F3F3]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <input
              type="email"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="colleague@company.com"
              className="mt-3 w-full rounded-[7px] border border-[#E5E5E5] px-3 py-2 text-[13px] focus:border-[#3C323F] focus:outline-none"
              autoFocus
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setInviteOpen(false)}
                className="rounded-[7px] border border-[#E5E5E5] px-3 py-1.5 text-[12.5px]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-[7px] bg-[#3C323F] px-3.5 py-1.5 text-[12.5px] font-medium text-white"
              >
                Send invite
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Billing Details Modal */}
      {billingModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setSavedBillingCompany(billingCompany.trim());
              setBillingModalOpen(false);
              showToast("Billing details saved (Demo)");
            }}
            className="w-full max-w-sm rounded-[12px] border border-[#E5E5E5] bg-white p-5 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-[#29252B]">
                Edit billing details (Demo)
              </h2>
              <button
                type="button"
                onClick={() => setBillingModalOpen(false)}
                className="rounded-[6px] p-1 text-[#666666] hover:bg-[#F3F3F3]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <input
              type="text"
              value={billingCompany}
              onChange={(e) => setBillingCompany(e.target.value)}
              placeholder="Company or legal name"
              className="mt-3 w-full rounded-[7px] border border-[#E5E5E5] px-3 py-2 text-[13px] focus:border-[#3C323F] focus:outline-none"
              autoFocus
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setBillingModalOpen(false)}
                className="rounded-[7px] border border-[#E5E5E5] px-3 py-1.5 text-[12.5px]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-[7px] bg-[#3C323F] px-3.5 py-1.5 text-[12.5px] font-medium text-white"
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Register App Modal */}
      {registerAppOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleRegisterApp}
            className="w-full max-w-md rounded-[12px] border border-[#E5E5E5] bg-white p-5 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-[#29252B]">
                Register a new app (Demo)
              </h2>
              <button
                type="button"
                onClick={() => setRegisterAppOpen(false)}
                className="rounded-[6px] p-1 text-[#666666] hover:bg-[#F3F3F3]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 space-y-3">
              <div>
                <label className="block text-[12px] font-medium">App name</label>
                <input
                  type="text"
                  value={appName}
                  onChange={(e) => setAppName(e.target.value)}
                  placeholder="My Formfield Integration"
                  className="mt-1 w-full rounded-[7px] border border-[#E5E5E5] px-3 py-2 text-[13px] focus:border-[#3C323F] focus:outline-none"
                  autoFocus
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium">
                  Redirect URI
                </label>
                <input
                  type="url"
                  value={appRedirect}
                  onChange={(e) => setAppRedirect(e.target.value)}
                  className="mt-1 w-full rounded-[7px] border border-[#E5E5E5] px-3 py-2 text-[13px] focus:border-[#3C323F] focus:outline-none"
                />
              </div>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRegisterAppOpen(false)}
                className="rounded-[7px] border border-[#E5E5E5] px-3 py-1.5 text-[12.5px]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-[7px] bg-[#3C323F] px-3.5 py-1.5 text-[12.5px] font-medium text-white"
              >
                Register app
              </button>
            </div>
          </form>
        </div>
      )}

      {/* View Plans Modal */}
      {plansOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-[12px] border border-[#E5E5E5] bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-[#29252B]">
                Demo Plans
              </h2>
              <button
                type="button"
                onClick={() => setPlansOpen(false)}
                className="rounded-[6px] p-1 text-[#666666] hover:bg-[#F3F3F3]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2.5 text-[13px] text-[#555555]">
              You are on the Free Demo Plan. Paid upgrades are disabled in this
              educational clone.
            </p>
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setPlansOpen(false)}
                className="rounded-[7px] bg-[#3C323F] px-3.5 py-1.5 text-[12.5px] font-medium text-white"
              >
                Close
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

export default function AdminSettingsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#F6F6F6] text-[13px] text-[#666666]">
          <Loader2 className="h-4 w-4 animate-spin mr-2" /> Loading settings...
        </div>
      }
    >
      <AdminSettingsContent />
    </Suspense>
  );
}
