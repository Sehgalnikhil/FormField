# Frontend Code Review (`frontend/`)

## Architecture & Quality
- **Framework:** Next.js 16.5.1 (App Router + Turbopack) with React 19, TypeScript, Tailwind CSS v4, Framer Motion, `@dnd-kit`.
- **Routes (15):** `/`, `/signup`, `/workspace`, `/workspace/create`, `/workspace/contacts`, `/workspace/integrations`, `/workspace/settings`, `/builder/[id]`, `/f/[slug]`, `/p/[slug]`, `/results/[id]`, `/mcp`, `/_not-found`.
- **Lint & Type Safety:** `npm run lint` (`0` errors, `0` warnings) and `npx tsc --noEmit` (`0` errors).
- **Autosave & State:** `builder/[id]/page.tsx` serializes saves via `inFlightSaveRef`, `saveSeqRef`, `dirtyRef`, and `beforeunload` warning; `flushSave()` flushes before publishing or leaving.
- **Maintainability Note:** `builder/[id]/page.tsx` (~1,940 lines) and `f/[slug]/page.tsx` (~1,770 lines) remain large route orchestrators, though modals (`BuilderToolsModals`, `TurnResponsesToContactsModal`, `BuilderCopilotSidebar`, `LeftPagesPanel`, `CentralCanvas`, `RightSettingsPanel`, `LogicModal`) are extracted cleanly.
