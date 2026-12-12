"use client";

import React, { useEffect, useMemo, useState } from "react";
import { X, Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import { ContactsSidebar } from "./ContactsSidebar";
import { ContactsHeader } from "./ContactsHeader";
import { ContactsToolbar, ContactFilter } from "./ContactsToolbar";
import { ContactsEmptyState } from "./ContactsEmptyState";

export interface DemoContact {
  id: string;
  name: string;
  email: string;
  source: "manual" | "imported";
  createdAt: string;
}

const SAMPLE_CSV = `name,email
Jordan Lee,jordan.lee@demo.local
Taylor Kim,taylor.kim@demo.local
Morgan Patel,morgan.patel@demo.local`;

export function ContactsView() {
  const [contacts, setContacts] = useState<DemoContact[]>([]);
  const [lists, setLists] = useState<string[]>(["All contacts"]);

  useEffect(() => {
    api
      .listContacts()
      .then((rows) => {
        setContacts(
          rows.map((r) => ({
            id: r.id,
            name: r.name,
            email: r.email,
            source: r.source,
            createdAt: new Date(r.createdAt).toLocaleDateString(undefined, {
              month: "short",
              day: "numeric",
            }),
          }))
        );
      })
      .catch(() => {
        // Fallback silently if backend is unreachable
      });
  }, []);
  const [activeList, setActiveList] = useState("All contacts");
  const [searchQuery, setSearchQuery] = useState("");
  const [filter, setFilter] = useState<ContactFilter>("all");

  // Modals
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");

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
      if (filter !== "all" && c.source !== filter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) || c.email.toLowerCase().includes(q)
      );
    });
  }, [contacts, searchQuery, filter]);

  const handleAddContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEmail.trim()) return;
    try {
      const saved = await api.createContact({
        name: newName.trim() || "Demo Contact",
        email: newEmail.trim(),
        source: "manual",
        listName: activeList,
      });
      const item: DemoContact = {
        id: saved.id,
        name: saved.name,
        email: saved.email,
        source: saved.source,
        createdAt: new Date(saved.createdAt).toLocaleDateString(undefined, {
          month: "short",
          day: "numeric",
        }),
      };
      setContacts((prev) => [item, ...prev]);
      setNewName("");
      setNewEmail("");
      setAddModalOpen(false);
    } catch {
      // ignore invalid email
    }
  };

  const handleImportCsv = async (e: React.FormEvent) => {
    e.preventDefault();
    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    const parsed: DemoContact[] = [];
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
            listName: activeList,
          });
          parsed.push({
            id: saved.id,
            name: saved.name,
            email: saved.email,
            source: saved.source,
            createdAt: new Date(saved.createdAt).toLocaleDateString(undefined, {
              month: "short",
              day: "numeric",
            }),
          });
        } catch {
          // skip invalid row
        }
      }
    }
    if (parsed.length > 0) {
      setContacts((prev) => [...parsed, ...prev]);
    }
    setImportModalOpen(false);
  };

  const handleCreateList = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newListName.trim()) return;
    const trimmed = newListName.trim();
    if (!lists.includes(trimmed)) {
      setLists((prev) => [...prev, trimmed]);
    }
    setActiveList(trimmed);
    setNewListName("");
    setListModalOpen(false);
  };

  return (
    <div className="flex-1 flex min-h-0 bg-[#F6F6F6] border-t border-[#E5E5E5]/60">
      <ContactsSidebar
        contactCount={contacts.length}
        listNames={lists}
        activeList={activeList}
        onSelectList={setActiveList}
        onAddContact={() => setAddModalOpen(true)}
        onCreateList={() => setListModalOpen(true)}
        onOpenPermissions={() =>
          setInfoModal({
            title: "Contact permissions (Coming Soon)",
            body: "Role-based contact permissions are outside the core demo scope and marked as Coming Soon.",
          })
        }
        onOpenSettings={() =>
          setInfoModal({
            title: "Contact settings (Demo)",
            body: "Demo contacts are stored locally in your browser session. No external CRM sync is active.",
          })
        }
      />

      <main className="flex-1 flex flex-col min-w-0 p-4 sm:p-5 overflow-y-auto">
        <ContactsHeader
          title={activeList}
          onMobileAddContact={() => setAddModalOpen(true)}
        />

        <ContactsToolbar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          filter={filter}
          onFilterChange={setFilter}
          onOpenSettings={() =>
            setInfoModal({
              title: "Contact settings (Demo)",
              body: "Demo contacts are stored locally in your browser session. No external CRM sync is active.",
            })
          }
          onAddContact={() => setAddModalOpen(true)}
          onImportContacts={() => setImportModalOpen(true)}
        />

        {filteredContacts.length === 0 ? (
          <ContactsEmptyState
            onImport={() => setImportModalOpen(true)}
            onAddIndividually={() => setAddModalOpen(true)}
          />
        ) : (
          <div className="flex-1 rounded-[12px] bg-white p-4 overflow-y-auto">
            <div className="space-y-2">
              <div className="grid grid-cols-12 px-3 py-1 text-[11px] font-medium text-[#666666]">
                <div className="col-span-5">Name</div>
                <div className="col-span-4">Email</div>
                <div className="col-span-2">Source</div>
                <div className="col-span-1 text-right">Remove</div>
              </div>
              {filteredContacts.map((c) => (
                <div
                  key={c.id}
                  className="grid grid-cols-12 items-center rounded-[8px] border border-[#E5E5E5] px-3 py-2 text-[12.5px] text-[#29252B]"
                >
                  <div className="col-span-5 font-medium truncate pr-2">
                    {c.name}
                  </div>
                  <div className="col-span-4 text-[#666666] truncate pr-2">
                    {c.email}
                  </div>
                  <div className="col-span-2 capitalize text-[11.5px] text-[#666666]">
                    {c.source}
                  </div>
                  <div className="col-span-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => {
                        setContacts((prev) => prev.filter((x) => x.id !== c.id));
                        api.deleteContact(c.id).catch(() => {});
                      }}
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
                Add demo contact
              </h2>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="rounded p-1 text-[#666666] hover:bg-[#F6F6F6]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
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
                  Email (synthetic demo)
                </label>
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  placeholder="jordan.lee@demo.local"
                  className="w-full rounded-[7px] border border-[#E5E5E5] px-3 py-2 text-[13px] focus:border-[#3C323F] focus:outline-none"
                />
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
                className="rounded-[7px] bg-[#3C323F] px-3.5 py-1.5 text-[12px] font-medium text-white"
              >
                Add contact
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
                Import demo contacts (CSV)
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
              Paste synthetic CSV rows (`name,email`) to preview contact import.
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
                className="rounded-[7px] bg-[#3C323F] px-3.5 py-1.5 text-[12px] font-medium text-white"
              >
                Import CSV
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
