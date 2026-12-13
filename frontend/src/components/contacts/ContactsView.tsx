"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { X, Trash2, Pencil, Loader2 } from "lucide-react";
import { api, ContactRecord } from "@/lib/api";
import { ContactsSidebar } from "./ContactsSidebar";
import { ContactsHeader } from "./ContactsHeader";
import { ContactsToolbar, ContactFilter } from "./ContactsToolbar";
import { ContactsEmptyState } from "./ContactsEmptyState";

export interface DemoContact {
  id: string;
  name: string;
  email: string;
  source: "manual" | "imported" | "form";
  listName: string;
  createdAt: string;
}

const SAMPLE_CSV = `name,email
Jordan Lee,jordan.lee@demo.local
Taylor Kim,taylor.kim@demo.local
Morgan Patel,morgan.patel@demo.local`;

const CUSTOM_LISTS_KEY = "formfield_contact_lists";

function mapRecord(r: ContactRecord): DemoContact {
  return {
    id: r.id,
    name: r.name,
    email: r.email,
    source: r.source,
    listName: r.listName || "All contacts",
    createdAt: new Date(r.createdAt).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
    }),
  };
}

export function ContactsView() {
  const [contacts, setContacts] = useState<DemoContact[]>([]);
  const [loading, setLoading] = useState(true);
  const [customLists, setCustomLists] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      const raw = localStorage.getItem(CUSTOM_LISTS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((x) => typeof x === "string") : [];
    } catch {
      return [];
    }
  });
  const [activeList, setActiveList] = useState("All contacts");
  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState<ContactFilter>("all");
  const [toast, setToast] = useState<string | null>(null);

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast(null), 2800);
  }, []);

  useEffect(() => {
    let cancelled = false;
    api
      .listContacts()
      .then((rows) => {
        if (!cancelled) setContacts(rows.map(mapRecord));
      })
      .catch((err) => {
        if (!cancelled) {
          showToast(err instanceof Error ? err.message : "Failed to load contacts");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [showToast]);

  const lists = useMemo(() => {
    const set = new Set<string>(["All contacts"]);
    for (const c of contacts) {
      if (c.listName && c.listName !== "All contacts") set.add(c.listName);
    }
    for (const l of customLists) {
      if (l && l !== "All contacts") set.add(l);
    }
    return Array.from(set);
  }, [contacts, customLists]);

  const listCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const c of contacts) {
      const l = c.listName || "All contacts";
      counts[l] = (counts[l] || 0) + 1;
    }
    return counts;
  }, [contacts]);

  // Modals
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newContactList, setNewContactList] = useState("All contacts");
  const [modalError, setModalError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [editTarget, setEditTarget] = useState<DemoContact | null>(null);
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editListName, setEditListName] = useState("All contacts");

  const [importModalOpen, setImportModalOpen] = useState(false);
  const [csvText, setCsvText] = useState(SAMPLE_CSV);

  const [listModalOpen, setListModalOpen] = useState(false);
  const [newListName, setNewListName] = useState("");

  const [infoModal, setInfoModal] = useState<{ title: string; body: string } | null>(
    null
  );

  const filteredContacts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return contacts.filter((c) => {
      if (activeList !== "All contacts" && c.listName !== activeList) return false;
      if (filter !== "all" && c.source !== filter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.listName.toLowerCase().includes(q)
      );
    });
  }, [contacts, activeList, searchQuery, filter]);

  const handleAddContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail.trim() || submitting) return;
    setModalError(null);
    setSubmitting(true);
    try {
      const saved = await api.createContact({
        name: newName.trim() || newEmail.trim().split("@")[0],
        email: newEmail.trim(),
        source: "manual",
        listName: newContactList || activeList || "All contacts",
      });
      setContacts((prev) => [mapRecord(saved), ...prev]);
      setNewName("");
      setNewEmail("");
      setAddModalOpen(false);
      showToast(`Added ${saved.name}`);
    } catch (err) {
      setModalError(err instanceof Error ? err.message : "Failed to add contact");
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget || !editEmail.trim() || submitting) return;
    setModalError(null);
    setSubmitting(true);
    try {
      const updated = await api.updateContact(editTarget.id, {
        name: editName.trim() || editEmail.trim().split("@")[0],
        email: editEmail.trim(),
        listName: editListName.trim() || "All contacts",
      });
      const mapped = mapRecord(updated);
      setContacts((prev) => prev.map((c) => (c.id === mapped.id ? mapped : c)));
      setEditTarget(null);
      showToast(`Updated ${mapped.name}`);
    } catch (err) {
      setModalError(err instanceof Error ? err.message : "Failed to update contact");
    } finally {
      setSubmitting(false);
    }
  };

  const handleImportCsv = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setModalError(null);
    setSubmitting(true);
    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const parsed: DemoContact[] = [];
    let skipped = 0;
    for (let idx = 0; idx < lines.length; idx++) {
      const line = lines[idx];
      if (idx === 0 && line.toLowerCase().includes("email")) continue;
      const [namePart, emailPart] = line.split(",").map((s) => s.trim());
      if (emailPart && emailPart.includes("@")) {
        try {
          const saved = await api.createContact({
            name: namePart || "Imported Contact",
            email: emailPart,
            source: "imported",
            listName: activeList || "All contacts",
          });
          parsed.push(mapRecord(saved));
        } catch {
          skipped += 1;
        }
      }
    }
    if (parsed.length > 0) {
      setContacts((prev) => [...parsed, ...prev]);
    }
    setSubmitting(false);
    setImportModalOpen(false);
    showToast(
      parsed.length > 0
        ? `Imported ${parsed.length} contact${parsed.length === 1 ? "" : "s"}${skipped ? ` (${skipped} skipped/duplicate)` : ""}`
        : skipped > 0
        ? `No new contacts imported (${skipped} already exist)`
        : "No valid CSV rows found"
    );
  };

  const handleCreateList = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newListName.trim();
    if (!trimmed) return;
    if (!customLists.includes(trimmed)) {
      const next = [...customLists, trimmed];
      setCustomLists(next);
      try {
        localStorage.setItem(CUSTOM_LISTS_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
    }
    setActiveList(trimmed);
    setNewListName("");
    setListModalOpen(false);
    showToast(`Switched to list "${trimmed}"`);
  };

  const handleDeleteContact = async (contact: DemoContact) => {
    const prevSnapshot = contacts;
    setContacts((prev) => prev.filter((x) => x.id !== contact.id));
    try {
      await api.deleteContact(contact.id);
      showToast(`Removed ${contact.name}`);
    } catch (err) {
      setContacts(prevSnapshot);
      showToast(err instanceof Error ? err.message : "Failed to remove contact");
    }
  };

  const openAddModal = () => {
    setModalError(null);
    setNewContactList(activeList || "All contacts");
    setAddModalOpen(true);
  };

  return (
    <div className="flex-1 flex min-h-0 bg-[#F6F6F6] border-t border-[#E5E5E5]/60">
      <ContactsSidebar
        contactCount={contacts.length}
        listNames={lists}
        listCounts={listCounts}
        activeList={activeList}
        onSelectList={setActiveList}
        onAddContact={openAddModal}
        onCreateList={() => setListModalOpen(true)}
        onOpenPermissions={() =>
          setInfoModal({
            title: "Contact permissions (Coming Soon)",
            body: "Role-based contact permissions are outside the demo scope and marked as Coming Soon.",
          })
        }
        onOpenSettings={() =>
          setInfoModal({
            title: "Contact settings",
            body: "Contacts persist in the backend database and automatically sync whenever a respondent submits a form with an Email or Contact Info field.",
          })
        }
      />

      <main className="flex-1 flex flex-col min-w-0 p-4 sm:p-5 overflow-y-auto">
        <ContactsHeader
          title={activeList}
          onMobileAddContact={openAddModal}
        />

        <ContactsToolbar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          filter={filter}
          onFilterChange={setFilter}
          onOpenSettings={() =>
            setInfoModal({
              title: "Contact settings",
              body: "Contacts persist in the backend database and automatically sync whenever a respondent submits a form with an Email or Contact Info field.",
            })
          }
          onAddContact={openAddModal}
          onImportContacts={() => {
            setModalError(null);
            setImportModalOpen(true);
          }}
          onExportContacts={() => {
            window.open(api.exportContactsCsvUrl(), "_blank");
          }}
        />

        {loading ? (
          <div className="flex-1 flex items-center justify-center rounded-[12px] bg-white p-8 text-[13px] text-[#666666]">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            Loading contacts...
          </div>
        ) : filteredContacts.length === 0 ? (
          <ContactsEmptyState
            onImport={() => {
              setModalError(null);
              setImportModalOpen(true);
            }}
            onAddIndividually={openAddModal}
          />
        ) : (
          <div className="flex-1 rounded-[14px] border border-[#EAEAEF] bg-white p-4 overflow-y-auto shadow-[0_2px_10px_rgba(25,25,25,0.02)]">
            <div className="space-y-2">
              <div className="grid grid-cols-12 px-3.5 py-1.5 text-[11.5px] font-semibold uppercase tracking-wider text-[#666666]">
                <div className="col-span-3">Name</div>
                <div className="col-span-4">Email</div>
                <div className="col-span-2">List</div>
                <div className="col-span-2">Source</div>
                <div className="col-span-1 text-right">Actions</div>
              </div>
              {filteredContacts.map((c) => (
                <div
                  key={c.id}
                  className="grid grid-cols-12 items-center rounded-[10px] border border-[#EAEAEF] px-3.5 py-2.5 text-[13.5px] text-[#29252B] transition-all hover:border-[#D5D1DD] hover:shadow-[0_2px_8px_rgba(25,25,25,0.04)]"
                >
                  <div className="col-span-3 font-semibold truncate pr-2">
                    {c.name}
                  </div>
                  <div className="col-span-4 text-[13px] text-[#666666] truncate pr-2">
                    {c.email}
                  </div>
                  <div className="col-span-2 pr-2 truncate">
                    <span className="inline-flex rounded-full bg-[#F3EEFF] px-2.5 py-0.5 text-[11px] font-semibold text-[#6D28D9]">
                      {c.listName}
                    </span>
                  </div>
                  <div className="col-span-2 capitalize text-[12px] font-medium text-[#666666]">
                    {c.source}
                  </div>
                  <div className="col-span-1 flex justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setModalError(null);
                        setEditTarget(c);
                        setEditName(c.name);
                        setEditEmail(c.email);
                        setEditListName(c.listName);
                      }}
                      aria-label={`Edit ${c.name}`}
                      className="rounded p-1 text-[#666666] hover:bg-[#F6F6F6] hover:text-[#29252B]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteContact(c)}
                      aria-label={`Remove ${c.name}`}
                      className="rounded p-1 text-[#666666] hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      {toast && (
        <div className="fixed bottom-5 right-5 z-50 rounded-[9px] bg-[#29252B] px-3.5 py-2 text-[12px] font-medium text-white shadow-lg">
          {toast}
        </div>
      )}

      {/* Add Contact Modal */}
      {addModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleAddContact}
            className="w-full max-w-sm rounded-[12px] border border-[#E5E5E5] bg-white p-5 shadow-xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#E5E5E5]">
              <h2 className="text-[15px] font-semibold text-[#29252B]">
                Add contact
              </h2>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="rounded p-1 text-[#666666] hover:bg-[#F6F6F6]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {modalError && (
              <p className="mt-3 rounded-[6px] bg-rose-50 px-3 py-2 text-[12px] text-rose-700">
                {modalError}
              </p>
            )}
            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-[12px] font-medium text-[#666666] mb-1">
                  Name
                </label>
                <input
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Jordan Lee"
                  className="w-full rounded-[7px] border border-[#E5E5E5] px-3 py-2 text-[13px] focus:border-[#3C323F] focus:outline-none"
                  autoFocus
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#666666] mb-1">
                  Email
                </label>
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="jordan.lee@example.com"
                  className="w-full rounded-[7px] border border-[#E5E5E5] px-3 py-2 text-[13px] focus:border-[#3C323F] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#666666] mb-1">
                  List
                </label>
                <select
                  value={newContactList}
                  onChange={(e) => setNewContactList(e.target.value)}
                  className="w-full rounded-[7px] border border-[#E5E5E5] bg-white px-3 py-2 text-[13px] focus:border-[#3C323F] focus:outline-none"
                >
                  {lists.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="rounded-[7px] border border-[#E5E5E5] px-3 py-1.5 text-[12px]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-[7px] bg-[#3C323F] px-3.5 py-1.5 text-[12px] font-medium text-white disabled:opacity-60"
              >
                {submitting ? "Adding..." : "Add contact"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit Contact Modal */}
      {editTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleEditContact}
            className="w-full max-w-sm rounded-[12px] border border-[#E5E5E5] bg-white p-5 shadow-xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#E5E5E5]">
              <h2 className="text-[15px] font-semibold text-[#29252B]">
                Edit contact
              </h2>
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="rounded p-1 text-[#666666] hover:bg-[#F6F6F6]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {modalError && (
              <p className="mt-3 rounded-[6px] bg-rose-50 px-3 py-2 text-[12px] text-rose-700">
                {modalError}
              </p>
            )}
            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-[12px] font-medium text-[#666666] mb-1">
                  Name
                </label>
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full rounded-[7px] border border-[#E5E5E5] px-3 py-2 text-[13px] focus:border-[#3C323F] focus:outline-none"
                  autoFocus
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#666666] mb-1">
                  Email
                </label>
                <input
                  type="email"
                  required
                  value={editEmail}
                  onChange={(e) => setEditEmail(e.target.value)}
                  className="w-full rounded-[7px] border border-[#E5E5E5] px-3 py-2 text-[13px] focus:border-[#3C323F] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-[12px] font-medium text-[#666666] mb-1">
                  List
                </label>
                <select
                  value={editListName}
                  onChange={(e) => setEditListName(e.target.value)}
                  className="w-full rounded-[7px] border border-[#E5E5E5] bg-white px-3 py-2 text-[13px] focus:border-[#3C323F] focus:outline-none"
                >
                  {lists.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="rounded-[7px] border border-[#E5E5E5] px-3 py-1.5 text-[12px]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-[7px] bg-[#3C323F] px-3.5 py-1.5 text-[12px] font-medium text-white disabled:opacity-60"
              >
                {submitting ? "Saving..." : "Save changes"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Import Contacts CSV Modal */}
      {importModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleImportCsv}
            className="w-full max-w-md rounded-[12px] border border-[#E5E5E5] bg-white p-5 shadow-xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#E5E5E5]">
              <h2 className="text-[15px] font-semibold text-[#29252B]">
                Import contacts (CSV)
              </h2>
              <button
                type="button"
                onClick={() => setImportModalOpen(false)}
                className="rounded p-1 text-[#666666] hover:bg-[#F6F6F6]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2.5 text-[12px] text-[#666666]">
              Paste CSV rows (<code>name,email</code>) to import into{" "}
              <strong>{activeList}</strong>.
            </p>
            <textarea
              rows={5}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              className="mt-3 w-full rounded-[7px] border border-[#E5E5E5] p-2.5 font-mono text-[12px] focus:border-[#3C323F] focus:outline-none"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setImportModalOpen(false)}
                className="rounded-[7px] border border-[#E5E5E5] px-3 py-1.5 text-[12px]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-[7px] bg-[#3C323F] px-3.5 py-1.5 text-[12px] font-medium text-white disabled:opacity-60"
              >
                {submitting ? "Importing..." : "Import CSV"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Create Contact List Modal */}
      {listModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleCreateList}
            className="w-full max-w-sm rounded-[12px] border border-[#E5E5E5] bg-white p-5 shadow-xl"
          >
            <h2 className="text-[15px] font-semibold text-[#29252B]">
              Create contact list
            </h2>
            <input
              type="text"
              value={newListName}
              onChange={(e) => setNewListName(e.target.value)}
              placeholder="e.g., Event Leads"
              className="mt-3 w-full rounded-[7px] border border-[#E5E5E5] px-3 py-2 text-[13px] focus:border-[#3C323F] focus:outline-none"
              autoFocus
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setListModalOpen(false)}
                className="rounded-[7px] border border-[#E5E5E5] px-3 py-1.5 text-[12px]"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-[7px] bg-[#3C323F] px-3.5 py-1.5 text-[12px] font-medium text-white"
              >
                Create list
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Info / Coming Soon Modal */}
      {infoModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-[12px] border border-[#E5E5E5] bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-semibold text-[#29252B]">
                {infoModal.title}
              </h2>
              <button
                type="button"
                onClick={() => setInfoModal(null)}
                className="rounded p-1 text-[#666666] hover:bg-[#F6F6F6]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-2 text-[12.5px] leading-[1.5] text-[#666666]">
              {infoModal.body}
            </p>
            <div className="mt-4 flex justify-end">
              <button
                type="button"
                onClick={() => setInfoModal(null)}
                className="rounded-[7px] bg-[#3C323F] px-4 py-1.5 text-[12px] font-medium text-white"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
