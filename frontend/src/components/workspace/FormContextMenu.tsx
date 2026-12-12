"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  MoreHorizontal,
  FolderOpen,
  Pencil,
  Copy,
  Eye,
  Globe,
  EyeOff,
  Link2,
  BarChart3,
  Trash2,
  FolderInput,
} from "lucide-react";
import { FormRecord } from "@/lib/api";

interface FormContextMenuProps {
  form: FormRecord;
  onOpen: (form: FormRecord) => void;
  onRename: (form: FormRecord) => void;
  onDuplicate: (form: FormRecord) => void;
  onMoveWorkspace?: (form: FormRecord) => void;
  onPreview: (form: FormRecord) => void;
  onTogglePublish: (form: FormRecord) => void;
  onCopyLink: (form: FormRecord) => void;
  onViewResults: (form: FormRecord) => void;
  onDelete: (form: FormRecord) => void;
}

export function FormContextMenu({
  form,
  onOpen,
  onRename,
  onDuplicate,
  onMoveWorkspace,
  onPreview,
  onTogglePublish,
  onCopyLink,
  onViewResults,
  onDelete,
}: FormContextMenuProps) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const act = (fn: () => void) => {
    setOpen(false);
    fn();
  };

  return (
    <div
      ref={menuRef}
      className="relative inline-block"
      onClick={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={`Actions for ${form.title}`}
        aria-expanded={open}
        className="rounded-md p-1 text-[#666666] hover:bg-[#EBEBEB] hover:text-[#29252B] transition-colors"
      >
        <MoreHorizontal className="h-4 w-4" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 top-7 z-30 w-48 rounded-[8px] border border-[#E5E5E5] bg-white py-1 shadow-lg text-[12px] text-[#29252B]"
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => act(() => onOpen(form))}
            className="flex w-full items-center gap-2 px-3 py-1.5 hover:bg-[#F6F6F6]"
          >
            <FolderOpen className="h-3.5 w-3.5 text-[#666666]" />
            <span>Open</span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => act(() => onRename(form))}
            className="flex w-full items-center gap-2 px-3 py-1.5 hover:bg-[#F6F6F6]"
          >
            <Pencil className="h-3.5 w-3.5 text-[#666666]" />
            <span>Rename</span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => act(() => onDuplicate(form))}
            className="flex w-full items-center gap-2 px-3 py-1.5 hover:bg-[#F6F6F6]"
          >
            <Copy className="h-3.5 w-3.5 text-[#666666]" />
            <span>Duplicate</span>
          </button>
          {onMoveWorkspace && (
            <button
              type="button"
              role="menuitem"
              onClick={() => act(() => onMoveWorkspace(form))}
              className="flex w-full items-center gap-2 px-3 py-1.5 hover:bg-[#F6F6F6]"
            >
              <FolderInput className="h-3.5 w-3.5 text-[#666666]" />
              <span>Move to workspace</span>
            </button>
          )}

          <hr className="my-1 border-[#E5E5E5]" />

          <button
            type="button"
            role="menuitem"
            onClick={() => act(() => onPreview(form))}
            className="flex w-full items-center gap-2 px-3 py-1.5 hover:bg-[#F6F6F6]"
          >
            <Eye className="h-3.5 w-3.5 text-[#666666]" />
            <span>Preview</span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => act(() => onTogglePublish(form))}
            className="flex w-full items-center gap-2 px-3 py-1.5 hover:bg-[#F6F6F6]"
          >
            {form.status === "published" ? (
              <>
                <EyeOff className="h-3.5 w-3.5 text-[#666666]" />
                <span>Unpublish</span>
              </>
            ) : (
              <>
                <Globe className="h-3.5 w-3.5 text-[#666666]" />
                <span>Publish</span>
              </>
            )}
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => act(() => onCopyLink(form))}
            className="flex w-full items-center gap-2 px-3 py-1.5 hover:bg-[#F6F6F6]"
          >
            <Link2 className="h-3.5 w-3.5 text-[#666666]" />
            <span>Copy public link</span>
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => act(() => onViewResults(form))}
            className="flex w-full items-center gap-2 px-3 py-1.5 hover:bg-[#F6F6F6]"
          >
            <BarChart3 className="h-3.5 w-3.5 text-[#666666]" />
            <span>View results</span>
          </button>

          <hr className="my-1 border-[#E5E5E5]" />

          <button
            type="button"
            role="menuitem"
            onClick={() => act(() => onDelete(form))}
            className="flex w-full items-center gap-2 px-3 py-1.5 text-rose-600 hover:bg-rose-50"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Delete</span>
          </button>
        </div>
      )}
    </div>
  );
}
