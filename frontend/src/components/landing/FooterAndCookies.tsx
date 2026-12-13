"use client";
import { LandingDialog } from "./LandingDialog";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { X, ChevronDown } from "lucide-react";
import { FormfieldLogo } from "./FormfieldLogo";

type CookieTab =
  | "privacy"
  | "necessary"
  | "analytics"
  | "advertising"
  | "functional";

const COOKIE_TABS: { id: CookieTab; label: string; title: string; desc: string; locked?: boolean }[] = [
  {
    id: "privacy",
    label: "Your Privacy",
    title: "Your Privacy",
    desc: "When you visit any web site, it may store or retrieve information on your browser, mostly in the form of cookies. This information might be about you, your preferences or your device and is mostly used to make the site work as you expect it to.",
  },
  {
    id: "necessary",
    label: "Strictly Necessary Cookies",
    title: "Strictly Necessary Cookies",
    desc: "These cookies are necessary for the website to function and cannot be switched off in our systems. They are usually only set in response to actions made by you such as setting your privacy preferences or filling in forms.",
    locked: true,
  },
  {
    id: "analytics",
    label: "Analytics Cookies",
    title: "Analytics Cookies",
    desc: "These cookies allow us to count visits and traffic sources so we can measure and improve the performance of our site.",
  },
  {
    id: "advertising",
    label: "Advertising and profiling cookies",
    title: "Advertising and profiling cookies",
    desc: "These cookies may be set through our site by our advertising partners to build a profile of your interests.",
  },
  {
    id: "functional",
    label: "Functional Cookies",
    title: "Functional Cookies",
    desc: "These cookies enable the website to provide enhanced functionality and personalisation.",
  },
];

export function FooterAndCookies() {
  const [showBanner, setShowBanner] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<CookieTab>("privacy");
  const [prefs, setPrefs] = useState({
    analytics: true,
    advertising: false,
    functional: true,
  });

  useEffect(() => {
    const id = window.setTimeout(() => {
      try {
        const saved = localStorage.getItem("tf_clone_cookie_consent");
        if (!saved) {
          setShowBanner(true);
        } else {
          const parsed = JSON.parse(saved);
          if (parsed.prefs) setPrefs(parsed.prefs);
        }
      } catch {
        setShowBanner(true);
      }
    }, 0);
    return () => window.clearTimeout(id);
  }, []);

  const saveConsent = (newPrefs: typeof prefs) => {
    setPrefs(newPrefs);
    try {
      localStorage.setItem(
        "tf_clone_cookie_consent",
        JSON.stringify({ accepted: true, prefs: newPrefs })
      );
    } catch {
      // ignore storage errors
    }
    setShowBanner(false);
    setModalOpen(false);
  };

  const currentCookieTab =
    COOKIE_TABS.find((t) => t.id === activeTab) || COOKIE_TABS[0];

  return (
    <>
      <footer className="ff-footer">
        <nav className="ff-footer-main ff-container" aria-label="Footer">
          <div><h2>Product</h2><Link href="#pricing">Pricing</Link><Link href="/mcp">Formfield MCP</Link><Link href="/f/contact-sales">Contact sales</Link><details><summary>Enterprise <ChevronDown/></summary><Link href="/f/contact-sales">Talk to Sales</Link><Link href="/workspace">Explore workspace</Link></details></div>
          <div><h2>Templates</h2>{["Popular templates","Recent templates","Popular categories","Recent categories"].map(label=><details key={label}><summary>{label}<ChevronDown/></summary><Link href="/f/fitco-lead-gen">Fitness signup</Link><Link href="/f/product-feedback">Product feedback</Link><Link href="/workspace">Browse templates</Link></details>)}</div>
          <div><h2>Integrations</h2>{["Popular integration apps","More integration apps","Popular app categories","More app categories"].map(label=><details key={label}><summary>{label}<ChevronDown/></summary><Link href="#integrations">Explore the directory</Link><Link href="/workspace">Workspace</Link></details>)}</div>
          <div><h2>Resources</h2>{[
            ["Live demo form","/f/fitco-lead-gen"],["Form builder","/builder/form-fitco-lead-gen"],["Results","/results/form-fitco-lead-gen"],["Workspace","/workspace"],["Demo sign up","/signup"],["Contacts","/workspace/contacts"],["Why Formfield?","#intelligent-forms"],["Growth Flow","#growth-flow"],["Research Flow","#research-flow"],["Sample stories","#stories"],["Integration directory","#integrations"],["Plans","#pricing"],
          ].map(([text,url])=><Link key={text} href={url}>{text}</Link>)}</div>
          <div>
            <h2>Get to know us</h2>
            <Link href="#intelligent-forms">About Formfield</Link>
            <Link href="/workspace/contacts">Contacts</Link>
            <Link href="/workspace">Workspace</Link>
            <Link href="#pricing">Compare plans</Link>
            <Link href="/signup">Sign up</Link>
            <div className="mt-4 flex items-center gap-3 text-white/85" aria-label="Social links">
              {[
                { label: "Community", path: "M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" },
                { label: "Updates", path: "M4 4l11.7 16h4.3L8.3 4H4zm13.4 0L4 20h2.5L19.9 4h-2.5z" },
                { label: "Showcase", path: "M16 4H8a4 4 0 0 0-4 4v8a4 4 0 0 0 4 4h8a4 4 0 0 0 4-4V8a4 4 0 0 0-4-4zm-4 11a3 3 0 1 1 0-6 3 3 0 0 1 0 6z" },
                { label: "Videos", path: "M22 12s0-4.2-.5-6a2.8 2.8 0 0 0-2-2C17.8 3.5 12 3.5 12 3.5s-5.8 0-7.5.5a2.8 2.8 0 0 0-2 2C2 7.8 2 12 2 12s0 4.2.5 6a2.8 2.8 0 0 0 2 2c1.7.5 7.5.5 7.5.5s5.8 0 7.5-.5a2.8 2.8 0 0 0 2-2c.5-1.8.5-6 .5-6zM10 15.5v-7l6 3.5-6 3.5z" },
                { label: "Network", path: "M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6zM2 9h4v12H2zM4 4a2 2 0 1 1 0 4 2 2 0 0 1 0-4z" },
              ].map((icon) => (
                <Link
                  key={icon.label}
                  href="/workspace"
                  aria-label={icon.label}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-white/10 bg-white/[0.06] hover:bg-white/15 hover:scale-105 transition-all"
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d={icon.path} />
                  </svg>
                </Link>
              ))}
            </div>
          </div>
        </nav>
        <div className="ff-legal"><div className="ff-container"><button onClick={()=>setModalOpen(true)}>Cookie settings</button><button onClick={()=>setModalOpen(true)}>Review your cookie preferences</button><span>© Formfield · Educational demo</span></div></div>
      </footer>

      {/* Cookie Consent Banner */}
      {showBanner && (
        <div
          className="ff-consent fixed bottom-0 left-0 right-0 z-50 bg-white text-[#2A222B] border-t border-black/10 shadow-[0_-8px_30px_rgba(0,0,0,0.12)]"
          role="region"
          aria-label="Cookie consent"
        >
          <div className="ff-consent-inner">
            <div><h2>Cookie consent</h2>
              <p>Formfield saves your preferences in this browser so you can return to your workspace with the same settings. Accept all cookies or choose which preferences you’d like to save.</p>
            </div>
            <div className="ff-consent-actions">
              <button
                type="button"
                onClick={() =>
                  saveConsent({
                    analytics: true,
                    advertising: true,
                    functional: true,
                  })
                }
                className="rounded-[10px] bg-[#2A222B] px-6 py-2.5 text-[14px] font-medium text-white hover:bg-[#3A2F3B] transition-colors"
              >
                Accept all cookies
              </button>
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="text-[13px] text-[#2A222B] underline underline-offset-2 hover:text-[#8F43EE]"
              >
                Cookie settings
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Cookie Preference Centre Modal */}
      {modalOpen && (
        <LandingDialog label="cookie-centre-title" dismiss={()=>setModalOpen(false)}>
          <div className="w-full max-w-[760px] overflow-hidden rounded-xl bg-white text-[#3C323E] shadow-2xl">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-black/10 px-6 py-4">
              <div className="flex items-center gap-4">
                <FormfieldLogo darkText />
                <span
                  id="cookie-centre-title"
                  className="text-[12px] font-semibold uppercase tracking-wider text-[#5E5460]"
                >
                  Cookie Preference Centre
                </span>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close cookie preference centre"
                className="rounded-lg border border-[#8F43EE]/40 p-1.5 text-[#3C323E] hover:bg-black/5"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="grid grid-cols-1 sm:grid-cols-12 min-h-[300px]">
              <div className="sm:col-span-4 border-r border-black/10 divide-y divide-black/10">
                {COOKIE_TABS.map((tab) => {
                  const active = tab.id === activeTab;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`w-full px-5 py-3.5 text-left text-[13px] transition-colors ${
                        active
                          ? "bg-[#FAF9FB] font-semibold text-[#2A222B] border-l-4 border-l-[#2A222B]"
                          : "text-[#5E5460] hover:bg-[#FAF9FB]"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <div className="sm:col-span-8 p-6 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-4">
                    <h3 className="text-[16px] font-semibold text-[#2A222B]">
                      {currentCookieTab.title}
                    </h3>
                    {currentCookieTab.id !== "privacy" && (
                      <span className="text-[12px] font-medium text-[#8F43EE]">
                        {currentCookieTab.locked ? (
                          "Always Active"
                        ) : (
                          <label className="inline-flex items-center gap-2 cursor-pointer text-[#2A222B]">
                            <input
                              type="checkbox"
                              checked={
                                prefs[
                                  currentCookieTab.id as keyof typeof prefs
                                ]
                              }
                              onChange={(e) =>
                                setPrefs((p) => ({
                                  ...p,
                                  [currentCookieTab.id]: e.target.checked,
                                }))
                              }
                              className="h-4 w-4 accent-[#2A222B]"
                            />
                            <span>
                              {prefs[currentCookieTab.id as keyof typeof prefs]
                                ? "Enabled"
                                : "Disabled"}
                            </span>
                          </label>
                        )}
                      </span>
                    )}
                  </div>
                  <p className="mt-3 text-[13px] leading-[1.6] text-[#5E5460]">
                    {currentCookieTab.desc}
                  </p>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-black/10 px-6 py-4 bg-[#FAF9FB]">
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    saveConsent({
                      analytics: false,
                      advertising: false,
                      functional: false,
                    })
                  }
                  className="rounded-[8px] bg-[#2A222B] px-4 py-2 text-[13px] font-medium text-white hover:bg-[#3A2F3B]"
                >
                  Reject All
                </button>
                <button
                  type="button"
                  onClick={() =>
                    saveConsent({
                      analytics: true,
                      advertising: true,
                      functional: true,
                    })
                  }
                  className="rounded-[8px] border border-[#2A222B] bg-white px-4 py-2 text-[13px] font-medium text-[#2A222B] hover:bg-black/5"
                >
                  Allow All
                </button>
              </div>
              <button
                type="button"
                onClick={() => saveConsent(prefs)}
                className="rounded-[8px] bg-[#2A222B] px-5 py-2 text-[13px] font-medium text-white hover:bg-[#3A2F3B]"
              >
                Save Settings
              </button>
            </div>
          </div>
        </LandingDialog>
      )}
    </>
  );
}
