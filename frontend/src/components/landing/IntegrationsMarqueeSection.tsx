"use client";
import { LandingDialog } from "./LandingDialog";

import React, { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { X, Search } from "lucide-react";

const ROW_1 = [
  "Calendly",
  "CallRail",
  "INTERCOM",
  "klaviyo",
  "slack",
  "stripe",
];

const ROW_2 = [
  "INTERCOM",
  "CallRail",
  "Calendly",
  "ActiveCampaign",
  "_zapier",
  "Webflow",
  "stripe",
];

const ALL_INTEGRATIONS = [
  { name: "Calendly", category: "Scheduling" },
  { name: "CallRail", category: "Analytics" },
  { name: "Intercom", category: "Support" },
  { name: "Klaviyo", category: "Marketing" },
  { name: "Slack", category: "Collaboration" },
  { name: "Stripe", category: "Payments" },
  { name: "ActiveCampaign", category: "CRM" },
  { name: "Zapier", category: "Automation" },
  { name: "Webflow", category: "Web" },
  { name: "HubSpot", category: "CRM" },
  { name: "Salesforce", category: "CRM" },
  { name: "Google Sheets", category: "Productivity" },
  { name: "Notion", category: "Productivity" },
  { name: "Mailchimp", category: "Marketing" },
  { name: "Airtable", category: "Database" },
];

function IntegrationPill({ name }: { name: string }) {
  return (
    <div className="ff-integration-pill">
      <span className="text-[18px] font-bold tracking-tight text-[#1E1920]">
        {name}
      </span>
    </div>
  );
}

export function IntegrationsMarqueeSection() {
  const [modalOpen, setModalOpen] = useState(false);
  const [query, setQuery] = useState("");
  const reduced = useReducedMotion();

  const filtered = ALL_INTEGRATIONS.filter(
    (item) =>
      item.name.toLowerCase().includes(query.toLowerCase()) ||
      item.category.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <section id="integrations" className="ff-integrations">
      <motion.div
        className="ff-integrations-panel ff-container"
        initial={reduced ? false : { opacity: 0, y: 24, scale: 0.985 }}
        whileInView={{ opacity: 1, y: 0, scale: 1 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className="px-6 text-center">
          <h2 className="ff-integrations-heading">
            Integrate with your tech stack
          </h2>
        </div>

        {/* 2-Row Infinite Marquee */}
        <div className="ff-integration-rails marquee-wrapper">
          <div className="flex w-max animate-marquee-left gap-4">
            {[...ROW_1, ...ROW_1, ...ROW_1, ...ROW_1].map((name, i) => (
              <IntegrationPill key={`r1-${i}`} name={name} />
            ))}
          </div>
          <div className="flex w-max animate-marquee-right gap-4">
            {[...ROW_2, ...ROW_2, ...ROW_2, ...ROW_2].map((name, i) => (
              <IntegrationPill key={`r2-${i}`} name={name} />
            ))}
          </div>
        </div>

        {/* Browse CTA */}
        <div className="mt-12 flex justify-center px-6">
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="ff-button outline"
          >
            View integrations
          </button>
        </div>
      </motion.div>

      {/* Integrations Directory Modal */}
      {modalOpen && (
        <LandingDialog label="integrations-modal-title" dismiss={()=>setModalOpen(false)}>
          <div className="relative max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 sm:p-8 text-[#2A222B] shadow-2xl">
            <div className="flex items-center justify-between border-b border-black/10 pb-4">
              <div>
                <h3
                  id="integrations-modal-title"
                  className="font-display-serif text-[28px]"
                >
                  Integrations Directory
                </h3>
                <p className="text-[13px] text-[#5E5460]">
                  Sample directory of tools used in form workflows.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close integrations directory"
                className="rounded-lg p-1.5 text-[#5E5460] hover:bg-black/5"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 relative">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#5E5460]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search integrations (e.g., HubSpot, Slack, CRM)..."
                className="w-full rounded-xl border border-black/15 bg-[#FAF9FB] py-2.5 pl-10 pr-4 text-[14px] focus:border-[#8F43EE] focus:outline-none"
              />
            </div>

            <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-3">
              {filtered.map((item) => (
                <div
                  key={item.name}
                  className="rounded-xl border border-black/10 bg-[#FAF9FB] p-4 flex flex-col justify-between"
                >
                  <span className="text-[16px] font-semibold text-[#2A222B]">
                    {item.name}
                  </span>
                  <span className="mt-2 inline-block text-[11px] font-medium uppercase tracking-wider text-[#8F43EE]">
                    {item.category}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </LandingDialog>
      )}
    </section>
  );
}
