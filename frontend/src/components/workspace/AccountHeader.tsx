"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  ChevronDown,
  HelpCircle,
  LogOut,
  Puzzle,
  Palette,
  ExternalLink,
  Check,
  UserCheck,
} from "lucide-react";
import { DemoSession } from "@/lib/auth";
import { BrandKitModal } from "./BrandKitModal";
import { ThemeModeToggle } from "../ThemeModeToggle";

interface AccountHeaderProps {
  session: DemoSession | null;
  orgName?: string;
  onLogout: () => void;
  onOpenAdminSettings?: () => void;
  onOpenComingSoon: (feature: string) => void;
}

export function AccountHeader({
  session,
  orgName = "Demo Organization",
  onLogout,
  onOpenComingSoon,
}: AccountHeaderProps) {
  const prefersReducedMotion = useReducedMotion();
  const [orgMenuOpen, setOrgMenuOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [brandKitOpen, setBrandKitOpen] = useState(false);
  const orgRef = useRef<HTMLDivElement>(null);
  const profRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onMouseDown = (e: MouseEvent) => {
      if (orgRef.current && !orgRef.current.contains(e.target as Node)) {
        setOrgMenuOpen(false);
      }
      if (profRef.current && !profRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOrgMenuOpen(false);
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const creatorName = session?.name || "Demo Creator";
  const displayOrg = orgName || `${creatorName}'s Org`;
  const orgInitial = displayOrg.charAt(0).toUpperCase();
  const userInitial = creatorName.charAt(0).toUpperCase();

  return (
    <header className="flex h-[60px] shrink-0 items-center justify-between px-4 bg-white">
      {/* Left: Formfield symbol + Divider + Organization Selector */}
      <div className="flex items-center gap-3 min-w-0">
        <Link
          href="/"
          aria-label="Formfield Home"
          className="flex items-center text-[#29252B] hover:opacity-80 shrink-0"
        >
          <svg
            width="24"
            height="16"
            viewBox="0 0 30 20"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <rect x="0" y="2" width="6.5" height="16" rx="3.25" fill="currentColor" />
            <rect x="9" y="0" width="21" height="20" rx="6" fill="currentColor" />
          </svg>
        </Link>

        <span className="h-4 w-px bg-[#E5E5E5] shrink-0" />

        <div ref={orgRef} className="relative">
          <button
            type="button"
            onClick={() => setOrgMenuOpen((o) => !o)}
            aria-expanded={orgMenuOpen}
            aria-haspopup="menu"
            className="flex items-center gap-2 rounded-[8px] px-1.5 py-1 text-[13.5px] font-medium text-[#29252B] hover:bg-[#F6F6F6] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#8F43EE]"
          >
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-[6px] bg-[#D45454] text-[11px] font-semibold text-white shrink-0">
              {orgInitial}
            </span>
            <span className="truncate max-w-[140px] sm:max-w-[200px]">
              {displayOrg}
            </span>
            <ChevronDown
              className={`h-3.5 w-3.5 text-[#666666] transition-transform duration-150 ${
                orgMenuOpen ? "rotate-180" : ""
              }`}
            />
          </button>

          {/* Organization Dropdown (218px x ~284px, 22px horizontal padding) */}
          <AnimatePresence>
            {orgMenuOpen && (
              <motion.div
                role="menu"
                aria-label="Organization menu"
                initial={prefersReducedMotion ? false : { opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
                transition={{ duration: 0.15 }}
                className="absolute left-0 top-[38px] z-40 w-[218px] min-h-[284px] rounded-[12px] border border-[#E5E5E5] bg-white px-[22px] py-4 shadow-[0_10px_28px_rgba(0,0,0,0.08)] flex flex-col justify-between"
              >
                <div>
                  <p className="text-[11.5px] font-medium text-[#666666] mb-2">
                    Organization
                  </p>
                  <div className="space-y-0.5 text-[13px] text-[#29252B]">
                    <Link
                      href="/workspace/settings?tab=admin"
                      role="menuitem"
                      onClick={() => setOrgMenuOpen(false)}
                      className="block w-full rounded-[6px] px-2 py-1.5 -mx-2 text-left hover:bg-[#F6F6F6] transition-colors focus:outline-none focus-visible:bg-[#F6F6F6]"
                    >
                      Admin settings
                    </Link>
                    <Link
                      href="/workspace/settings?tab=members"
                      role="menuitem"
                      onClick={() => setOrgMenuOpen(false)}
                      className="block w-full rounded-[6px] px-2 py-1.5 -mx-2 text-left hover:bg-[#F6F6F6] transition-colors focus:outline-none focus-visible:bg-[#F6F6F6]"
                    >
                      Org members
                    </Link>
                    <Link
                      href="/workspace/settings?tab=billing"
                      role="menuitem"
                      onClick={() => setOrgMenuOpen(false)}
                      className="block w-full rounded-[6px] px-2 py-1.5 -mx-2 text-left hover:bg-[#F6F6F6] transition-colors focus:outline-none focus-visible:bg-[#F6F6F6]"
                    >
                      Plan &amp; billing
                    </Link>
                    <Link
                      href="/workspace/settings?tab=apps"
                      role="menuitem"
                      onClick={() => setOrgMenuOpen(false)}
                      className="block w-full rounded-[6px] px-2 py-1.5 -mx-2 text-left hover:bg-[#F6F6F6] transition-colors focus:outline-none focus-visible:bg-[#F6F6F6]"
                    >
                      Developer apps
                    </Link>
                  </div>
                </div>

                <hr className="border-[#E5E5E5] my-2.5" />

                <div>
                  <p className="text-[11.5px] font-medium text-[#666666] mb-2">
                    All organizations
                  </p>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => setOrgMenuOpen(false)}
                    className="flex w-full items-start gap-2.5 rounded-[8px] p-1.5 -mx-1.5 text-left hover:bg-[#F6F6F6] transition-colors"
                  >
                    <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[6px] bg-[#D45454] text-[11px] font-semibold text-white">
                      {orgInitial}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="truncate text-[13px] font-medium text-[#29252B]">
                          {displayOrg}
                        </span>
                        <Check className="h-3.5 w-3.5 text-[#29252B] shrink-0" />
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#666666]">
                        <span className="rounded bg-[#F3F3F3] px-1.5 py-0.5 text-[10px] font-medium text-[#29252B]">
                          Owner
                        </span>
                        <span className="truncate">Free Plan · 1 member</span>
                      </div>
                    </div>
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Right: Integrations, Brand kit, Dark teal plan button, Help, Profile avatar */}
      <div className="flex items-center gap-1.5 sm:gap-2.5">
        <Link
          href="/workspace/integrations"
          className="hidden sm:inline-flex items-center gap-1.5 rounded-[7px] px-2.5 py-1.5 text-[13px] font-normal text-[#29252B] hover:bg-[#F6F6F6] transition-colors"
        >
          <Puzzle className="h-3.5 w-3.5 text-[#666666]" />
          <span>Integrations</span>
        </Link>

        <button
          type="button"
          onClick={() => setBrandKitOpen(true)}
          className="hidden sm:inline-flex items-center gap-1.5 rounded-[7px] px-2.5 py-1.5 text-[13px] font-normal text-[#29252B] hover:bg-[#F6F6F6] transition-colors"
        >
          <Palette className="h-3.5 w-3.5 text-[#666666]" />
          <span>Brand kit</span>
        </button>

        <Link
          href="/workspace/settings?tab=billing"
          className="hidden md:inline-flex items-center rounded-[7px] bg-[#0B6E5B] px-3 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#095C4C] transition-colors"
        >
          View plans
        </Link>

        <BrandKitModal
          open={brandKitOpen}
          onClose={() => setBrandKitOpen(false)}
        />

        <ThemeModeToggle />

        <button
          type="button"
          onClick={() => onOpenComingSoon("Help & Documentation")}
          aria-label="Help"
          className="rounded-md p-1.5 text-[#666666] hover:bg-[#F6F6F6] hover:text-[#29252B] transition-colors"
        >
          <HelpCircle className="h-4 w-4" />
        </button>

        {/* Profile Avatar Menu (contains Landing page, Switch demo account, Log out) */}
        <div ref={profRef} className="relative">
          <button
            type="button"
            onClick={() => setProfileMenuOpen((o) => !o)}
            aria-label="Profile menu"
            aria-expanded={profileMenuOpen}
            className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#FDE2E4] text-[11px] font-semibold text-[#7A2E3A] hover:ring-2 hover:ring-[#E5E5E5] transition-all"
          >
            {userInitial}
          </button>

          <AnimatePresence>
            {profileMenuOpen && (
              <motion.div
                role="menu"
                initial={prefersReducedMotion ? false : { opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
                transition={{ duration: 0.15 }}
                className="absolute right-0 top-9 z-40 w-52 rounded-[10px] border border-[#E5E5E5] bg-white py-1.5 shadow-lg text-[13px]"
              >
                <div className="px-3.5 py-2 border-b border-[#E5E5E5]">
                  <p className="font-medium text-[#29252B] truncate">
                    {creatorName}
                  </p>
                  <p className="text-[11px] text-[#666666] truncate">
                    {session?.email || "creator@demo.local"}
                  </p>
                </div>

                <Link
                  href="/"
                  role="menuitem"
                  className="flex items-center justify-between px-3.5 py-2 text-[#29252B] hover:bg-[#F6F6F6]"
                >
                  <span>Landing page</span>
                  <ExternalLink className="h-3.5 w-3.5 text-[#666666]" />
                </Link>

                <Link
                  href="/signup"
                  role="menuitem"
                  className="flex items-center gap-2 px-3.5 py-2 text-[#29252B] hover:bg-[#F6F6F6]"
                >
                  <UserCheck className="h-3.5 w-3.5 text-[#666666]" />
                  <span>Switch demo account</span>
                </Link>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setProfileMenuOpen(false);
                    onLogout();
                  }}
                  className="flex w-full items-center gap-2 px-3.5 py-2 text-left text-rose-600 hover:bg-rose-50"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>Log out</span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}
