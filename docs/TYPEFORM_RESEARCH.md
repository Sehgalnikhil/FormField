# Typeform Research & UX Parity

FormField studies and recreates Typeform's core interaction model while maintaining original branding and implementation:

1. **Three-Panel Visual Builder (`/builder/[id]`)**
   - Left **Pages** panel with drag-and-drop question reordering (`@dnd-kit`), nested Contact Info / Address children, Welcome & Ending screen toggles, and Formfield AI copilot sidebar.
   - Center **Live Canvas** with inline title/description editing, recall chips (`@q1`), and Desktop/Mobile live preview toggle.
   - Right **Question & Form Settings** panel with question type switcher, Required toggle, options editor, custom placeholders, and Logic jump modal.

2. **Conversational Respondent Flow (`/f/[slug]`)**
   - Full-screen, one-question-at-a-time layout with smooth vertical transitions (`prefers-reduced-motion` respected).
   - Keyboard-first navigation: `Enter` to advance, `↑` / `↓` and `W` / `S` step controls, letter shortcuts (`A`, `B`, `C`...) for choices, and `Y` / `N` for Yes/No.
   - Real-time client + server validation, answer preservation across back/forward navigation, and custom Thank-You screen.

3. **Workspace & Analytics (`/workspace`, `/results/[id]`)**
   - Workspace Forms list/grid, Contacts CRM, Automations, Insights (Workspace Overview & Form Performance), Pages Studio, and Dark Mode persisted across routes.
