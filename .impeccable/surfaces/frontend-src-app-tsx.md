---
version: 1
slug: "frontend-src-app-tsx"
primary_target: "frontend/src/App.tsx"
related_targets: ["frontend/src/pages/DashboardPage.tsx","frontend/src/pages/DeliveryPackagesPage.tsx","frontend/src/pages/DeliveriesPage.tsx","frontend/src/pages/CreateDeliveryPage.tsx"]
---

# Surface brief: Package Protection app (all four screens)

Mode: Operate. Scope: full frontend redesign of `/deliveries`, `/deliveries/new`, `/deliveries/:id`, `/dashboard` and the shared shell; behavior, copy, URLs and API unchanged (PRODUCT.md, DESIGN.md §4). Audience: Employees (create, receive) and Inventory Managers (triage, review). Job: find the worst package first and decide on it from its photos. Constraints: RTL Hebrew, internal network (self-hosted font, no CDN), AA contrast in light and dark, phone layout for every screen, no new npm dependency. Visual system recorded in `docs/design-system.md` (DESIGN.md is the product doc).

## Direction contract

- **THESIS:** Every package is an evidence file: its pre-ship and on-arrival photos are mounted as two boards on grey card, and its box number is a yellow evidence marker wherever it appears. It refuses the category default of white SaaS cards, a navy pill and a hero logo over a table.
- **OWN-WORLD:** Graphite rail (#232528) carrying the brand and navigation; light grey-card ground (#e5e4e0); white mounts with hairline borders and 6px corners; ink #17181a. Marker yellow (#f6c500) is reserved for the box-number tents, the selected state of the rail and the primary action, never for a status. Status is a dot plus a tinted label: red opened, amber-brown inconclusive, purple failed call, green intact, grey pending, blue in progress. Assistant, self-hosted, one family, tabular figures. Dark mode is the darkroom: near-black ground, graphite mounts, the same marker yellow.
- **STORY:** A manager lands on the dashboard, reads the worst-first queue by its yellow markers, opens a package and sees both photo boards with the verdict and the review form directly beneath; the note becomes a permanent line under the photos. An employee assembles a delivery on one page, with the next box number shown as a large marker to copy onto the carton, and receives photos inline on the package row.
- **FIRST VIEWPORT:** Dashboard at 1280-1440: graphite rail on the right (224px: logo with the Hebrew product name, המשלוחים שלי, לוח בקרה, theme switch at the foot). Main on grey card: h1 לוח בקרה with search opposite; five stat mounts as filter buttons (pressed: 2px ink ring); filter chips; the table mount with the marker column first, 40px rows, a yellow סקירה action at the row end; pager. Phone: graphite top bar, two-item segmented nav, stat mounts scrolling sideways, rows restacked as list items led by the marker. Signature interaction: when a check resolves, the on-arrival board develops in place (desaturated to full colour) as the panel opens.
- **FORM:** Grounded candidate 1 of 7, the IMPECCABLE'S PICK card, chosen by the captain over the assigned candidate 7 (road signs); seed:e85c0afc7fb4218f.
- **FINISH:** "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"

## Open decisions

- How the tamper API pairs photos is unknown (DESIGN.md §9), so the two boards sit side by side without claiming photo N matches photo N.
