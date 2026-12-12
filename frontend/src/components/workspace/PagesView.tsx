"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Search,
  LayoutGrid,
  ChevronUp,
  ChevronDown,
  UserPlus,
  Calendar,
  List as ListIcon,
  Layout,
  Globe,
  Eye,
  Trash2,
  X,
  CheckCircle2,
  ExternalLink,
  Mic,
  Send,
  MousePointer2,
} from "lucide-react";
import { FormRecord } from "@/lib/api";

export interface DemoPage {
  id: string;
  title: string;
  slug: string;
  headline: string;
  subheadline: string;
  ctaLabel: string;
  embeddedFormId: string;
  embeddedFormTitle: string;
  embeddedFormSlug: string;
  status: "published" | "draft";
  views: number;
  createdAt: string;
}

interface PagesViewProps {
  forms: FormRecord[];
  workspaceName?: string;
  aiCollapsed?: boolean;
  onExpandAi?: () => void;
}

export function PagesView({
  forms,
  workspaceName = "My workspace",
  aiCollapsed = false,
  onExpandAi,
}: PagesViewProps) {
  const [pages, setPages] = useState<DemoPage[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [privateOpen, setPrivateOpen] = useState(true);
  const [sharedOpen, setSharedOpen] = useState(true);
  const [sortBy, setSortBy] = useState<"date" | "title">("date");
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");

  const [createOpen, setCreateOpen] = useState(false);
  const [learnOpen, setLearnOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [previewPage, setPreviewPage] = useState<DemoPage | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Create form state
  const [newTitle, setNewTitle] = useState("");
  const [newHeadline, setNewHeadline] = useState("");
  const [newCta, setNewCta] = useState("Get matched");
  const [newFormId, setNewFormId] = useState(forms[0]?.id || "");

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = pages.filter((p) =>
      q
        ? p.title.toLowerCase().includes(q) ||
          p.embeddedFormTitle.toLowerCase().includes(q)
        : true
    );
    if (sortBy === "title") {
      return [...list].sort((a, b) => a.title.localeCompare(b.title));
    }
    return list;
  }, [pages, searchQuery, sortBy]);

  const openCreateModal = () => {
    setNewFormId(forms[0]?.id || "");
    setCreateOpen(true);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const targetForm = forms.find((f) => f.id === newFormId) || forms[0];
    const title = newTitle.trim() || "FitCo Membership Page";
    const slug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");

    const item: DemoPage = {
      id: `page-${Date.now()}`,
      title,
      slug: slug || `page-${Date.now()}`,
      headline: newHeadline.trim() || "Find the perfect FitCo membership",
      subheadline:
        "Create landing pages to host your form, grow your business, and drive conversions.",
      ctaLabel: newCta.trim() || "Get matched",
      embeddedFormId: targetForm?.id || "form-fitco-lead-gen",
      embeddedFormTitle: targetForm?.title || "FitCo Lead Generation",
      embeddedFormSlug: targetForm?.slug || "fitco-lead-gen",
      status: "draft",
      views: 0,
      createdAt: "Just now",
    };

    setPages((prev) => [item, ...prev]);
    setNewTitle("");
    setNewHeadline("");
    setCreateOpen(false);
    showToast(`Created page "${item.title}"`);
  };

  const togglePublish = (id: string) => {
    setPages((prev) =>
      prev.map((p) =>
        p.id === id
          ? { ...p, status: p.status === "published" ? "draft" : "published" }
          : p
      )
    );
  };

  const deletePage = (id: string) => {
    setPages((prev) => prev.filter((p) => p.id !== id));
    showToast("Page deleted");
  };

  return (
    <div className="flex-1 flex min-h-0 bg-white border-t border-[#E5E5E5]">
      {/* Left Sidebar (matching exact Typeform Pages reference) */}
      <aside className="hidden md:flex w-[229px] shrink-0 flex-col justify-between border-r border-[#E5E5E5] bg-white px-3 py-3.5">
        <div>
          <button
            type="button"
            onClick={openCreateModal}
            className="flex h-[36px] w-full items-center justify-center gap-1.5 rounded-[8px] bg-[#3C323F] px-3 text-[13px] font-medium text-white hover:bg-[#29252B] transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Create page</span>
          </button>

          <div className="relative mt-3">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#777777]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search"
              className="h-[32px] w-full rounded-[7px] border border-transparent bg-transparent pl-8 pr-2 text-[12.5px] text-[#29252B] placeholder:text-[#666666] hover:bg-[#F6F6F6] focus:border-[#E5E5E5] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="my-3 h-px bg-[#EBEBEB]" />

          <div className="flex items-center gap-2 px-2 py-1 text-[12.5px] font-medium text-[#29252B]">
            <LayoutGrid className="h-3.5 w-3.5 text-[#555555]" />
            <span>Workspaces</span>
          </div>

          {/* Private Group */}
          <div className="mt-2">
            <button
              type="button"
              onClick={() => setPrivateOpen((v) => !v)}
              className="flex w-full items-center justify-between px-2 py-1.5 text-[11.5px] font-medium text-[#666666] hover:text-[#29252B]"
            >
              <span>Private</span>
              {privateOpen ? (
                <ChevronUp className="h-3 w-3" />
              ) : (
                <ChevronDown className="h-3 w-3" />
              )}
            </button>
            {privateOpen && (
              <div className="mt-0.5 space-y-0.5">
                <div className="flex items-center justify-between rounded-[7px] bg-[#EFEFEF] px-2.5 py-2 text-[12.5px] font-medium text-[#29252B]">
                  <span className="truncate">{workspaceName}</span>
                  <span className="text-[12px] text-[#666666]">
                    {pages.length}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Shared Group */}
          <div className="mt-3">
            <button
              type="button"
              onClick={() => setSharedOpen((v) => !v)}
              className="flex w-full items-center justify-between px-2 py-1.5 text-[11.5px] font-medium text-[#666666] hover:text-[#29252B]"
            >
              <span>Shared</span>
              {sharedOpen ? (
                <ChevronUp className="h-3 w-3" />
              ) : (
                <ChevronDown className="h-3 w-3" />
              )}
            </button>
            {sharedOpen && (
              <p className="px-2.5 py-1.5 text-[12px] text-[#888888]">
                No workspaces yet
              </p>
            )}
          </div>
        </div>

        {/* Compact AI composer when AI sidebar is collapsed */}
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

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col overflow-y-auto bg-white px-[20px] sm:px-[30px] py-4">
        <div className="mx-auto w-full max-w-[1100px] flex-1 flex flex-col">
          {/* Workspace Header */}
          <div className="flex h-[52px] items-center justify-between border-b border-[#E5E5E5] pb-3 shrink-0">
            <div className="flex items-center gap-3">
              <h1 className="text-[20px] font-normal text-[#29252B] tracking-[-0.01em]">
                {workspaceName}
              </h1>
              <button
                type="button"
                onClick={() => setInviteOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-[6px] px-2 py-1 text-[12.5px] text-[#555555] hover:bg-[#F3F3F3] hover:text-[#29252B]"
              >
                <UserPlus className="h-3.5 w-3.5" />
                <span>Invite</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setSortBy((prev) => (prev === "date" ? "title" : "date"))
                }
                className="flex h-[32px] items-center gap-1.5 rounded-[7px] border border-[#E5E5E5] bg-white px-2.5 text-[12.5px] text-[#29252B] hover:bg-[#FAFAFA]"
              >
                <Calendar className="h-3.5 w-3.5 text-[#666666]" />
                <span>{sortBy === "date" ? "Date created" : "Name"}</span>
                <ChevronDown className="h-3.5 w-3.5 text-[#666666]" />
              </button>

              <div className="flex h-[32px] items-center rounded-[7px] border border-[#E5E5E5] bg-white p-0.5">
                <button
                  type="button"
                  onClick={() => setViewMode("list")}
                  className={`flex h-full items-center gap-1 rounded-[5px] px-2.5 text-[12.5px] ${
                    viewMode === "list"
                      ? "bg-[#EFEFEF] font-medium text-[#29252B]"
                      : "text-[#666666]"
                  }`}
                >
                  <ListIcon className="h-3.5 w-3.5" />
                  <span>List</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  className={`flex h-full items-center gap-1 rounded-[5px] px-2.5 text-[12.5px] ${
                    viewMode === "grid"
                      ? "bg-[#EFEFEF] font-medium text-[#29252B]"
                      : "text-[#666666]"
                  }`}
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                  <span>Grid</span>
                </button>
              </div>
            </div>
          </div>

          {/* Empty State (exact reference) vs Created Pages */}
          {filtered.length === 0 ? (
            <div className="flex-1 flex items-center justify-center py-12">
              <div className="flex flex-col md:flex-row items-center gap-10 md:gap-12 max-w-[740px]">
                {/* Left Copy + CTA */}
                <div className="max-w-[300px] text-left">
                  <h2 className="text-[22px] font-normal text-[#29252B] tracking-[-0.01em] leading-[28px]">
                    Build on-brand webpages in seconds
                  </h2>
                  <p className="mt-2.5 text-[13px] leading-[19px] text-[#555555]">
                    Create landing pages to host your form, grow your business,
                    and drive conversions.
                  </p>
                  <button
                    type="button"
                    onClick={openCreateModal}
                    className="mt-5 inline-flex h-[34px] items-center gap-1.5 rounded-[7px] bg-[#3C323F] px-3.5 text-[12.5px] font-medium text-white hover:bg-[#29252B] transition-colors"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Create landing page</span>
                  </button>
                  <p className="mt-3.5 text-[12px] text-[#555555]">
                    <button
                      type="button"
                      onClick={() => setLearnOpen(true)}
                      className="underline hover:text-[#29252B]"
                    >
                      Learn more about Pages
                    </button>
                  </p>
                </div>

                {/* Right Olive-Gold Webpage Mockup Card */}
                <div
                  aria-hidden="true"
                  className="relative h-[222px] w-[336px] shrink-0 overflow-hidden rounded-[12px] p-4 shadow-sm"
                  style={{
                    background:
                      "linear-gradient(135deg, #B9C73A 0%, #8A7A1C 52%, #685B10 100%)",
                  }}
                >
                  {/* Translucent Webpage Frame */}
                  <div className="h-full w-full rounded-[8px] border border-white/25 bg-white/10 p-3 backdrop-blur-[2px]">
                    {/* Mini Navbar */}
                    <div className="flex items-center justify-between text-white/95">
                      <span className="text-[9px] font-semibold italic tracking-tight">
                        FitCo
                      </span>
                      <div className="flex items-center gap-2 text-[6.5px] text-white/80">
                        <span>About</span>
                        <span>Pricing</span>
                        <span>Login</span>
                        <span>Sign up</span>
                      </div>
                    </div>

                    {/* Hero Photo Card */}
                    <div className="relative mt-2 h-[96px] w-full overflow-hidden rounded-[6px] bg-[#2D251C]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/showcase/feature-forms.jpg"
                        alt=""
                        className="h-full w-full object-cover opacity-75"
                      />
                      <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/25 px-3 text-center">
                        <p className="text-[11px] font-semibold leading-[14px] text-white">
                          Find the perfect
                          <br />
                          FitCo membership
                        </p>
                        <div className="relative mt-2 inline-flex items-center">
                          <span className="rounded-[4px] bg-[#D9F959] px-2.5 py-0.5 text-[7px] font-semibold text-[#29252B] shadow-sm">
                            Get matched
                          </span>
                          <MousePointer2 className="ml-[-4px] mt-3 h-3.5 w-3.5 fill-white text-[#29252B]" />
                        </div>
                      </div>
                    </div>

                    {/* Lower Content Row */}
                    <div className="mt-2.5 flex items-center gap-2.5">
                      <div className="h-[42px] w-[86px] shrink-0 overflow-hidden rounded-[4px] bg-[#3E3524]">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src="/showcase/feature-growth.jpg"
                          alt=""
                          className="h-full w-full object-cover opacity-85"
                        />
                      </div>
                      <div className="flex-1 space-y-1">
                        <p className="text-[6.5px] font-medium text-white/95">
                          Discover our memberships
                        </p>
                        <div className="h-1 w-full rounded-full bg-white/30" />
                        <div className="h-1 w-4/5 rounded-full bg-white/25" />
                        <div className="h-1 w-3/5 rounded-full bg-white/20" />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          ) : viewMode === "list" ? (
            <div className="mt-4 divide-y divide-[#EFEFEF] rounded-[10px] border border-[#E5E5E5] bg-white">
              {filtered.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-[#FAFAFA]"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-[#E6F4F4] text-[#137A7F]">
                      <Layout className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-[13.5px] font-medium text-[#29252B]">
                        {p.title}
                      </p>
                      <p className="text-[12px] text-[#666666]">
                        Embeds:{" "}
                        <Link
                          href={`/builder/${p.embeddedFormId}`}
                          className="font-medium text-[#3C323F] hover:underline"
                        >
                          {p.embeddedFormTitle}
                        </Link>{" "}
                        · Created {p.createdAt}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => togglePublish(p.id)}
                      className={`rounded-full px-2.5 py-0.5 text-[11.5px] font-medium ${
                        p.status === "published"
                          ? "bg-[#E6F4F4] text-[#137A7F]"
                          : "bg-[#F0F0F0] text-[#666666]"
                      }`}
                    >
                      {p.status === "published" ? "Published" : "Draft"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewPage(p)}
                      className="flex items-center gap-1 rounded-[7px] border border-[#E5E5E5] bg-white px-2.5 py-1 text-[12px] text-[#29252B] hover:bg-[#F6F6F6]"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>Preview</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => deletePage(p.id)}
                      className="rounded-[6px] p-1.5 text-[#777777] hover:bg-rose-50 hover:text-rose-600"
                      aria-label={`Delete ${p.title}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {filtered.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-col justify-between rounded-[12px] border border-[#E5E5E5] bg-white p-4"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                          p.status === "published"
                            ? "bg-[#E6F4F4] text-[#137A7F]"
                            : "bg-[#F0F0F0] text-[#666666]"
                        }`}
                      >
                        {p.status === "published" ? "Published" : "Draft"}
                      </span>
                      <span className="text-[11.5px] text-[#777777]">
                        {p.createdAt}
                      </span>
                    </div>
                    <h3 className="mt-3 text-[14px] font-medium text-[#29252B]">
                      {p.title}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-[12.5px] text-[#666666]">
                      {p.headline}
                    </p>
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-[#F0F0F0] pt-3">
                    <span className="truncate text-[11.5px] text-[#777777]">
                      {p.embeddedFormTitle}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPreviewPage(p)}
                      className="flex items-center gap-1 rounded-[6px] border border-[#E5E5E5] px-2.5 py-1 text-[12px] text-[#29252B] hover:bg-[#F6F6F6]"
                    >
                      <Eye className="h-3 w-3" />
                      Preview
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Create Landing Page Modal */}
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
                Create landing page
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
                  Page title
                </label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g., FitCo Membership Page"
                  className="mt-1 w-full rounded-[7px] border border-[#E5E5E5] px-3 py-2 text-[13px] focus:border-[#3C323F] focus:outline-none"
                  autoFocus
                />
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#29252B]">
                  Hero headline
                </label>
                <input
                  type="text"
                  value={newHeadline}
                  onChange={(e) => setNewHeadline(e.target.value)}
                  placeholder="e.g., Find the perfect FitCo membership"
                  className="mt-1 w-full rounded-[7px] border border-[#E5E5E5] px-3 py-2 text-[13px] focus:border-[#3C323F] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[12px] font-medium text-[#29252B]">
                  Embedded form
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
                  CTA button label
                </label>
                <input
                  type="text"
                  value={newCta}
                  onChange={(e) => setNewCta(e.target.value)}
                  className="mt-1 w-full rounded-[7px] border border-[#E5E5E5] px-3 py-2 text-[13px] focus:border-[#3C323F] focus:outline-none"
                />
              </div>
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
                className="rounded-[7px] bg-[#3C323F] px-3.5 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#29252B]"
              >
                Create landing page
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Learn More Modal */}
      {learnOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-[12px] border border-[#E5E5E5] bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-[#29252B]">
                About Formfield Pages (Demo)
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
              Formfield Pages lets you create on-brand landing pages that embed
              any of your published forms. Customize your headline, select a
              form from your workspace, and preview the live experience.
            </p>
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setLearnOpen(false);
                  openCreateModal();
                }}
                className="rounded-[7px] bg-[#3C323F] px-3.5 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#29252B]"
              >
                Create landing page
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Invite Modal */}
      {inviteOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-[12px] border border-[#E5E5E5] bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-[#29252B]">
                Invite team members (Demo)
              </h2>
              <button
                type="button"
                onClick={() => setInviteOpen(false)}
                className="rounded-[6px] p-1 text-[#666666] hover:bg-[#F3F3F3]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2.5 text-[13px] text-[#555555]">
              Team invitations are a placeholder in this local demo workspace.
            </p>
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setInviteOpen(false)}
                className="rounded-[7px] bg-[#3C323F] px-3.5 py-1.5 text-[12.5px] font-medium text-white"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Page Preview Modal */}
      {previewPage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-2xl overflow-hidden rounded-[12px] border border-[#E5E5E5] bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#E5E5E5] bg-[#F6F6F6] px-4 py-2.5">
              <div className="flex items-center gap-2 text-[12.5px] text-[#555555]">
                <Globe className="h-3.5 w-3.5" />
                <span>formfield.local/pages/{previewPage.slug}</span>
              </div>
              <button
                type="button"
                onClick={() => setPreviewPage(null)}
                className="rounded-[6px] p-1 text-[#666666] hover:bg-[#E5E5E5]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="p-8 text-center">
              <span className="rounded-full bg-[#F4EDFC] px-2.5 py-0.5 text-[11px] font-medium text-[#8F43EE]">
                Formfield Page Preview (Demo)
              </span>
              <h2 className="mt-4 text-[26px] font-medium text-[#29252B]">
                {previewPage.headline}
              </h2>
              <p className="mx-auto mt-2 max-w-md text-[14px] text-[#666666]">
                {previewPage.subheadline}
              </p>
              <div className="mt-6 flex items-center justify-center gap-3">
                <Link
                  href={`/f/${previewPage.embeddedFormSlug}`}
                  className="inline-flex items-center gap-1.5 rounded-[8px] bg-[#3C323F] px-5 py-2.5 text-[13.5px] font-medium text-white hover:bg-[#29252B]"
                >
                  <span>{previewPage.ctaLabel}</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
              </div>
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
