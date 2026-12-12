"use client";

import React, { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { X, GripVertical, Loader2, Upload } from "lucide-react";
import { api } from "@/lib/api";

type MediaTab = "upload" | "image" | "video" | "icon" | "gallery";

interface MediaGalleryModalProps {
  open: boolean;
  onClose: () => void;
  onSelect: (url: string) => void;
}

const CURATED_IMAGES = [
  { label: "Studio Workspace", url: "/showcase/feature-forms.jpg" },
  { label: "Growth Flow", url: "/showcase/feature-growth.jpg" },
  { label: "Research Interview", url: "/showcase/feature-research.jpg" },
  { label: "Closing Dusk", url: "/showcase/closing.jpg" },
];

const CURATED_VIDEOS = [
  { label: "Forms Showcase", url: "/showcase/forms.mp4" },
  { label: "Growth Showcase", url: "/showcase/growth.mp4" },
  { label: "Research Showcase", url: "/showcase/research.mp4" },
];

const CURATED_ICONS = [
  {
    label: "Sparkle",
    url: "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 24 24" fill="none" stroke="#8F43EE" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.937 15.5A2 2 0 0 0 8.5 14.063l-6.135-1.582a.5.5 0 0 1 0-.962L8.5 9.936A2 2 0 0 0 9.937 8.5l1.582-6.135a.5.5 0 0 1 .963 0L14.063 8.5A2 2 0 0 0 15.5 9.937l6.135 1.581a.5.5 0 0 1 0 .964L15.5 14.063a2 2 0 0 0-1.437 1.437l-1.582 6.135a.5.5 0 0 1-.963 0z"/></svg>'),
  },
  {
    label: "Star",
    url: "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 24 24" fill="#F59E0B" stroke="#D97706" stroke-width="1.5"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>'),
  },
  {
    label: "Heart",
    url: "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 24 24" fill="#EC4899" stroke="#DB2777" stroke-width="1.5"><path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/></svg>'),
  },
  {
    label: "Check",
    url: "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 24 24" fill="none" stroke="#1F7A70" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/></svg>'),
  },
];

export function MediaGalleryModal({
  open,
  onClose,
  onSelect,
}: MediaGalleryModalProps) {
  const reducedMotion = useReducedMotion();
  const [tab, setTab] = useState<MediaTab>("upload");
  const [uploading, setUploading] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [urlInput, setUrlInput] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [gallery, setGallery] = useState<
    { fileName: string; url: string; fullUrl: string; sizeKb: number }[]
  >([]);

  useEffect(() => {
    if (!open) return;
    api
      .listMedia()
      .then(setGallery)
      .catch(() => {});
  }, [open]);

  if (!open) return null;

  const handleFile = async (file: File) => {
    setUploading(true);
    setError(null);
    try {
      const res = await api.uploadMedia(file);
      onSelect(res.fullUrl);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  return (
    <motion.div
      initial={reducedMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.16 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#29252B]/60 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Media gallery"
      onClick={(e) => {
        if (e.target === e.currentTarget && !uploading) onClose();
      }}
    >
      <motion.div
        initial={reducedMotion ? false : { opacity: 0, scale: 0.96, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        className="flex w-full max-w-[540px] flex-col overflow-hidden rounded-[14px] bg-white text-[#29252B] shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-4 pb-3">
          <div className="flex items-center gap-2">
            <GripVertical className="h-4 w-4 text-[#8E8A94]" />
            <h2 className="text-[16px] font-medium text-[#29252B]">
              Media gallery
            </h2>
          </div>
          <button
            type="button"
            onClick={() => !uploading && onClose()}
            aria-label="Close media gallery"
            className="rounded-[6px] p-1 text-[#66636A] hover:bg-[#F3F3F5] hover:text-[#29252B]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-1 border-b border-[#EFEFEF] px-5">
          {(
            [
              { id: "upload", label: "Upload" },
              { id: "image", label: "Image" },
              { id: "video", label: "Video" },
              { id: "icon", label: "Icon" },
              { id: "gallery", label: "My gallery" },
            ] as const
          ).map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setTab(t.id);
                  setError(null);
                }}
                className={`relative px-3 py-2 text-[13px] transition-colors ${
                  active
                    ? "rounded-t-[8px] bg-[#F5F5F7] font-medium text-[#29252B]"
                    : "text-[#66636A] hover:text-[#29252B]"
                }`}
              >
                {t.label}
                {active && (
                  <span className="absolute bottom-0 left-2 right-2 h-[2px] bg-[#29252B]" />
                )}
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div className="p-5 min-h-[340px]">
          {error && (
            <p className="mb-3 rounded-[7px] bg-rose-50 px-3 py-2 text-[12px] text-rose-600">
              {error}
            </p>
          )}

          {tab === "upload" && (
            <label
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                const file = e.dataTransfer.files?.[0];
                if (file) void handleFile(file);
              }}
              className={`flex h-[300px] w-full cursor-pointer flex-col items-center justify-center rounded-[12px] border border-dashed text-center transition-colors ${
                dragging
                  ? "border-[#3C323F] bg-[#EFEFF3]"
                  : "border-[#C7C5CC] bg-[#EFEFEF] hover:bg-[#E8E8EC]"
              }`}
            >
              {uploading ? (
                <div className="flex flex-col items-center gap-2 text-[#55525B]">
                  <Loader2 className="h-6 w-6 animate-spin" />
                  <span className="text-[13px]">Uploading image...</span>
                </div>
              ) : (
                <>
                  <Upload className="mb-2 h-5 w-5 text-[#66636A]" />
                  <p className="text-[15px] text-[#29252B]">
                    <span className="underline font-medium">Upload</span> file or drag here
                  </p>
                  <p className="mt-1 text-[12.5px] text-[#66636A]">
                    JPG, PNG, or GIF. Up to 4MB.
                  </p>
                </>
              )}
              <input
                type="file"
                accept="image/png,image/jpeg,image/gif,image/webp,image/svg+xml"
                disabled={uploading}
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleFile(file);
                }}
              />
            </label>
          )}

          {tab === "image" && (
            <div className="space-y-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!urlInput.trim()) return;
                  onSelect(urlInput.trim());
                  onClose();
                }}
                className="flex gap-2"
              >
                <input
                  type="url"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="Paste an image URL (https://...)"
                  className="flex-1 rounded-[8px] border border-[#DCDCE0] px-3 py-2 text-[13px] focus:border-[#3C323F] focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-[8px] bg-[#3C323F] px-3.5 py-2 text-[12.5px] font-medium text-white hover:bg-[#29252B]"
                >
                  Use URL
                </button>
              </form>
              <div className="grid grid-cols-2 gap-3">
                {CURATED_IMAGES.map((img) => (
                  <button
                    key={img.url}
                    type="button"
                    onClick={() => {
                      onSelect(img.url);
                      onClose();
                    }}
                    className="group overflow-hidden rounded-[10px] border border-[#E5E5E7] text-left hover:border-[#3C323F]"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={img.url}
                      alt={img.label}
                      className="h-24 w-full object-cover transition-transform group-hover:scale-105"
                    />
                    <p className="px-2.5 py-1.5 text-[12px] font-medium text-[#29252B]">
                      {img.label}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {tab === "video" && (
            <div className="space-y-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!urlInput.trim()) return;
                  onSelect(urlInput.trim());
                  onClose();
                }}
                className="flex gap-2"
              >
                <input
                  type="url"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="Paste a video URL (.mp4)"
                  className="flex-1 rounded-[8px] border border-[#DCDCE0] px-3 py-2 text-[13px] focus:border-[#3C323F] focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-[8px] bg-[#3C323F] px-3.5 py-2 text-[12.5px] font-medium text-white hover:bg-[#29252B]"
                >
                  Use Video
                </button>
              </form>
              <div className="space-y-2">
                {CURATED_VIDEOS.map((vid) => (
                  <button
                    key={vid.url}
                    type="button"
                    onClick={() => {
                      onSelect(vid.url);
                      onClose();
                    }}
                    className="flex w-full items-center justify-between rounded-[9px] border border-[#E5E5E7] px-3 py-2.5 text-[13px] hover:bg-[#F7F7F8]"
                  >
                    <span className="font-medium">{vid.label}</span>
                    <span className="text-[11.5px] text-[#66636A]">Select</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {tab === "icon" && (
            <div className="grid grid-cols-4 gap-3">
              {CURATED_ICONS.map((icon) => (
                <button
                  key={icon.label}
                  type="button"
                  onClick={() => {
                    onSelect(icon.url);
                    onClose();
                  }}
                  className="flex flex-col items-center gap-2 rounded-[10px] border border-[#E5E5E7] p-4 hover:border-[#3C323F] hover:bg-[#FAFAFB]"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={icon.url} alt={icon.label} className="h-10 w-10" />
                  <span className="text-[12px] text-[#29252B]">{icon.label}</span>
                </button>
              ))}
            </div>
          )}

          {tab === "gallery" && (
            <div>
              {gallery.length === 0 ? (
                <div className="flex h-[260px] flex-col items-center justify-center text-center text-[13px] text-[#66636A]">
                  <p>No uploaded images yet.</p>
                  <button
                    type="button"
                    onClick={() => setTab("upload")}
                    className="mt-2 font-medium text-[#29252B] underline"
                  >
                    Upload your first image
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-3 gap-3 max-h-[290px] overflow-y-auto">
                  {gallery.map((item) => (
                    <button
                      key={item.url}
                      type="button"
                      onClick={() => {
                        onSelect(item.fullUrl);
                        onClose();
                      }}
                      className="overflow-hidden rounded-[9px] border border-[#E5E5E7] text-left hover:border-[#3C323F]"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.fullUrl}
                        alt={item.fileName}
                        className="h-20 w-full object-cover"
                      />
                      <p className="truncate px-2 py-1 text-[11px] text-[#29252B]">
                        {item.fileName}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
