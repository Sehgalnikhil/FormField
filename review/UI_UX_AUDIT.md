# UI/UX Audit

## Visual & Interaction Fidelity
- **Landing Page (`/`)**: Dark plum (`#2a222b`) / paper (`#faf9fb`) visual system, `Newsreader` + `Plus Jakarta Sans` typography, Wistia hero demo video (`t7cmlcvvv1` `1920×896`) with `"Tap for sound"` and center liquid-glass Play/Pause on hover/touch, scroll-linked 3D `useSpring` transforms, auto-scrolling customer stories (`SocialProofCarousel`), interactive MCP quick-connect drawer (`Header`), and functional AI form-generation assistant (`FloatingAssistantWidget`).
- **Workspace (`/workspace`)**: 3-region Typeform shell with collapsible Formfield AI sidebar, organization menu, response allowance banner, 6 workspace tabs (`Forms`, `Contacts`, `Automations`, `Insights`, `Pages`, `Research Flow`), List/Grid toggle, and full dark-mode contrast fixes in `globals.css`.
- **Form Builder (`/builder/[id]`)**: 3-panel layout (`Pages`, `CentralCanvas`, `RightSettingsPanel`), `dnd-kit` drag-and-drop, nested `Contact Info` groups, `Add form elements` modal, and publish modal.
- **Respondent (`/f/[slug]`, `/f/contact-sales`)**: One-question-at-a-time full-screen conversational flow with progress bar, keyboard navigation (`Enter`), and backward-navigation answer preservation.

## Verified Viewports
- Desktop `1440×900` and Mobile `390×844` verified with `scrollWidth <= innerWidth` (`overflow: false`) and `0` console/page errors.
