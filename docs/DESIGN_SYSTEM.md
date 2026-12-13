# FormField Design System

## Typography

- **UI & Body Font**: `Inter` (`--font-inter`), crisp tracking (`-0.01em` to `-0.03em` on headings), `tabular-nums` for analytics metrics and response counts.
- **Editorial Display Font**: `Instrument Serif` (`--font-serif`) for landing-page hero headlines and optional form themes.

## Color Palette

| Token | Light Mode | Dark Mode (`html.dark`) | Usage |
|---|---|---|---|
| Background | `#FAF9FB` / `#F6F6F6` | `#151218` / `#231e28` | App shell & canvas outer frame |
| Surface | `#FFFFFF` | `#1c1820` | Cards, panels, modals, toolbars |
| Primary Text | `#191919` / `#29252B` | `#F3F1F5` | Headings, labels, inputs |
| Muted Text | `#666666` / `#888888` | `#ABA3B5` | Subtitles, metadata, placeholders |
| Primary Accent | `#6D28D9` / `#8F43EE` | `#C084FC` | AI copilot, active pills, primary CTAs |
| Live / Success | `#1F7A70` | `#6EE7D8` | Published status, completion bars |
| Border | `#E5E5E5` / `#EAEAEF` | `#342C3B` | Subtle 1px dividers & card outlines |

## Form Canvas Isolation

Public forms (`/f/[slug]`) and the live builder preview (`[data-form-canvas="true"]`) render using each form's custom `FormTheme` (`backgroundColor`, `textColor`, `buttonColor`, `font`, `backgroundImage`, `scrim`), isolated from workspace light/dark mode overrides.
