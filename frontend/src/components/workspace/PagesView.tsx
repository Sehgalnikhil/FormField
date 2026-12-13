"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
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
  Mic,
  Send,
  Pencil,
  Copy,
  Sparkles,
  Loader2,
} from "lucide-react";
import { api, FormRecord, PageRecord } from "@/lib/api";

interface PagesViewProps {
  forms: FormRecord[];
  workspaceName?: string;
  aiCollapsed?: boolean;
  onExpandAi?: () => void;
}

const THEME_PRESETS: Array<{
  id: PageRecord["themePreset"];
  label: string;
  bg: string;
  accent: string;
  text: string;
}> = [
  { id: "plum", label: "Plum Studio", bg: "#261F28", accent: "#FFFFFF", text: "#FFFFFF" },
  { id: "olive", label: "Olive Editorial", bg: "#685B10", accent: "#D9F959", text: "#FAF9FB" },
  { id: "midnight", label: "Midnight Neon", bg: "#0F172A", accent: "#38BDF8", text: "#F8FAFC" },
  { id: "paper", label: "Minimal Paper", bg: "#FAF9FB", accent: "#3C323F", text: "#29252B" },
];

const HERO_LAYOUTS: Array<{ id: PageRecord["heroLayout"]; label: string; desc: string }> = [
  { id: "split", label: "Split Hero + Form", desc: "Copy on left, embedded form on right" },
  { id: "centered", label: "Centered Showcase", desc: "Centered headline above embedded form" },
  { id: "banner", label: "Banner Focus", desc: "Compact editorial header + form card" },
];

export function PagesView({
  forms,
  workspaceName = "My workspace",
  aiCollapsed = false,
  onExpandAi,
}: PagesViewProps) {
  const [pages, setPages] = useState<PageRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [privateOpen, setPrivateOpen] = useState(true);
  const [sharedOpen, setSharedOpen] = useState(true);
  const [sortBy, setSortBy] = useState<"date" | "title">("date");
  const [statusFilter, setStatusFilter] = useState<"all" | "published" | "draft">("all");
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");

  const [studioOpen, setStudioOpen] = useState(false);
  const [editingPage, setEditingPage] = useState<PageRecord | null>(null);
  const [learnOpen, setLearnOpen] = useState(false);
  const [inviteOpen, setInviteOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Studio editor fields
  const [newTitle, setNewTitle] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [newHeadline, setNewHeadline] = useState("");
  const [newSubheadline, setNewSubheadline] = useState("");
  const [newCta, setNewCta] = useState("Get matched");
  const [newFormId, setNewFormId] = useState(forms[0]?.id || "");
  const [newPreset, setNewPreset] = useState<PageRecord["themePreset"]>("plum");
  const [newLayout, setNewLayout] = useState<PageRecord["heroLayout"]>("split");
  const [newHighlights, setNewHighlights] = useState<string[]>([
    "Mobile-responsive conversational form",
    "Instant CRM & contact syncing",
    "Real-time analytics & conversion tracking",
  ]);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2600);
  }, []);

  useEffect(() => {
    let cancelled = false;
    api
      .listPages()
      .then((rows) => {
        if (!cancelled) setPages(rows);
      })
      .catch(() => {
        // ignore
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = pages.filter((p) => {
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.headline.toLowerCase().includes(q) ||
        p.embeddedFormTitle.toLowerCase().includes(q)
      );
    });
    if (sortBy === "title") {
      return [...list].sort((a, b) => a.title.localeCompare(b.title));
    }
    return list;
  }, [pages, searchQuery, sortBy, statusFilter]);

  const createFromTemplate = async (tpl: {
    title: string;
    headline: string;
    subheadline: string;
    ctaLabel: string;
    themePreset: PageRecord["themePreset"];
    heroLayout: PageRecord["heroLayout"];
    highlights: string[];
  }) => {
    if (saving) return;
    setSaving(true);
    const presetMeta = THEME_PRESETS.find((t) => t.id === tpl.themePreset) || THEME_PRESETS[0];
    try {
      const created = await api.createPage({
        title: tpl.title,
        headline: tpl.headline,
        subheadline: tpl.subheadline,
        ctaLabel: tpl.ctaLabel,
        embeddedFormId: forms[0]?.id || "",
        themePreset: tpl.themePreset,
        heroLayout: tpl.heroLayout,
        accentColor: presetMeta.accent,
        bgColor: presetMeta.bg,
        highlights: tpl.highlights,
      });
      setPages((prev) => [created, ...prev]);
      showToast(`Created "${created.title}" from template`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to create page");
    } finally {
      setSaving(false);
    }
  };

  const openCreateStudio = () => {
    setEditingPage(null);
    setNewTitle("");
    setNewSlug("");
    setNewHeadline("");
    setNewSubheadline(
      "Create landing pages to host your form, grow your business, and drive conversions."
    );
    setNewCta("Get matched");
    setNewFormId(forms[0]?.id || "");
    setNewPreset("plum");
    setNewLayout("split");
    setNewHighlights([
      "Mobile-responsive conversational form",
      "Instant CRM & contact syncing",
      "Real-time analytics & conversion tracking",
    ]);
    setStudioOpen(true);
  };

  const openEditStudio = (page: PageRecord) => {
    setEditingPage(page);
    setNewTitle(page.title);
    setNewSlug(page.slug);
    setNewHeadline(page.headline);
    setNewSubheadline(page.subheadline);
    setNewCta(page.ctaLabel);
    setNewFormId(page.embeddedFormId || forms[0]?.id || "");
    setNewPreset(page.themePreset || "plum");
    setNewLayout(page.heroLayout || "split");
    setNewHighlights(
      page.highlights?.length
        ? page.highlights
        : ["Mobile-responsive conversational form", "Instant CRM syncing"]
    );
    setStudioOpen(true);
  };

  const handleSaveStudio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    const presetMeta =
      THEME_PRESETS.find((t) => t.id === newPreset) || THEME_PRESETS[0];
    const targetForm = forms.find((f) => f.id === newFormId) || forms[0];
    const cleanHighlights = newHighlights.map((h) => h.trim()).filter(Boolean);

    try {
      if (editingPage) {
        const updated = await api.updatePage(editingPage.id, {
          title: newTitle.trim() || editingPage.title,
          slug: newSlug.trim() || editingPage.slug,
          headline: newHeadline.trim() || editingPage.headline,
          subheadline: newSubheadline.trim(),
          ctaLabel: newCta.trim() || "Get matched",
          embeddedFormId: targetForm?.id || "",
          themePreset: newPreset,
          heroLayout: newLayout,
          accentColor: presetMeta.accent,
          bgColor: presetMeta.bg,
          highlights: cleanHighlights,
        });
        setPages((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
        showToast(`Saved "${updated.title}"`);
      } else {
        const created = await api.createPage({
          title: newTitle.trim() || "FormField Landing Page",
          slug: newSlug.trim() || undefined,
          headline:
            newHeadline.trim() || "Build on-brand experiences in seconds",
          subheadline: newSubheadline.trim(),
          ctaLabel: newCta.trim() || "Get matched",
          embeddedFormId: targetForm?.id || "",
          themePreset: newPreset,
          heroLayout: newLayout,
          accentColor: presetMeta.accent,
          bgColor: presetMeta.bg,
          highlights: cleanHighlights,
        });
        setPages((prev) => [created, ...prev]);
        showToast(`Created page "${created.title}"`);
      }
      setStudioOpen(false);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Failed to save page");
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (page: PageRecord) => {
    const nextStatus = page.status === "published" ? "draft" : "published";
    setPages((prev) =>
      prev.map((p) => (p.id === page.id ? { ...p, status: nextStatus } : p))
    );
    try {
      const updated = await api.updatePage(page.id, { status: nextStatus });
      setPages((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      showToast(
        nextStatus === "published"
          ? `Published "/p/${updated.slug}"`
          : `Unpublished "${updated.title}"`
      );
    } catch (err) {
      setPages((prev) =>
        prev.map((p) => (p.id === page.id ? { ...p, status: page.status } : p))
      );
      showToast(err instanceof Error ? err.message : "Failed to update status");
    }
  };

  const handleCopyPublicLink = async (page: PageRecord) => {
    const url = `${window.location.origin}/p/${page.slug}`;
    try {
      await navigator.clipboard.writeText(url);
      showToast(
        page.status === "published"
          ? "Public page link copied"
          : "Link copied — publish page before sharing"
      );
    } catch {
      showToast(url);
    }
  };

  const deletePage = async (page: PageRecord) => {
    const snapshot = pages;
    setPages((prev) => prev.filter((p) => p.id !== page.id));
    try {
      await api.deletePage(page.id);
      showToast("Page deleted");
    } catch (err) {
      setPages(snapshot);
      showToast(err instanceof Error ? err.message : "Failed to delete page");
    }
  };

  const activePresetMeta =
    THEME_PRESETS.find((t) => t.id === newPreset) || THEME_PRESETS[0];

  return (
    <div className="flex-1 flex min-h-0 bg-white border-t border-[#E5E5E5]">
      {/* Left Sidebar */}
      <aside className="hidden md:flex w-[229px] shrink-0 flex-col justify-between border-r border-[#E5E5E5] bg-white px-3 py-3.5">
        <div>
          <button
            type="button"
            onClick={openCreateStudio}
            className="flex h-[38px] w-full items-center justify-center gap-1.5 rounded-[9px] bg-[#29252B] px-3 text-[13px] font-semibold text-white shadow-xs hover:bg-[#3C323F] transition-all"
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
              placeholder="Search pages"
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
          <div className="flex h-[56px] items-center justify-between border-b border-[#E5E5E5] pb-3.5 shrink-0">
            <div className="flex items-center gap-3">
              <h1 className="text-[24px] font-bold text-[#191919] tracking-[-0.025em]">
                {workspaceName} Pages
              </h1>
              <button
                type="button"
                onClick={() => setInviteOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-[8px] px-2.5 py-1 text-[12.5px] font-medium text-[#555555] hover:bg-[#F3F3F3] hover:text-[#29252B]"
              >
                <UserPlus className="h-3.5 w-3.5" />
                <span>Invite</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <div className="hidden sm:flex h-[32px] items-center rounded-[7px] border border-[#E5E5E5] bg-white p-0.5">
                {(
                  [
                    { id: "all", label: "All" },
                    { id: "published", label: "Live" },
                    { id: "draft", label: "Draft" },
                  ] as const
                ).map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setStatusFilter(st.id)}
                    className={`h-full rounded-[5px] px-2.5 text-[12px] transition-colors ${
                      statusFilter === st.id
                        ? "bg-[#EFEFEF] font-medium text-[#29252B]"
                        : "text-[#666666] hover:text-[#29252B]"
                    }`}
                  >
                    {st.label}
                  </button>
                ))}
              </div>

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

          {/* Loading / Empty State / Pages List & Grid */}
          {loading ? (
            <div className="flex-1 flex items-center justify-center text-[13px] text-[#666666]">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Loading pages...
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-8 sm:py-12 gap-10">
              <div className="grid w-full max-w-[860px] grid-cols-1 md:grid-cols-12 items-center gap-8 md:gap-10 rounded-[20px] border border-[#EAEAEF] bg-[#FAFAFB] p-6 sm:p-9 shadow-[0_4px_20px_rgba(25,25,25,0.03)]">
                <div className="md:col-span-6 text-left">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E7D8FA] bg-[#F5EEFD] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[#7C3AED]">
                    Pages Studio
                  </span>
                  <h2 className="mt-3 text-[28px] sm:text-[32px] font-bold text-[#191919] tracking-[-0.03em] leading-[1.15]">
                    Build on-brand webpages in seconds
                  </h2>
                  <p className="mt-3 text-[14px] leading-relaxed text-[#666666]">
                    Create landing pages to host your form, customize layout and
                    themes, and publish to a shareable URL.
                  </p>
                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={openCreateStudio}
                      className="inline-flex h-[40px] items-center gap-2 rounded-[10px] bg-[#6D28D9] px-4.5 text-[13px] font-semibold text-white shadow-[0_3px_12px_rgba(109,40,217,0.26)] hover:bg-[#5B21B6] transition-all active:scale-[0.98]"
                    >
                      <Plus className="h-4 w-4" />
                      <span>Create landing page</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setLearnOpen(true)}
                      className="inline-flex h-[40px] items-center rounded-[10px] border border-[#E5E5E5] bg-white px-3.5 text-[12.5px] font-medium text-[#29252B] hover:bg-[#F5F5F7] transition-colors"
                    >
                      Learn more about Pages
                    </button>
                  </div>
                </div>

                {/* Browser-Framed Landing Page Preview */}
                <div
                  aria-hidden="true"
                  className="md:col-span-6 overflow-hidden rounded-[16px] border border-[#2F2538]/20 shadow-[0_16px_40px_rgba(25,25,25,0.14)] transition-transform duration-300 hover:-translate-y-1"
                  style={{
                    background:
                      "linear-gradient(140deg, #2A1B3D 0%, #4C2A75 55%, #6D28D9 100%)",
                  }}
                >
                  <div className="flex items-center justify-between border-b border-white/10 bg-black/20 px-3.5 py-2">
                    <div className="flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-white/30" />
                      <span className="h-2 w-2 rounded-full bg-white/30" />
                      <span className="h-2 w-2 rounded-full bg-white/30" />
                    </div>
                    <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-medium text-white/80">
                      formfield.app/p/your-page
                    </span>
                    <span className="w-8" />
                  </div>
                  <div className="p-5 sm:p-6">
                    <div className="rounded-[12px] border border-white/15 bg-white/10 p-4 backdrop-blur-[4px]">
                      <div className="flex items-center justify-between text-white/90">
                        <span className="text-[11px] font-semibold tracking-tight">
                          Formfield Page
                        </span>
                        <div className="flex items-center gap-2.5 text-[10px] text-white/70">
                          <span>Overview</span>
                          <span>Form</span>
                          <span>Analytics</span>
                        </div>
                      </div>
                      <div className="mt-4 space-y-2 text-white">
                        <p className="text-[16px] font-bold tracking-[-0.02em] leading-snug">
                          Host your form on a custom landing page
                        </p>
                        <p className="text-[11.5px] leading-relaxed text-white/80">
                          Live embeds, curated theme presets, and real-time conversion tracking.
                        </p>
                        <div className="pt-2 flex items-center gap-2">
                          <span className="inline-flex items-center rounded-[7px] bg-[#D9F959] px-3 py-1 text-[11px] font-semibold text-[#191919]">
                            Get matched →
                          </span>
                          <span className="inline-flex items-center rounded-[7px] border border-white/25 bg-white/10 px-2.5 py-1 text-[10.5px] font-medium text-white/90">
                            Live embed
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* 1-Click Starter Templates */}
              <div className="w-full max-w-[860px]">
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-[12.5px] font-semibold uppercase tracking-[0.05em] text-[#666666]">
                    Or start from a landing page template
                  </p>
                  <span className="text-[12px] text-[#888888]">1-click publish ready</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                  {[
                    {
                      title: "Lead Capture Landing",
                      headline: "Book a personalized demo in 60 seconds",
                      subheadline: "Qualify leads and sync responses directly into your Contacts.",
                      ctaLabel: "Get started",
                      themePreset: "plum" as const,
                      heroLayout: "split" as const,
                      highlights: ["Instant lead routing", "Mobile-first conversational form", "Automated follow-ups"],
                      swatch: "from-[#4C2A75] to-[#7C3AED]",
                      badge: "Lead Gen",
                    },
                    {
                      title: "Product Waitlist Hub",
                      headline: "Be first in line for early access",
                      subheadline: "Collect beta signups with custom branding and view analytics.",
                      ctaLabel: "Join waitlist",
                      themePreset: "midnight" as const,
                      heroLayout: "centered" as const,
                      highlights: ["Shareable /p/ link", "Real-time signup counter", "Zero-code theme presets"],
                      swatch: "from-[#18181B] to-[#3F3F46]",
                      badge: "Launch",
                    },
                    {
                      title: "Event Registration",
                      headline: "Reserve your seat for our live workshop",
                      subheadline: "Capture RSVPs, dietary needs, and session preferences.",
                      ctaLabel: "Reserve spot",
                      themePreset: "olive" as const,
                      heroLayout: "split" as const,
                      highlights: ["Embedded RSVP form", "Automated reminders", "CSV attendee export"],
                      swatch: "from-[#685B10] to-[#B9C73A]",
                      badge: "Events",
                    },
                  ].map((tpl) => (
                    <button
                      key={tpl.title}
                      type="button"
                      disabled={saving}
                      onClick={() => void createFromTemplate(tpl)}
                      className="group flex flex-col justify-between rounded-[14px] border border-[#E5E5E5] bg-white p-4 text-left shadow-[0_1px_3px_rgba(25,25,25,0.03)] transition-all hover:border-[#8F43EE] hover:shadow-[0_6px_18px_rgba(143,67,238,0.08)] disabled:opacity-60"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`inline-block h-2.5 w-10 rounded-full bg-gradient-to-r ${tpl.swatch}`}
                          />
                          <span className="rounded-md bg-[#F5F5F7] px-2 py-0.5 text-[10.5px] font-semibold text-[#555555]">
                            {tpl.badge}
                          </span>
                        </div>
                        <div className="mt-3 flex items-center justify-between gap-2">
                          <span className="text-[14px] font-semibold tracking-[-0.01em] text-[#191919] group-hover:text-[#6D28D9] transition-colors">
                            {tpl.title}
                          </span>
                          <Plus className="h-4 w-4 shrink-0 text-[#888888] group-hover:text-[#6D28D9]" />
                        </div>
                        <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#666666] line-clamp-2">
                          {tpl.subheadline}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="py-5">
              <div className="mb-3 flex items-center justify-between">
                <p className="text-[12.5px] text-[#666666]">
                  {filtered.length} landing page{filtered.length === 1 ? "" : "s"}
                </p>
                <button
                  type="button"
                  onClick={openCreateStudio}
                  className="inline-flex items-center gap-1.5 rounded-[7px] bg-[#3C323F] px-3 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#29252B]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Create page</span>
                </button>
              </div>

              {viewMode === "list" ? (
                <div className="divide-y divide-[#EFEFEF] rounded-[10px] border border-[#E5E5E5] bg-white">
                  {filtered.map((p) => (
                    <div
                      key={p.id}
                      className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-[#FAFAFA]"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] text-white"
                          style={{ backgroundColor: p.bgColor || "#261F28" }}
                        >
                          <Layout className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="truncate text-[13.5px] font-medium text-[#29252B]">
                              {p.title}
                            </p>
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10.5px] font-medium ${
                                p.status === "published"
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-[#F3F3F3] text-[#666666]"
                              }`}
                            >
                              {p.status === "published" ? "Live" : "Draft"}
                            </span>
                          </div>
                          <p className="truncate text-[12px] text-[#666666]">
                            /p/{p.slug} · Embedded:{" "}
                            {p.embeddedFormId ? (
                              <Link
                                href={`/builder/${p.embeddedFormId}`}
                                className="text-[#3C323F] font-medium hover:underline"
                              >
                                {p.embeddedFormTitle}
                              </Link>
                            ) : (
                              <span>{p.embeddedFormTitle}</span>
                            )}{" "}
                            · {p.views} views
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEditStudio(p)}
                          className="inline-flex items-center gap-1 rounded-[6px] border border-[#E5E5E5] px-2.5 py-1 text-[12px] text-[#29252B] hover:bg-[#F3F3F3]"
                        >
                          <Pencil className="h-3 w-3" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleCopyPublicLink(p)}
                          className="inline-flex items-center gap-1 rounded-[6px] border border-[#E5E5E5] px-2.5 py-1 text-[12px] text-[#29252B] hover:bg-[#F3F3F3]"
                          title="Copy /p/[slug] link"
                        >
                          <Copy className="h-3 w-3" />
                        </button>
                        {p.status === "published" ? (
                          <a
                            href={`/p/${p.slug}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-[6px] border border-[#E5E5E5] px-2.5 py-1 text-[12px] text-[#29252B] hover:bg-[#F3F3F3]"
                          >
                            <Eye className="h-3 w-3" />
                            Open
                          </a>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openEditStudio(p)}
                            className="inline-flex items-center gap-1 rounded-[6px] border border-[#E5E5E5] px-2.5 py-1 text-[12px] text-[#29252B] hover:bg-[#F3F3F3]"
                          >
                            <Eye className="h-3 w-3" />
                            Preview
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void togglePublish(p)}
                          className="inline-flex items-center gap-1 rounded-[6px] border border-[#E5E5E5] px-2.5 py-1 text-[12px] text-[#29252B] hover:bg-[#F3F3F3]"
                        >
                          <Globe className="h-3 w-3" />
                          {p.status === "published" ? "Unpublish" : "Publish"}
                        </button>
                        <button
                          type="button"
                          onClick={() => void deletePage(p)}
                          aria-label={`Delete ${p.title}`}
                          className="rounded-[6px] p-1 text-[#777777] hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {filtered.map((p) => (
                    <div
                      key={p.id}
                      className="rounded-[12px] border border-[#E5E5E5] bg-white overflow-hidden flex flex-col justify-between"
                    >
                      <div
                        className="p-4 text-white"
                        style={{ backgroundColor: p.bgColor || "#261F28" }}
                      >
                        <div className="flex items-center justify-between text-[11px] opacity-80">
                          <span>{p.themePreset} · {p.heroLayout}</span>
                          <span>{p.views} views</span>
                        </div>
                        <h3 className="mt-2 font-medium text-[15px] truncate">
                          {p.title}
                        </h3>
                        <p className="mt-1 text-[12px] opacity-80 line-clamp-2">
                          {p.headline}
                        </p>
                      </div>
                      <div className="p-3 flex items-center justify-between gap-2 bg-white">
                        <span className="text-[11px] text-[#666666] truncate">
                          /p/{p.slug}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditStudio(p)}
                            className="rounded px-2 py-1 text-[11.5px] border border-[#E5E5E5] hover:bg-[#F3F3F3]"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => void togglePublish(p)}
                            className="rounded px-2 py-1 text-[11.5px] bg-[#3C323F] text-white"
                          >
                            {p.status === "published" ? "Live" : "Publish"}
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </main>

      {/* Deep Page Studio Modal (Create & Edit with Live Preview) */}
      {studioOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveStudio}
            className="w-full max-w-[920px] max-h-[90vh] overflow-y-auto rounded-[14px] border border-[#E5E5E5] bg-white p-5 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#E5E5E5] pb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#8F43EE]" />
                <h2 className="text-[16px] font-semibold text-[#29252B]">
                  {editingPage ? `Edit Page — ${editingPage.title}` : "Create FormField Page"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setStudioOpen(false)}
                className="rounded-[6px] p-1 text-[#666666] hover:bg-[#F3F3F3]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Editor Controls */}
              <div className="lg:col-span-6 space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[12px] font-medium text-[#29252B]">
                      Page name
                    </label>
                    <input
                      type="text"
                      value={newTitle}
                      onChange={(e) => setNewTitle(e.target.value)}
                      placeholder="e.g., FitCo Membership"
                      className="mt-1 w-full rounded-[7px] border border-[#E5E5E5] px-3 py-1.5 text-[13px] focus:border-[#3C323F] focus:outline-none"
                      autoFocus
                    />
                  </div>
                  <div>
                    <label className="block text-[12px] font-medium text-[#29252B]">
                      URL slug
                    </label>
                    <input
                      type="text"
                      value={newSlug}
                      onChange={(e) => setNewSlug(e.target.value)}
                      placeholder="auto-generated"
                      className="mt-1 w-full rounded-[7px] border border-[#E5E5E5] px-3 py-1.5 text-[13px] focus:border-[#3C323F] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[12px] font-medium text-[#29252B]">
                    Hero headline
                  </label>
                  <input
                    type="text"
                    value={newHeadline}
                    onChange={(e) => setNewHeadline(e.target.value)}
                    placeholder="Find the perfect plan in 60 seconds"
                    className="mt-1 w-full rounded-[7px] border border-[#E5E5E5] px-3 py-1.5 text-[13px] focus:border-[#3C323F] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[12px] font-medium text-[#29252B]">
                    Subheadline
                  </label>
                  <textarea
                    rows={2}
                    value={newSubheadline}
                    onChange={(e) => setNewSubheadline(e.target.value)}
                    className="mt-1 w-full rounded-[7px] border border-[#E5E5E5] px-3 py-1.5 text-[12.5px] focus:border-[#3C323F] focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[12px] font-medium text-[#29252B]">
                      Embedded form
                    </label>
                    <select
                      value={newFormId}
                      onChange={(e) => setNewFormId(e.target.value)}
                      className="mt-1 w-full rounded-[7px] border border-[#E5E5E5] px-2.5 py-1.5 text-[12.5px] focus:border-[#3C323F] focus:outline-none"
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
                      className="mt-1 w-full rounded-[7px] border border-[#E5E5E5] px-3 py-1.5 text-[13px] focus:border-[#3C323F] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[12px] font-medium text-[#29252B] mb-1">
                    Theme preset
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {THEME_PRESETS.map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setNewPreset(t.id)}
                        className={`flex items-center gap-2 rounded-[7px] border px-2.5 py-1.5 text-[12px] ${
                          newPreset === t.id
                            ? "border-[#3C323F] bg-[#F6F6F8] font-medium"
                            : "border-[#E5E5E5] hover:bg-[#FAFAFA]"
                        }`}
                      >
                        <span
                          className="h-3.5 w-3.5 rounded-full border border-black/15"
                          style={{ backgroundColor: t.bg }}
                        />
                        <span>{t.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[12px] font-medium text-[#29252B] mb-1">
                    Hero layout
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {HERO_LAYOUTS.map((l) => (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() => setNewLayout(l.id)}
                        className={`rounded-[7px] border px-2.5 py-1.5 text-left text-[11.5px] ${
                          newLayout === l.id
                            ? "border-[#3C323F] bg-[#F6F6F8] font-medium"
                            : "border-[#E5E5E5] hover:bg-[#FAFAFA]"
                        }`}
                      >
                        {l.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-[12px] font-medium text-[#29252B]">
                    Key highlights (one per line)
                  </label>
                  <textarea
                    rows={3}
                    value={newHighlights.join("\n")}
                    onChange={(e) => setNewHighlights(e.target.value.split("\n"))}
                    className="mt-1 w-full rounded-[7px] border border-[#E5E5E5] px-3 py-1.5 text-[12px] focus:border-[#3C323F] focus:outline-none"
                  />
                </div>
              </div>

              {/* Right Live Mini Preview */}
              <div className="lg:col-span-6 flex flex-col">
                <span className="text-[11.5px] font-medium text-[#666666] mb-1.5">
                  Live Page Preview
                </span>
                <div
                  className="flex-1 rounded-[12px] p-5 flex flex-col justify-between border border-black/10"
                  style={{
                    backgroundColor: activePresetMeta.bg,
                    color: activePresetMeta.text,
                  }}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-[11px] opacity-80">
                      <span className="font-semibold">
                        {newTitle || "FormField Page"}
                      </span>
                      <span>{newLayout} layout</span>
                    </div>
                    <h3 className="font-display-serif text-[22px] leading-tight">
                      {newHeadline || "Build on-brand experiences in seconds"}
                    </h3>
                    <p className="text-[12px] opacity-80">
                      {newSubheadline ||
                        "Create landing pages to host your form and drive conversions."}
                    </p>
                    <ul className="space-y-1 text-[11.5px] pt-1">
                      {newHighlights
                        .map((h) => h.trim())
                        .filter(Boolean)
                        .slice(0, 3)
                        .map((h, i) => (
                          <li key={i} className="flex items-center gap-1.5">
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
                            <span>{h}</span>
                          </li>
                        ))}
                    </ul>
                    <span
                      className="inline-block rounded-[7px] px-3.5 py-1.5 text-[12px] font-semibold"
                      style={{
                        backgroundColor: activePresetMeta.accent,
                        color:
                          activePresetMeta.id === "paper" ? "#FFFFFF" : "#261F28",
                      }}
                    >
                      {newCta || "Get matched"} →
                    </span>
                  </div>
                  <div className="mt-4 rounded-[8px] border border-current/20 bg-current/[0.06] p-3 text-[11.5px]">
                    Embedded Form:{" "}
                    <strong>
                      {forms.find((f) => f.id === newFormId)?.title ||
                        "Select a form"}
                    </strong>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2 border-t border-[#E5E5E5] pt-4">
              <button
                type="button"
                onClick={() => setStudioOpen(false)}
                className="rounded-[7px] border border-[#E5E5E5] px-3.5 py-1.5 text-[12.5px] text-[#29252B] hover:bg-[#F6F6F6]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-[7px] bg-[#3C323F] px-4 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#29252B] disabled:opacity-60"
              >
                {saving
                  ? "Saving..."
                  : editingPage
                  ? "Save page"
                  : "Create page"}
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
            <div className="flex items-center justify-between border-b border-[#E5E5E5] pb-3">
              <h2 className="text-[15px] font-semibold text-[#29252B]">
                About FormField Pages
              </h2>
              <button
                type="button"
                onClick={() => setLearnOpen(false)}
                className="rounded-[6px] p-1 text-[#666666] hover:bg-[#F3F3F3]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 space-y-2.5 text-[13px] text-[#444444]">
              <p>
                Pages turn any published FormField form into a shareable landing
                page at <code>/p/[slug]</code> with custom themes, hero layouts,
                and embedded live forms.
              </p>
              <ul className="space-y-1.5 text-[12.5px]">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Persists to SQLite / Turso database</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Tracks public landing page views</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  <span>Embeds live forms directly on the page</span>
                </li>
              </ul>
            </div>
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setLearnOpen(false)}
                className="rounded-[7px] bg-[#3C323F] px-3.5 py-1.5 text-[12.5px] font-medium text-white"
              >
                Got it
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
            <div className="flex items-center justify-between border-b border-[#E5E5E5] pb-3">
              <h2 className="text-[15px] font-semibold text-[#29252B]">
                Team collaboration (Coming Soon)
              </h2>
              <button
                type="button"
                onClick={() => setInviteOpen(false)}
                className="rounded-[6px] p-1 text-[#666666] hover:bg-[#F3F3F3]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-3 text-[12.5px] leading-relaxed text-[#555555]">
              Multi-user workspace invitations are outside the core demo scope.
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

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-[8px] bg-[#29252B] px-4 py-2 text-[12.5px] font-medium text-white shadow-lg">
          {toast}
        </div>
      )}
    </div>
  );
}
