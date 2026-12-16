# Product

<!-- impeccable:product-schema 1 -->

`DESIGN.md` at the repository root is this product's design doc: what is being
built, why, and the decision history. Its section numbers are referenced from
the code. This file is a short summary of the product facts that visual design
work has to keep. Where the two disagree, `DESIGN.md` is right.

Every fact below comes from the repository (`DESIGN.md`, `docs/`, the code).
It was not confirmed in an interview, because this file was written by an
unattended run. Facts marked *(inferred)* are readings of the evidence, not
statements found in it.

## Platform

web

## Users

- **Employee.** Assembles a delivery before it ships: picks Export or Import,
  types the ERP shipment or PO number, then photographs each box (4 or more
  photos) and writes the app-assigned number on the carton in marker. Later, at
  receiving, uploads 4 or more photos of each box that arrived. Today the
  receiving photos are often taken on a personal phone at the dock and passed
  by WhatsApp to whoever can reach a machine on the internal network (§4.2).
- **Inventory Manager.** Triages every package across every delivery. Sends
  someone to physically inspect packages the check marked opened or
  inconclusive, then records what that inspection found: a required note, and
  "confirmed intact" or "confirmed opened" (§4.4).

Both roles are reachable by anyone for now. There is no login (§6).

## Product Purpose

Decide whether a package was opened in transit. The app compares photos taken
before shipping with photos taken on arrival, using a third-party
tamper-detection API. Success means an opened or doubtful package is noticed
at once, the photos behind the verdict are one click away, and a human's
physical-check result is kept permanently next to those photos.

## Positioning

The product is the before-and-after comparison of one physical box. Each
package carries two photo sets, pre-ship and post-receive, plus a verdict made
from them. Every screen exists to collect those sets, show the verdict, or
send a person to the evidence. *(inferred)* A generic shipment tracker has
neither the paired photos nor the verdict.

## Operating Context

- Used on the company's internal network. Deployed to VMware Tanzu through the
  company's CI/CD, so a new dependency needs approval (`AGENTS.md`).
- Desktop browsers at a desk. Phone-sized screens at the dock *(inferred from
  §4.2: photos are taken on phones, and receiving is moving towards the dock)*.
- Hebrew, right to left. ERP references (`SHP-5125`, `PO-88291`) are Latin text
  and stay left to right inside RTL rows.
- Lists grow large. The dashboard is designed for 1,700+ packages and the
  deliveries list was tested at about 500 rows (§4.3, §4.4).

## Capabilities and Constraints

- Four screens: My Deliveries (`/deliveries`), Create Delivery
  (`/deliveries/new`), a delivery's packages with receiving, verdicts, photos
  and manager review (`/deliveries/:id`), and the manager dashboard
  (`/dashboard`).
- A delivery shows one status, the most urgent thing that is true of it, in
  this order: חבילה נפתחה › שגיאה בבדיקה › דורש בדיקה › ממתין לתמונות קבלה ›
  הושלם (§4.3).
- A package moves SHIPPED → CHECKING ("מבצע בדיקה…") → RECEIVED with a verdict
  of תקינה, נפתחה or דורש בדיקה. CHECKING can instead end in CHECK_FAILED,
  where the only action is a retry (§3, §4.2). A failed check is a broken call,
  not evidence of tampering: purple, never red.
- The internal number (`#1042`) and the ERP reference (`SHP-…`/`PO-…`) look
  deliberately different so nobody mistakes one for the other (§3, §4.3).
- Package numbers are assigned by the app and never reused (§3).
- Accepted photo formats are JPEG, PNG, WebP and GIF. SVG and HEIC are
  rejected (§3).
- Search, filters and page number live in the URL. The dashboard is always
  ordered by priority: unreviewed opened, then failed checks, then unreviewed
  inconclusive, then pending, then resolved (§4.4).
- Light and dark themes plus a "system" default, every color a token, and AA
  contrast enforced by `index.css.test.ts`.
- Not decided yet: the real tamper API, the storage service, the ERP view and
  auth (§9).

## Brand Commitments

- Name: Package Protection, Hebrew title "מערכת להגנה על אריזות", tagline
  "אבטחת אריזות מקצה לקצה".
- Logo: the shield-and-box mark in `frontend/src/components/Logo.tsx` (§11,
  2026-09-04). No other identity commitments are recorded.
- Voice: plain Hebrew addressed to one person. Buttons name their action
  ("מחיקת התמונות", not "אישור"). Errors say what failed.

## Evidence on Hand

- Seed and mock data only. Seeded packages show generated placeholder photos
  labelled "תמונה 1", "תמונה 2" and so on (§4.2). There are no real package
  photos, customers, metrics or testimonials, so none should be invented.

## Product Principles

1. **Worst first.** Every list surfaces what needs action before what is fine.
   One status per row, never two to combine in your head.
2. **The evidence sits next to the verdict.** A verdict, or a decision about
   one, never appears away from the photos it is based on.
3. **Never lose work.** Picked photos are protected by the submit guards and
   the discard dialog. Physical boxes cannot be re-photographed for free.
4. **Honest states.** Loading is not empty, a failed call is not a verdict, and
   a mock is labelled as a mock.

## Accessibility & Inclusion

- WCAG AA contrast for text and status colors in both themes, enforced by a
  test.
- Full keyboard path: a skip link, real links and buttons inside clickable rows,
  focus rings, a focus-trapped dialog, and live regions for filter results.
- `prefers-reduced-motion` turns decorative motion off.
