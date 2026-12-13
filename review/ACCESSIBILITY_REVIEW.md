# Accessibility Review

- **Keyboard Navigation:** Full `Enter` / `A–Z` / `Y–N` / `0–9` keyboard support on `/f/[slug]`; Escape-key close and focus restoration on `FormElementsModal` (fixed focus-stealing regression).
- **ARIA & Semantics:** Modals use `role="dialog"` and `aria-modal="true"`; switches use `role="switch"` and `aria-checked`; form inputs have explicit `<label>` or `aria-label`; errors use `role="alert"`.
- **Built-in Accessibility Audit Modal:** `AccessibilityAuditModal` computes live WCAG contrast ratios between `theme.background` and `theme.textColor`, checks missing titles/options, and checks background scrims.
- **Drag-and-Drop Note:** `@dnd-kit` pointer sensors are wired; dedicated keyboard move-up/move-down buttons could further improve non-pointer reordering.
