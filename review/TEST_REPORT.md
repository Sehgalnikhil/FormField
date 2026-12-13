# Test Report

## 1. Backend Integration Tests (`backend/test_api.py`)
Command:
```bash
cd /Users/nikhilsehgal/arc/backend && .venv/bin/python -m unittest test_api.py -v
```
Result (`Ran 4 tests in 0.117s — OK`):
- `test_contacts_persistence`: **PASS**
- `test_duplicate_remaps_ids_and_mcp_rpc`: **PASS**
- `test_eight_mandatory_types_and_server_validation`: **PASS**
- `test_full_form_and_response_lifecycle`: **PASS**

## 2. Frontend Lint & Production Build
Command:
```bash
cd /Users/nikhilsehgal/arc/frontend && npm run lint && npm run build
```
Result: Exited `0` (**0 errors, 0 warnings**; `14/14` Next.js App Router routes built).

## 3. Persistent Storage Restart Test (`FORMFIELD_DB_PATH` + `FORMFIELD_UPLOADS_DIR`)
- Started `uvicorn` on port `8009` with isolated `/tmp/ff_persist_test` paths → created form, published, uploaded `proof.txt`, submitted response → terminated & restarted `uvicorn` → verified:
  - `formSurvived: true`
  - `responseSurvived: true`
  - `fileSurvived: true`

## 4. Playwright Browser E2E & Bonus Verification
- **Serialized Autosave & Flush-on-Navigate (`builder/[id]/page.tsx`)**: Edited form title and immediately clicked `Forms` before 450ms debounce → `persistedTitle: "Autosave Flushed Final"`, `flushBeforeNavigatePassed: true`, `errors: []`.
- **Bonus Features**:
  - Conditional branching: `jumpedToBq3: true`
  - Custom themes: `bg: "rgb(30, 41, 59)"`, `color: "rgb(248, 250, 252)"`, `fontFamily: "Georgia"`
  - CSV export: `csvFormulaNeutralized: true` (`'=SUM(1,1)`), `csvUnicodePreserved: true`
  - Partial responses & analytics: `partialCount: 1`, `completedCount: 1`, `completionRate: 100`
  - File uploads: verified in persistence restart test (`fileSurvived: true`)
  - Dark mode: verified in `/workspace` (`hoverBg: "rgb(53, 45, 60)"`)
- **Public Respondent (`/f/fitco-lead-gen`, `/f/contact-sales`), Results (`/results/[id]`), Landing (`/`), MCP (`/mcp`)**: All verified with `0` console/page errors and `0` horizontal overflow at `1440×900` and `390×844`.
