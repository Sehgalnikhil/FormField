# Code Review Report

## Findings & Remediations

| Issue ID | Severity | File & Line | Root Cause | Fix Implemented |
| :--- | :--- | :--- | :--- | :--- |
| CR-01 | P1 | `backend/main.py:785-820` | `submit_response` parsed `rating`/`number` as float without enforcing `scaleMin`/`scaleMax`, `yes_no` set membership, or `multiple_choice` option membership. | Added server-side range checks for `rating`, allowed set check for `yes_no`, and option membership validation for `multiple_choice` (when `otherOption`/`noneOption` are disabled). |
| CR-02 | P1 | `backend/main.py:1063-1095` | `export_responses_csv` wrote raw user strings to CSV, allowing spreadsheet formula injection (`=`, `+`, `-`, `@`, `\t`, `\r`). | Added `safe_csv_cell()` prefixing `'` to cells starting with formula trigger characters. |
| CR-03 | P1 | `backend/main.py:437-490` | `duplicate_form` copied `existing["questions"]` verbatim, sharing question IDs across forms. | Regenerated independent `q-{uuid}` IDs and remapped `alwaysGoTo`, `logicRules[].targetId`, and nested `children` IDs. |
| CR-04 | P1 | `frontend/src/app/builder/[id]/page.tsx:104-176` | `scheduleAutosave` lacked a monotonic sequence counter, risking out-of-order save responses overwriting newer `saving`/`savedAt`/`error` state. | Added `saveSeqRef` monotonic guard in both `scheduleAutosave` and `handlePublishToggle`. |
| CR-05 | P1 | `frontend/src/app/workspace/settings/page.tsx:698` | Hardcoded `http://127.0.0.1:8008/docs` in toast message. | Replaced with `${API_BASE}/docs` using `NEXT_PUBLIC_API_URL`. |
| CR-06 | P2 | `backend/database.py:66-67` | `responses(form_id)` and `form_events(form_id)` lacked explicit SQLite indexes. | Added `CREATE INDEX IF NOT EXISTS idx_responses_form_id` and `idx_form_events_form_id`. |
| CR-07 | P2 | `frontend/src/app/globals.css:131-145` | Dark mode lacked overrides for `hover:bg-[#FAFAFA]`, `bg-[#F4F4F5]`, `bg-[#F5EDFC]`, and `group-hover:text-black`. | Added `html.dark` rules across workspace surfaces, AI bubbles, and hover states. |

## Remaining Maintainability Notes
- `builder/[id]/page.tsx` (1,773 lines), `f/[slug]/page.tsx` (1,542 lines), and `backend/main.py` (1,357 lines) are large single-file orchestrators; kept intact to avoid destabilizing working features before submission.
