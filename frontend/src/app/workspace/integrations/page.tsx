"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ChevronDown,
  LayoutGrid,
  Webhook,
  CheckCircle2,
  X,
  Search,
} from "lucide-react";

interface DemoIntegration {
  id: string;
  name: string;
  category: string;
  description: string;
}

const CATALOG: DemoIntegration[] = [
  {
    id: "slack",
    name: "Slack",
    category: "Messaging",
    description: "Send instant form response alerts to any Slack channel.",
  },
  {
    id: "hubspot",
    name: "HubSpot",
    category: "CRM",
    description: "Sync leads and form answers directly to HubSpot contacts.",
  },
  {
    id: "sheets",
    name: "Google Sheets",
    category: "Spreadsheets",
    description: "Append every new submission as a row in Google Sheets.",
  },
  {
    id: "notion",
    name: "Notion",
    category: "Productivity",
    description: "Send survey responses into a Notion database.",
  },
];

export default function IntegrationsPage() {
  const [activeNav, setActiveNav] = useState<"connected" | "webhooks" | "import">(
    "connected"
  );
  const [connectedIds, setConnectedIds] = useState<string[]>([]);
  const [directoryOpen, setDirectoryOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const connectedItems = CATALOG.filter((i) => connectedIds.includes(i.id));
  const filteredCatalog = CATALOG.filter(
    (i) =>
      !query.trim() ||
      i.name.toLowerCase().includes(query.toLowerCase()) ||
      i.category.toLowerCase().includes(query.toLowerCase())
  );

  const toggleConnect = (item: DemoIntegration) => {
    setConnectedIds((prev) => {
      const exists = prev.includes(item.id);
      const next = exists
        ? prev.filter((x) => x !== item.id)
        : [...prev, item.id];
      showToast(
        exists
          ? `Disconnected ${item.name} (Demo)`
          : `Connected ${item.name} (Demo)`
      );
      return next;
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#29252B]">
      {/* Top Bar */}
      <header className="flex h-[56px] shrink-0 items-center border-b border-[#E5E5E5] bg-white px-5">
        <Link
          href="/workspace"
          className="inline-flex items-center gap-3 rounded-[7px] px-2 py-1.5 text-[14px] font-medium text-[#29252B] hover:bg-[#F6F6F6] transition-colors"
        >
          <ChevronDown className="h-4 w-4 text-[#555555]" />
          <span>Integrations</span>
        </Link>
      </header>

      <div className="flex flex-1 min-h-0">
        {/* Left Sidebar */}
        <aside className="hidden sm:block w-[229px] shrink-0 border-r border-[#E5E5E5] bg-white px-3 py-4">
          <button
            type="button"
            onClick={() => setDirectoryOpen(true)}
            className="flex h-[36px] w-full items-center justify-center gap-2 rounded-[8px] bg-[#3C323F] px-3 text-[13px] font-medium text-white hover:bg-[#29252B] transition-colors"
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span>Find an integration</span>
          </button>

          <div className="mt-5">
            <div className="flex items-center gap-2 px-2.5 py-1.5 text-[12.5px] font-medium text-[#29252B]">
              <LayoutGrid className="h-3.5 w-3.5 text-[#555555]" />
              <span>Integrations</span>
            </div>
            <button
              type="button"
              onClick={() => setActiveNav("connected")}
              className={`mt-1 flex w-full items-center justify-between rounded-[7px] px-2.5 py-2 text-[12.5px] transition-colors ${
                activeNav === "connected"
                  ? "bg-[#EFEFEF] font-medium text-[#29252B]"
                  : "text-[#555555] hover:bg-[#F6F6F6]"
              }`}
            >
              <span>Connected integrations</span>
              <span className="text-[12px] text-[#777777]">
                {connectedItems.length}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveNav("webhooks")}
              className={`mt-2 flex w-full items-center gap-2 rounded-[7px] px-2.5 py-2 text-[12.5px] transition-colors ${
                activeNav === "webhooks"
                  ? "bg-[#EFEFEF] font-medium text-[#29252B]"
                  : "text-[#555555] hover:bg-[#F6F6F6]"
              }`}
            >
              <Webhook className="h-3.5 w-3.5 text-[#555555]" />
              <span>Webhooks</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveNav("import")}
              className={`mt-1 flex w-full items-center justify-between rounded-[7px] px-2.5 py-2 text-[12.5px] transition-colors ${
                activeNav === "import"
                  ? "bg-[#EFEFEF] font-medium text-[#29252B]"
                  : "text-[#555555] hover:bg-[#F6F6F6]"
              }`}
            >
              <span>Data import</span>
              <span className="text-[12px] text-[#777777]">0</span>
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 flex flex-col bg-white px-7 py-6">
          <div className="border-b border-[#EFEFEF] pb-4">
            <h1 className="text-[19px] font-normal text-[#29252B]">
              {activeNav === "connected"
                ? "Connected Integrations"
                : activeNav === "webhooks"
                ? "Webhooks (Demo)"
                : "Data import (Demo)"}
            </h1>
            <button
              type="button"
              onClick={() => showToast("Showing all workspaces")}
              className="mt-2.5 inline-flex items-center gap-1.5 rounded-[7px] border border-[#E5E5E5] bg-white px-2.5 py-1 text-[12px] text-[#29252B] hover:bg-[#FAFAFA]"
            >
              <LayoutGrid className="h-3.5 w-3.5 text-[#666666]" />
              <span>All workspaces</span>
              <ChevronDown className="h-3 w-3 text-[#666666]" />
            </button>
          </div>

          {activeNav === "connected" && connectedItems.length === 0 ? (
            <div className="flex-1 flex flex-col items-center justify-center py-20 text-center">
              <p className="text-[15px] font-normal text-[#29252B]">
                There are no integrations yet.
              </p>
              <button
                type="button"
                onClick={() => setDirectoryOpen(true)}
                className="mt-4 inline-flex items-center gap-2 rounded-[7px] bg-[#3C323F] px-4 py-2 text-[12.5px] font-medium text-white hover:bg-[#29252B]"
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span>Find an integration</span>
              </button>
            </div>
          ) : activeNav === "connected" ? (
            <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {connectedItems.map((item) => (
                <div
                  key={item.id}
                  className="rounded-[10px] border border-[#E5E5E5] bg-white p-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[14px] font-medium text-[#29252B]">
                      {item.name}
                    </span>
                    <span className="rounded-full bg-[#E6F4F4] px-2 py-0.5 text-[11px] font-medium text-[#137A7F]">
                      Connected (Demo)
                    </span>
                  </div>
                  <p className="mt-1.5 text-[12.5px] text-[#666666]">
                    {item.description}
                  </p>
                  <button
                    type="button"
                    onClick={() => toggleConnect(item)}
                    className="mt-3 text-[12px] text-rose-600 hover:underline"
                  >
                    Disconnect
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center py-20 text-center">
              <p className="text-[14px] text-[#666666]">
                {activeNav === "webhooks"
                  ? "Webhook endpoints are simulated in this educational demo."
                  : "External data import connectors are simulated in this demo."}
              </p>
            </div>
          )}
        </main>
      </div>

      {/* Integration Directory Modal */}
      {directoryOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-[12px] border border-[#E5E5E5] bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-[#29252B]">
                Integration Directory (Demo)
              </h2>
              <button
                type="button"
                onClick={() => setDirectoryOpen(false)}
                className="rounded-[6px] p-1 text-[#666666] hover:bg-[#F3F3F3]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="relative mt-3">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#777777]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search integrations..."
                className="h-[34px] w-full rounded-[7px] border border-[#E5E5E5] pl-8 pr-3 text-[13px] focus:border-[#3C323F] focus:outline-none"
                autoFocus
              />
            </div>

            <div className="mt-4 space-y-2.5 max-h-80 overflow-y-auto">
              {filteredCatalog.map((item) => {
                const isConnected = connectedIds.includes(item.id);
                return (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-[8px] border border-[#EFEFEF] p-3"
                  >
                    <div>
                      <p className="text-[13.5px] font-medium text-[#29252B]">
                        {item.name}{" "}
                        <span className="ml-1 text-[11px] font-normal text-[#777777]">
                          · {item.category}
                        </span>
                      </p>
                      <p className="mt-0.5 text-[12px] text-[#666666]">
                        {item.description}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleConnect(item)}
                      className={`shrink-0 rounded-[7px] px-3 py-1.5 text-[12px] font-medium ${
                        isConnected
                          ? "border border-[#E5E5E5] text-[#29252B]"
                          : "bg-[#3C323F] text-white"
                      }`}
                    >
                      {isConnected ? "Connected" : "Connect"}
                    </button>
                  </div>
                );
              })}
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
