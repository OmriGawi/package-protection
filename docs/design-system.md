---
name: Package Protection
description: An evidence file for every package. Photos mounted on grey card, box numbers as yellow evidence markers.
colors:
  bg: "#e5e4e0"
  surface: "#ffffff"
  surface-sunken: "#f3f2ef"
  thumb-bg: "#d9d7d1"
  rail: "#232528"
  rail-raised: "#33363b"
  on-rail: "#f1f1ee"
  on-rail-muted: "#b4b5b1"
  rail-line: "#ffffff1f"
  rail-mark: "#ffffff33"
  text: "#17181a"
  text-secondary: "#55585d"
  border: "#d2d0ca"
  border-soft: "#e8e6e1"
  border-field: "#8e8c86"
  marker: "#f6c500"
  on-marker: "#17181a"
  marker-quiet: "#d9d6cd"
  on-marker-quiet: "#55585d"
  focus: "#1f5fa8"
  on-accent: "#ffffff"
  red: "#b3261e"
  red-soft: "#f6dcd9"
  amber: "#8f5300"
  amber-soft: "#f7e4c6"
  purple: "#6b3fa0"
  purple-soft: "#e9dff4"
  green: "#2b6a2e"
  green-soft: "#dcebd9"
  blue: "#1f5fa8"
  blue-soft: "#dbe7f5"
  gray: "#5c5e61"
  gray-soft: "#e7e6e2"
typography:
  page-title:
    fontFamily: "Assistant, Segoe UI, Arial, sans-serif"
    fontSize: "1.8667rem"
    fontWeight: 800
    lineHeight: 1.15
    letterSpacing: "-0.01em"
  stat-number:
    fontFamily: "Assistant, Segoe UI, Arial, sans-serif"
    fontSize: "1.8rem"
    fontWeight: 800
    lineHeight: 1.15
    fontFeature: "tnum"
  dialog-title:
    fontFamily: "Assistant, Segoe UI, Arial, sans-serif"
    fontSize: "1.1333rem"
    fontWeight: 800
  mount-title:
    fontFamily: "Assistant, Segoe UI, Arial, sans-serif"
    fontSize: "1.0667rem"
    fontWeight: 800
  body:
    fontFamily: "Assistant, Segoe UI, Arial, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.45
  table:
    fontFamily: "Assistant, Segoe UI, Arial, sans-serif"
    fontSize: "0.9667rem"
    fontWeight: 400
  button:
    fontFamily: "Assistant, Segoe UI, Arial, sans-serif"
    fontSize: "0.9667rem"
    fontWeight: 800
  field-label:
    fontFamily: "Assistant, Segoe UI, Arial, sans-serif"
    fontSize: "0.9333rem"
    fontWeight: 700
  hint:
    fontFamily: "Assistant, Segoe UI, Arial, sans-serif"
    fontSize: "0.9rem"
    fontWeight: 600
  label:
    fontFamily: "Assistant, Segoe UI, Arial, sans-serif"
    fontSize: "0.8667rem"
    fontWeight: 700
  sequence-tag:
    fontFamily: "Assistant, Segoe UI, Arial, sans-serif"
    fontSize: "0.7333rem"
    fontWeight: 800
    fontFeature: "tnum"
rounded:
  mark: "2px"
  badge: "5px"
  control: "6px"
  overlay: "8px"
  pill: "999px"
spacing:
  chip-gap: "6px"
  inline-gap: "10px"
  block-gap: "14px"
  cell: "7px 18px"
  mount-pad: "22px 24px"
  page: "28px 36px 56px"
  page-phone: "18px 14px 40px"
components:
  button-primary:
    backgroundColor: "{colors.marker}"
    textColor: "{colors.on-marker}"
    typography: "{typography.button}"
    rounded: "{rounded.control}"
    padding: "0 18px"
    height: "38px"
  button-primary-disabled:
    backgroundColor: "{colors.marker-quiet}"
    textColor: "{colors.on-marker-quiet}"
  button-ink:
    backgroundColor: "{colors.text}"
    textColor: "{colors.surface}"
    rounded: "{rounded.control}"
    padding: "0 18px"
    height: "38px"
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.control}"
    padding: "0 18px"
    height: "38px"
  button-danger:
    backgroundColor: "{colors.red}"
    textColor: "{colors.on-accent}"
    rounded: "{rounded.control}"
    padding: "0 18px"
    height: "38px"
  button-small:
    padding: "0 12px"
    height: "26px"
  chip:
    textColor: "{colors.text}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    padding: "0 12px"
    height: "30px"
  chip-selected:
    backgroundColor: "{colors.text}"
    textColor: "{colors.surface}"
  badge:
    typography: "{typography.label}"
    rounded: "{rounded.badge}"
    padding: "0 9px"
    height: "24px"
  box-marker:
    backgroundColor: "{colors.marker}"
    textColor: "{colors.on-marker}"
    padding: "0 9px"
    height: "25px"
    width: "32px"
  box-marker-quiet:
    backgroundColor: "{colors.marker-quiet}"
    textColor: "{colors.on-marker-quiet}"
  box-marker-large:
    padding: "0 16px"
    height: "50px"
    width: "64px"
  field:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    rounded: "{rounded.control}"
    padding: "8px 12px"
    height: "38px"
  mount:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.control}"
    padding: "{spacing.mount-pad}"
  table-row:
    height: "40px"
    padding: "{spacing.cell}"
  table-head:
    backgroundColor: "{colors.surface-sunken}"
    textColor: "{colors.text-secondary}"
    typography: "{typography.label}"
    padding: "9px 18px"
  rail:
    backgroundColor: "{colors.rail}"
    textColor: "{colors.on-rail}"
    width: "224px"
    padding: "20px 14px 16px"
  nav-link-active:
    backgroundColor: "{colors.rail-raised}"
    textColor: "{colors.on-rail}"
    rounded: "{rounded.control}"
    padding: "9px 10px"
  dialog:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.overlay}"
    padding: "22px 24px 20px"
    width: "440px"
  toast:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.overlay}"
    padding: "14px 16px"
    width: "440px"
---

# Design System: Package Protection

This is the visual system as shipped in `frontend/src/index.css`. The product
itself (what each screen does, the status ladder, the review flow) is in
`DESIGN.md`, cited here by section. Tokens above are the light theme; the dark
values live in the same file and in `.impeccable/design.json`. When this
document and `index.css` disagree, the stylesheet is what ships and this file
is out of date.

## Overview

**Creative North Star: "The Evidence File"**

Every package is an evidence file. Its pre-ship and on-arrival photos are
mounted as two white boards on grey card. Its box number is a yellow evidence
tent wherever it appears: in a table row, on a draft list, and large beside the
box being photographed now so the employee can copy it onto the carton. The
app's one dark field is the graphite rail on the right, where the page starts
reading in RTL. Everything else is ink on card and mount.

The system refuses the category default for internal tools: white SaaS cards
on white, a navy pill button, a hero logo over a table. The yellow is a marker
that sets one thing apart, not a brand wash. Status is carried by hue, never by
the marker. Density comes from the work, which is triage: a 20-row page fits on
a laptop screen.

Dark mode is the darkroom: near-black ground, graphite mounts, the hues raised
until they clear AA, and the same marker yellow. The marker is the one thing
that should look the same under any light.

**Key Characteristics:**
- Grey card ground, white mounts with hairline borders and 6px corners.
- One yellow, reserved for box numbers, the rail's current page and the primary action.
- Status as a dot plus a tinted label in six hues, AA in both themes.
- One self-hosted family (Assistant) in weights 400 to 800, tabular figures for every number.
- Fixed 40px table rows on desktop; two-line restacked items on phone.
- One signature motion: on-arrival photos develop from grey to colour when a verdict lands.

## Colors

A warm grey-and-graphite neutral field with one yellow marker and six status hues, every one a token.

### Primary
- **Evidence Marker Yellow** (`--marker`, #f6c500; the same in both themes): box-number tents (`.marker`), the lit square of the rail's current page (`.nav-link-mark`), each screen's primary action (`.btn-primary`), text selection and the focused skip link. Ink (`--on-marker`, #17181a) sits on it.
- **Quiet Marker** (`--marker-quiet`, #d9d6cd light / #3a3c40 dark, with `--on-marker-quiet`): a resolved package's box number, and a primary action that cannot run yet.

### Status hues
Each hue pairs with a `-soft` wash and is applied only through a `.tone-*` class, which sets `--tone` and `--tone-soft`. Tone names come from `lib/display.ts`.
- **Opened Red** (`--red`, #b3261e): a package the check found opened (נפתחה, חבילה נפתחה); the destructive confirm button; form errors.
- **Inconclusive Amber-Brown** (`--amber`, #8f5300): דורש בדיקה.
- **Failed-Call Purple** (`--purple`, #6b3fa0): שגיאה בבדיקה, and the retry action on such a row.
- **Intact Green** (`--green`, #2b6a2e): תקינה, הושלם, the toast's check and the new-row flash.
- **Running Blue** (`--blue`, #1f5fa8): a check running now (מבצע בדיקה…), and nothing else.
- **Waiting Grey** (`--gray`, #5c5e61): ממתין and ממתין לתמונות קבלה.

### Neutral
- **Grey Card** (`--bg`, #e5e4e0): the page ground, and the ground of the evidence panel under an opened package row.
- **Mount White** (`--surface`, #ffffff): tables, forms, photo boards, the review panel, dialogs, toasts.
- **Recessed Mount** (`--surface-sunken`, #f3f2ef): table header strip, an expanded row, the dropzone.
- **Photo Mat Grey** (`--thumb-bg`, #d9d7d1): behind a photo that has not loaded.
- **Graphite Rail** (`--rail`, #232528; `--rail-raised` #33363b for hover and the current page), with `--on-rail` and `--on-rail-muted` text; `--rail-line` for the hairlines that close the brand and the foot, `--rail-mark` for a destination's unlit mark.
- **Ink** (`--text`, #17181a) and **Secondary Ink** (`--text-secondary`, #55585d).
- **Hairlines**: `--border` (#d2d0ca) around mounts, `--border-soft` (#e8e6e1) between rows, `--border-field` (#8e8c86) on anything you type into, heavy enough to clear 3:1.
- **Pointer tints**: `--tint-hover`, `--tint`, `--tint-strong`, `--tint-pulse`, ink at rising alpha (white in dark).
- **Focus Blue** (`--focus`, #1f5fa8 light / #7cb4f5 dark).

### Named Rules
**The Marker Is Not a Status Rule.** Yellow marks box numbers, the rail's current page and each screen's one primary action. It never marks a status, so nobody can read it as one. A disabled primary goes to `--marker-quiet`, never to a faded yellow, which over the dark ground mixes to olive-brown, the inconclusive family.

**The Failed Call Is Not Tampering Rule.** A failed check is purple, not red. Awaiting receipt is grey, because waiting is the normal state of a delivery in transit. Blue is only for a check running now.

**The Token-Only Rule.** Every color comes from the token blocks in `index.css`. The two dark blocks (system preference and `[data-theme="dark"]`) stay identical, and every light token has a dark counterpart. `index.css.test.ts` enforces both, plus AA (4.5:1) for each hue on its soft wash, on a mount, on the grey card and under `--on-accent`; text and rail text on every ground; both marker pairings; and 3:1 for the focus ring and a field's edge. The logo's own colors are the one deliberate exception (`Logo.tsx`).

## Typography

**Font:** Assistant, self-hosted as two variable woff2 files (Hebrew and Latin subsets, weight axis 400 to 800, `font-display: swap`, OFL in `assets/fonts/OFL.txt`), falling back to Segoe UI and Arial. One family for everything: a plain, upright Hebrew sans that reads well at table sizes and holds up at 800 for titles.

The root size is fixed at 15px (15.5px at 760px and below), not fluid: people read this at a desk at one DPI. Every number lines up in columns: `.tabular`, `.marker`, `.stat-num` and `.thumb-seq` all set `tabular-nums`. Paragraphs use `text-wrap: pretty`.

### Hierarchy
- **Page title** (800, 1.8667rem / 28px, line-height 1.15, -0.01em; 1.6rem on phone): one h1 per screen.
- **Stat number** (800, 1.8rem, tabular): the dashboard counts.
- **Dialog title** (800, 1.1333rem); **Mount title** and **Toast title** (800, 1.0667rem).
- **Board / Review title** (800, 0.9667rem): the heads of the photo boards and the review panel.
- **Body** (400, 1rem / 15px, line-height 1.45).
- **Table text** (400, 0.9667rem), with `.cell-strong` at 800 for the identifying column.
- **Button** (800, 0.9667rem; 0.8667rem small).
- **Field label** (700, 0.9333rem); **Hint and status lines** (600, 0.9rem).
- **Label** (700, 0.8667rem): badges, chips, table headers, the rail's sub-lines, board meta.
- **Sequence tag** (800, 0.7333rem, tabular): a photo's number on its mat.

### Named Rules
**The Heavy Ink Rule.** Hierarchy comes from weight within one family: 800 for anything that names or acts, 700 for labels, 600 for hints, 400 for body. There is no second display face.

## Layout

A two-column shell (`grid-template-columns: 224px minmax(0, 1fr)`): the rail first in DOM order, so in RTL it sits on the right, sticky at full height. The page column is capped at 1240px with 28px 36px 56px padding.

Each screen opens with a `.page-head` (h1 at the start, its one companion at the end, aligned to the bottom edge, 18px below), then an optional `.toolbar` (search and chips, 14px below), then mounts.

- **Spacing rhythm** (observed, not custom properties): 6px between chips and inside badges, 8 to 10px inline gaps, 12 to 14px between stacked blocks and board columns, 18px cell padding inline, 22px 24px inside a padded mount.
- **Tables:** a fixed 40px row (`.row { height: 40px }`, cells 7px 18px), so a 20-row page is roughly 800px (DESIGN.md §4.3, §4.4, §11 2026-09-20). The small button (26px) fits inside a row, so a row with an action is no taller than one without.
- **Dashboard stats:** five equal columns, 10px gap; three at 900px and below; on phone a sideways scroll-snap strip with each tile at 42%.
- **Create delivery:** a 360px details column beside the packages column; one column at 900px and below.
- **Photo boards:** pre-ship and on-arrival side by side in two equal columns (one column at 900px and below). Inside a board the grid takes `--photo-columns` from `photoColumns()` in `lib/display.ts`: at most four per row, rows balanced so a set never ends on a lone photo (five sit three and two). The boards never claim photo N matches photo N, because how the tamper API pairs photos is open (DESIGN.md §9).

### Breakpoints
- **900px:** stats to three columns, create grid and photo boards to one column.
- **760px (phone):** root to 15.5px; the rail becomes a sticky top bar (brand and theme switch on one line, the two destinations as a segmented pair below, sub-line and tagline hidden); page padding 18px 14px 40px; search full width; chips scroll on one line; the review form stacks; submit buttons go full width.
- **Phone tables:** a `.data.stack` table drops its visual header (kept for assistive tech) and each `.row` becomes a two-line grid item placed by cell role class: `c-lead` (the marker) spans both lines at the start, `c-title` and `c-action` on line one, `c-meta` and `c-status` on line two, `c-hide` removed. Row height goes to auto with 11px 14px padding.

### Named Rules
**The Title Row Belongs to the Page's Action Rule.** On the employee list the title row holds the primary action (משלוח חדש) and search sits in the toolbar with the filter chips. On the dashboard, which has no page-level action, search takes the title row opposite the h1. The placement differs on purpose.

**The Toast Stays Clear Rule.** The toast is pinned to the physical bottom-left (24px; 16px 12px on phone), opposite where RTL content starts and clear of the list's משלוח חדש.

## Elevation & Depth

Mostly flat, with tonal layering: grey card, white mount, recessed strip. Depth means "this is mounted" or "this floats over everything", and nothing in between.

### Shadow Vocabulary
- **Card** (`--shadow-card`: `0 1px 0 rgba(23, 24, 26, 0.06)`; `0 1px 0 rgba(0, 0, 0, 0.4)` dark): a mount's bottom edge, on `.mount` and `.stat`.
- **Raised** (`--shadow-raised`: `0 10px 30px rgba(23, 24, 26, 0.18), 0 2px 6px rgba(23, 24, 26, 0.1)`; darker in dark): the dialog and the toast only.
- **Scrim** (`--scrim`: `rgba(23, 24, 26, 0.55)`, 0.7 black in dark): behind the dialog, and the round remove button on a picked photo.
- **Pressed** (`--shadow-pressed`: `0 1px 2px rgba(23, 24, 26, 0.18)`; `rgba(0, 0, 0, 0.5)` dark): the selected half of a segmented control, lifted off its track.
- **Pressed ring** (`inset 0 0 0 1px var(--text)` with an ink border): a pressed stat and the draft being edited. An ink ring, not a fill, because the number is the content.

### Named Rules
**The Two Heights Rule.** A surface is either mounted (hairline plus 1px card shadow) or floating (raised shadow over a scrim, or pinned like the toast). Do not add a third height.

## Shapes

- **Control corners (6px):** mounts, buttons, fields, chips, boards, the review panel, nav links, alerts, dropzone.
- **Overlay corners (8px):** dialog, toast, the segmented frame.
- **Badge corners (5px).**
- **Mark squares (2px):** the rail's nav mark and a stat label's tone square.
- **Round:** badge dots (7px), spinner, the photo flag and remove buttons, the toast icon. Skeleton bars are fully rounded (999px).
- **The evidence tent:** `.marker` is clipped to a trapezoid (`clip-path: polygon(14% 0, 86% 0, 100% 100%, 0 100%)`), the shape of a numbered evidence marker.
- **The photo mount:** a 4px white mat (`border: 4px solid var(--surface)`) inside a 1px hairline outline, square aspect, the sequence tag as a solid ink block in the top-right corner.
- **The scale bar:** a 120px by 6px black-and-white repeating strip laid under a set of photos, decoration only (hidden from assistive tech).
- **Borders:** 1px everywhere; the dropzone is 1.5px dashed `--border-field`.

## Components

### Buttons
Heavy-label rectangles, 38px tall, 0 18px padding, 6px corners, weight 800. Small: 26px, 0 12px. Disabled: `not-allowed`, opacity 0.4.
- **Primary** (`.btn-primary`): marker yellow, ink label. The screen's primary action: משלוח חדש on the list, the submit on create, the send in the receive panel, and on the dashboard, which has no page-level action, the row-level סקירה (small). Hover `brightness(0.94)`. Disabled turns to `--marker-quiet` with `--on-marker-quiet` at 0.7, never faded yellow.
- **Ink** (`.btn-ink`): ink fill, surface label, for a strong action that is not the screen's primary (save package on the create screen). Hover `brightness(1.25)`.
- **Secondary** (`.btn-secondary`): surface fill, `--border-field` edge, hover `--tint`. Pager buttons, upload actions, dialog cancel.
- **Danger** (`.btn-danger`): `--red` fill, `--on-accent` label. Only the destructive confirm in the dialog.
- **Tone** (`.btn-tone .tone-*`): surface fill, outlined and labelled in a status hue, hover to its soft wash. A decision that sets that status: confirmed intact (green), confirmed opened (red), retry a failed check (purple).
- **Quiet** (`.btn-quiet`) and **Icon** (`.icon-btn`, 32px square): no fill, secondary ink, `--tint` on hover.

### Status badges
A dot and a tinted label (`.badge.tone-*`): 24px tall, 0 9px, 5px corners, label type, a 7px `currentColor` dot, text in `--tone` on `--tone-soft`. `StatusBadge` takes text and tone from `lib/display.ts`. `CheckingBadge` is blue with a 12px spinner in place of the dot (`.is-busy`). Badges keep full strength on resolved rows: a fade would take them under AA.

### Box markers
`BoxMarker`: the evidence tent, 25px tall, min 32px wide, 800 weight tabular figure. **Quiet** (`.is-quiet`) once nothing is left to decide (`isResolved()`: reviewed by a manager, or intact). **Large** (`.marker-lg`, 50px by 64px, 1.6rem) for the next box number on the create screen.

### Chips and segmented control
- **Chips** (`.chip`): 30px, 0 12px, 6px corners, label type on `--tint-strong`; hover `--tint-pulse`; selected (read off `aria-pressed`) inverts to ink fill and surface text. Order follows the priority ladder, worst first.
- **Segmented** (`.segmented`): a `--tint-strong` frame with 3px padding and 8px corners; buttons 34px, 0 22px, 800 weight; the pressed one is a surface pill with a small shadow. Export / Import on the create screen, and the rail's destinations on phone.

### Fields
`.field`: 38px, 8px 12px, `--border-field` edge, 6px corners, surface fill. Focus: 2px `--focus` outline at offset 0 and a focus-coloured border. Placeholder in secondary ink at 0.8. Labels above in field-label type, 8px gap. `SearchField` is a 300px field (full width on phone) with a magnifier at the inline start in `--icon-muted`, click-through. The reference field puts its status icon at the left, because the reference is typed left to right.

### Mounts and stats
`.mount`: surface, 1px border, 6px corners, card shadow; `.mount-pad` 22px 24px (18px 16px on phone). `.stat` is a mount that is also a filter button: label row with a 9px tone square, a 1.8rem tabular number; hover darkens the border to `--border-field`; pressed draws the ink ring.

### Tables
`.data` inside a `.table-mount` that clips and a `.table-scroll` that scrolls sideways. Header strip on `--surface-sunken` in label type. Rows 40px, `--border-soft` between them, `--tint-hover` on hover. The real control in a clickable row is a `.row-link` that inherits the cell's type and underlines on hover. A resolved row (`.is-resolved`) steps back to secondary ink with a quiet marker. An expanded package row (read off `aria-expanded`) goes to `--surface-sunken` and its chevron turns toward the panel. A just-created delivery's row flashes `--green-soft` and decays over 6s. Loading shows `TableSkeleton` bars pulsing between two tints: the table's shape says rows are coming, where an empty table says there are none.

### Evidence panel (signature)
Under an opened package row: the grey card again (16px 18px 18px), with the pre-ship and on-arrival boards mounted on it (white, 12px 14px 14px, 6px corners), each headed by title and meta, holding balanced photo grids of mounted thumbnails and a scale bar. The manager's review panel sits directly beneath the photos it is about, with tone buttons for the decision; the recorded note becomes a permanent line there.

**The develop.** When a check resolves while the page is open, the panel opens and the on-arrival board takes `.is-developing`. Each photo rests at `grayscale(1) contrast(0.7) brightness(1.25)` until its pixels load (`data-loaded`), then develops to full colour over 1.1s on `cubic-bezier(0.16, 1, 0.3, 1)`. It runs once, on that panel. A slow network delays the effect instead of spending it on an empty mat.

### Uploads
`PhotoPicker`: a dropzone (1.5px dashed `--border-field`, `--surface-sunken`, centred title and sub-line; hover to ink border and `--tint`; focus-within draws the focus ring; disabled at 0.5) above a 76px-minimum thumbnail grid. Picked photos carry a round validity flag in their tone and a round scrim remove button.

### Navigation: the rail
`AppHeader`: graphite, 224px, on the right. Brand (logo, name at 800, Hebrew sub-line muted) above a hairline; two nav links (9px 10px, 700, muted, an 8px square mark); the current page is raised with its mark lit yellow. The current destination comes from `currentDestination()` in `lib/navigation.ts`: a delivery opened from the dashboard (`from=dashboard`) lights לוח בקרה, not המשלוחים שלי. Foot: tagline and the 34px theme toggle. On phone it becomes the top bar described under Layout.

### Overlays
- **ConfirmDialog**: centred on the scrim, 440px max, 22px 24px 20px, 8px corners, raised shadow; enters with a 0.14s fade (scrim) and a 0.18s 8px rise (dialog). Replaced `window.confirm`; its confirm button names the action.
- **Toast**: 440px max, bottom-left, surface with border and raised shadow, a round green check icon, title and detail; rises in over 0.2s.

### Motion
Short and decorative: 0.12 to 0.18s colour and background transitions, a 0.18s chevron turn and the 1.1s develop on `cubic-bezier(0.16, 1, 0.3, 1)`, a 0.7s spinner, a 1.3s skeleton pulse, the 6s row flash. Under `prefers-reduced-motion` every animation except the spinner is off (the spinner slows to 2.4s), and the develop's grey rest is removed too, so photos simply show.

## Do's and Don'ts

### Do:
- **Do** use `--marker` (#f6c500) only for box-number tents, the rail's current page and the screen's primary action (`.btn-primary`).
- **Do** show every status as a `.badge` with a `.tone-*` class, its colors taken from `lib/display.ts`, never a literal.
- **Do** make a failed check purple, awaiting receipt grey, and keep blue for a check running now.
- **Do** quiet a resolved package's marker (`.is-quiet`) and step its dashboard row back to `--text-secondary`, leaving the badge at full strength.
- **Do** keep table rows at 40px on desktop and give every cell a role class (`c-lead`, `c-title`, `c-meta`, `c-status`, `c-action`, `c-hide`) so it restacks on phone.
- **Do** lay photo grids out with `photoColumns()`: at most four per row, no lone last photo.
- **Do** add any new color to all three token blocks and keep `index.css.test.ts` green: 4.5:1 for text, 3:1 for focus and field edges.
- **Do** write styles in `index.css` with plain CSS and self-hosted assets. The app runs on a company network that may not reach a CDN.
- **Do** read selected and expanded states off `aria-pressed`, `aria-expanded` and `aria-current`, so the look cannot disagree with what a screen reader is told.

### Don't:
- **Don't** use the marker yellow, or a faded yellow, for a status or a disabled primary. A disabled primary is `--marker-quiet`.
- **Don't** colour a failed check red: a failed call is not evidence of tampering.
- **Don't** imply that photo N on the pre-ship board matches photo N on the on-arrival board (DESIGN.md §9).
- **Don't** fade a badge to show a resolved row; it would fall under AA.
- **Don't** add a CSS framework, utility layer or webfont CDN, or a second type family.
- **Don't** add a third elevation; a surface is mounted or floating.
- **Don't** replay the develop, run it on the pre-ship board, or start it before an image has loaded, and never show it under reduced motion.
- **Don't** put the toast at the top or at the inline start, where it covers the list's משלוח חדש.
