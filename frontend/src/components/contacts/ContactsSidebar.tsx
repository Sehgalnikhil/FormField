"use client";

import React from "react";
import { UserPlus, Users, Plus, Lock, Settings } from "lucide-react";

interface ContactsSidebarProps {
  contactCount: number;
  listNames: string[];
  listCounts?: Record<string, number>;
  activeList: string;
  onSelectList: (name: string) => void;
  onAddContact: () => void;
  onCreateList: () => void;
  onOpenPermissions: () => void;
  onOpenSettings: () => void;
}

export function ContactsSidebar({
  contactCount,
  listNames,
  listCounts = {},
  activeList,
  onSelectList,
  onAddContact,
  onCreateList,
  onOpenPermissions,
  onOpenSettings,
}: ContactsSidebarProps) {
  return (
    <aside
      aria-label="Contacts navigation"
      className="hidden sm:flex flex-col justify-between w-[205px] lg:w-[220px] xl:w-[15%] min-w-[195px] max-w-[245px] shrink-0 border-r border-[#E5E5E5] bg-white p-3"
    >
      <div className="space-y-3">
        {/* Add contact button */}
        <button
          type="button"
          onClick={onAddContact}
          className="flex h-[36px] w-full items-center justify-center gap-1.5 rounded-[9px] border border-[#DDD6FE] bg-[#F3EEFF] px-3 text-[13px] font-semibold text-[#6D28D9] transition-all hover:bg-[#EAE1FF] active:scale-[0.99]"
        >
          <UserPlus className="h-3.5 w-3.5" />
          <span>Add contact</span>
        </button>

        <hr className="border-[#E5E5E5]" />

        {/* Contact lists heading + square plus button */}
        <div>
          <div className="flex items-center justify-between px-1 py-1 text-[11.5px] font-semibold uppercase tracking-wider text-[#666666]">
            <span className="flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5" />
              <span>Contact lists</span>
            </span>
            <button
              type="button"
              onClick={onCreateList}
              aria-label="Create contact list"
              className="inline-flex h-5 w-5 items-center justify-center rounded-[5px] border border-[#E5E5E5] bg-white text-[#666666] hover:bg-[#F6F6F6] hover:text-[#29252B]"
            >
              <Plus className="h-3 w-3" />
            </button>
          </div>

          <div className="mt-1.5 space-y-0.5">
            {listNames.map((name) => {
              const selected = name === activeList;
              return (
                <button
                  key={name}
                  type="button"
                  onClick={() => onSelectList(name)}
                  className={`flex w-full items-center justify-between rounded-[8px] px-2.5 py-1.5 text-[13px] transition-colors ${
                    selected
                      ? "bg-[#F3EEFF] font-semibold text-[#29252B]"
                      : "font-medium text-[#666666] hover:bg-[#F6F6F6] hover:text-[#29252B]"
                  }`}
                >
                  <span className="truncate">{name}</span>
                  <span className="text-[11.5px] font-semibold text-[#666666] ml-2">
                    {name === "All contacts" ? contactCount : listCounts[name] ?? 0}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom Permissions & Settings */}
      <div className="border-t border-[#E5E5E5] pt-3 space-y-1">
        <button
          type="button"
          onClick={onOpenPermissions}
          className="flex w-full items-center gap-2 rounded-[6px] px-2 py-1.5 text-[12px] text-[#666666] hover:bg-[#F6F6F6] hover:text-[#29252B] transition-colors"
        >
          <Lock className="h-3.5 w-3.5" />
          <span>Contact permissions</span>
        </button>
        <button
          type="button"
          onClick={onOpenSettings}
          className="flex w-full items-center gap-2 rounded-[6px] px-2 py-1.5 text-[12px] text-[#666666] hover:bg-[#F6F6F6] hover:text-[#29252B] transition-colors"
        >
          <Settings className="h-3.5 w-3.5" />
          <span>Contact settings</span>
        </button>
      </div>
    </aside>
  );
}
