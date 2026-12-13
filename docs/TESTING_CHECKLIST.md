# Testing Checklist

## Mandatory Core Features
- [x] **8 Mandatory Question Types End-to-End**: Short Text, Long Text, Multiple Choice, Dropdown, Email, Number, Yes/No, Rating (builder editing, persistence, live preview, public respondent validation, server validation, results).
- [x] **Form Management CRUD**: Create, rename, duplicate (with remapped question & logic IDs), delete, publish/unpublish, shareable `/f/[slug]` links.
- [x] **Drag-and-Drop Reordering**: Reordering questions and nested children persists to SQLite across page refreshes.
- [x] **Autosave Reliability**: Serialized debounced autosave with flush on publish/navigation and unload warning.
- [x] **One-at-a-Time Respondent Flow**: Keyboard navigation (`Enter`, `↑`/`↓`, `W`/`S`), required/format validation, answer preservation, thank-you screen.
- [x] **Results & Analytics**: Submissions table, individual response drawer, question summaries, search/filter, drop-off funnel, CSV export.

## Bonus Features
- [x] **Conditional Branching**: `logicRules` and `alwaysGoTo` evaluated consistently on client and server.
- [x] **Custom Themes**: Background/text/button colors, fonts, background images, and scrims.
- [x] **CSV Export**: Formula-injection-safe CSV download with Unicode, commas, and multiline escaping.
- [x] **Partial Responses & Completion Rate**: Event tracking (`view`, `step`, `partial`, `complete`) and duration metrics.
- [x] **File Uploads**: Validated uploads up to 10 MB with local disk / Cloudinary persistence.
- [x] **Dark Mode**: Persisted across `/workspace`, `/builder/[id]`, `/results/[id]`, and reloads via `html.dark`.

## Build & Verification Commands
```bash
# Frontend checks
cd frontend && npm run lint && npx tsc --noEmit && npm run build

# Backend tests
cd backend && python3 -m unittest discover -s tests -v
```
