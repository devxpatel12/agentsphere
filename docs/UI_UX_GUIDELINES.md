# AgentSphere — UI/UX Guidelines

**Version:** 0.1 — Architecture stage  
**Last updated:** 2026-12-03

---

## 1. Design Direction

Minimal, premium, professional. Inspired by the density and clarity of Linear and Raycast. Data-focused. Dark by default.

---

## 2. Colour System

Define as CSS custom properties in `apps/web/app/globals.css`:

```css
:root {
  --bg-base:        #09090B;  /* page background */
  --bg-sidebar:     #111113;  /* navigation sidebar */
  --bg-surface:     #18181B;  /* card, panel */
  --bg-elevated:    #202024;  /* dropdown, popover, modal */

  --text-primary:   #FAFAFA;
  --text-secondary: #A1A1AA;
  --text-disabled:  #52525B;

  --border:         #27272A;
  --border-focus:   #8B5CF6;

  --accent:         #8B5CF6;  /* primary action, active state */
  --accent-hover:   #7C3AED;

  --success:        #22C55E;
  --warning:        #F59E0B;
  --error:          #EF4444;
  --info:           #3B82F6;
}
```

Never use raw hex values in components. Always reference the CSS variable.

---

## 3. Typography

**Font:** Geist (from Next.js `next/font/google`) or Inter as fallback.

| Role | Size | Weight | Variable |
|---|---|---|---|
| Page heading | 24px | 600 | — |
| Section heading | 18px | 600 | — |
| Body | 14px | 400 | `--text-primary` |
| Secondary | 13px | 400 | `--text-secondary` |
| Caption / meta | 12px | 400 | `--text-secondary` |
| Code / monospace | 13px | 400 | system mono |

---

## 4. Spacing

Base unit: 4px. Use Tailwind's default scale (`p-1` = 4px, `p-2` = 8px, etc.).

Standard component spacing:
- Card padding: `p-4` (16px)
- Section gap: `gap-6` (24px)
- Sidebar item padding: `px-3 py-2`
- Form field gap: `gap-3` (12px)

---

## 5. Layout

### Application shell

```
┌─────────────────────────────────────────┐
│  Sidebar (240px fixed)  │  Main content  │
│  ─────────────────────  │               │
│  Logo                   │  <page>        │
│  ─────────────────────  │               │
│  Projects               │               │
│  ─────────────────────  │               │
│  Settings               │               │
└─────────────────────────────────────────┘
```

Main content has a max-width of `1200px` centred.

### Page structure

Every page has:
1. Page header: title + optional description + primary action button.
2. Content area: list, detail, or form.
3. No decorative hero sections or marketing copy inside the application.

---

## 6. Component Patterns

### States every list must implement

| State | Display |
|---|---|
| Loading | Skeleton rows (not spinner) |
| Empty | Icon + heading + description + call-to-action button |
| Error | Error message + retry button |
| Populated | Data rows |

### Run status badges

```typescript
const statusConfig = {
  queued:            { label: "Queued",      color: "text-secondary",  dot: "bg-zinc-400" },
  running:           { label: "Running",     color: "text-info",       dot: "bg-blue-400 animate-pulse" },
  awaiting_approval: { label: "Approval",    color: "text-warning",    dot: "bg-yellow-400 animate-pulse" },
  completed:         { label: "Completed",   color: "text-success",    dot: "bg-green-400" },
  failed:            { label: "Failed",      color: "text-error",      dot: "bg-red-400" },
  cancelled:         { label: "Cancelled",   color: "text-secondary",  dot: "bg-zinc-500" },
  timed_out:         { label: "Timed out",   color: "text-secondary",  dot: "bg-zinc-500" },
};
```

### Agent event feed

The live event feed on the run detail page shows structured events in a timeline:
- Each event has an icon, a short label, and a summary.
- Do not show raw model output or tool payloads.
- Group consecutive `tool.called` / `tool.result` pairs into a collapsible "Tool use" block.
- The `approval.requested` event renders an inline `ApprovalCard` with approve / reject buttons.

### Approval card

```
┌─────────────────────────────────────────┐
│  ⚠  Approval required                   │
│  ─────────────────────────────────────  │
│  The agent wants to: <action>            │
│  Context: <context>                      │
│                                          │
│  [Approve]  [Reject]                     │
└─────────────────────────────────────────┘
```

The card is rendered inline in the event feed. It is disabled (shows "Waiting for response") while the approval is pending from another session.

---

## 7. Navigation

**Sidebar items:**

- Projects (default landing)
- (future) Usage
- (future) Settings

Active item: `bg-elevated`, `text-primary`, left border `border-l-2 border-accent`.

---

## 8. Accessibility

- All interactive elements are keyboard navigable.
- Focus rings use `ring-2 ring-accent`.
- Colour is never the only signal (use icon + text, not just colour).
- ARIA labels on icon-only buttons.
- Respect `prefers-reduced-motion` — no animations when set.
- Minimum touch target: 44×44px on interactive elements.

---

## 9. Motion

Animations are minimal and purposeful.

- Skeleton loading: subtle pulse (`animate-pulse`).
- Status dot pulse for running/approval states.
- No page transition animations.
- No decorative floating particles, gradients, or parallax effects.

`prefers-reduced-motion: reduce` disables all animations.

---

## 10. Forms

- Use React Hook Form with Zod resolver.
- Validate on submit, not on every keystroke.
- Show inline error messages below each field.
- Disable the submit button while submitting.
- Show a loading spinner on the submit button, not a separate overlay.
- Never clear a form on submission error — preserve user input.
