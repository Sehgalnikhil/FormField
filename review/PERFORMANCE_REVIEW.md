# Performance Review

- **Frontend Build (`next build`):** Compiles cleanly into 15 App Router routes (`15/15`) with Turbopack; animations use GPU-composited `transform` and `opacity` properties (`scaleX` progress bar, Framer Motion `y`/`opacity`).
- **Offscreen & Reduced Motion:** `useReducedMotion()` is respected in `WorkspaceTabs`, `AIAssistantPanel`, `CentralCanvas`, `f/[slug]/page.tsx`, and landing sections.
- **Database Queries:** Indexed foreign-key lookups (`idx_responses_form_id`, `idx_form_events_form_id`, `idx_form_versions_form_id`, `idx_automation_logs_auto_id`, `idx_uploads_scope_form_name`) verified with `EXPLAIN QUERY PLAN`.
- **Render Free Cold Start:** Render Free instances sleep after inactivity (~30–50s cold start on first request). Subsequent requests respond in <100ms locally.
