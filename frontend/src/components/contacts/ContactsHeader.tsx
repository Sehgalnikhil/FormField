"use client";

import React from "react";
import { Users, UserPlus } from "lucide-react";

interface ContactsHeaderProps {
  title: string;
  onMobileAddContact: () => void;
}

export function ContactsHeader({
  title,
  onMobileAddContact,
}: ContactsHeaderProps) {
  return (
    <div className="flex items-center justify-between border-b border-[#E5E5E5] pb-3">
      <h1 className="text-[21px] sm:text-[22px] font-normal tracking-[-0.015em] text-[#29252B]">
        {title}
      </h1>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onMobileAddContact}
          className="sm:hidden inline-flex items-center gap-1 rounded-[6px] border border-[#E5E5E5] bg-white px-2.5 py-1 text-[12px] font-medium text-[#29252B]"
        >
          <UserPlus className="h-3.5 w-3.5" />
          <span>Add</span>
        </button>

        <span
          className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#E5E5E5] bg-white px-2.5 py-1 text-[12px] font-medium text-[#666666]"
          title="Visibility"
        >
          <Users className="h-3.5 w-3.5" />
          <span>Public</span>
        </span>
      </div>
    </div>
  );
}
