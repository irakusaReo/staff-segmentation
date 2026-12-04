# CX Intranet · Staff Segmentation: WFM Analyst and Admin screens

High-fidelity static HTML/CSS for the **WFM Analyst** and **Admin** experience of the Staff Segmentation portal, built on **DIRA PRO**, Safaricom's design system. It reuses the DIRA PRO tokens, components and app shell from the Overtime tool (`irakusaReo/Overtime-Tool-Project`, PR 9): collapsible sidebar, full-width layout and the same accessibility conventions. Pages are static so they import cleanly into Figma with html.to.design.

Open `index.html` for a gallery of every page (124 in total, including loading, empty, error and validation states), `design-system.html` for the tokens and components, and `docs/journey-map.html` for the journey map that lays the screens out for Figma.

## What's here

| Path | Purpose |
|---|---|
| `css/tokens.css`, `fonts.css`, `components.css`, `layout.css`, `responsive.css` | Copied unchanged from the Overtime tool: DIRA PRO tokens, BEM components, app shell, breakpoints |
| `css/segmentation.css` | Components added for this portal: KPI tiles, filter panel, bar and donut charts, bulk action bar, profile header, history swimlanes and timeline, side drawer, reshuffle suggestions, permission matrix, org tree |
| `pages/wfm/*.html` | WFM Analyst screens |
| `pages/admin/*.html` | Admin screens (the shared screens plus Approvals, Users & access, Reference data, Audit log) |
| `pages/login.html` | Safaricom SSO sign-in |
| `design-system.html` | DIRA PRO tokens and every component used here, rendered by the same helpers as the screens. Import it as the Figma `01 · Design system` page |
| `docs/wfm-admin-customer-journeys.md` | Journey breakdown for the Figma file: page structure, frame naming, and for each journey its goal, trigger, rule, happy path, branches and the frame to import |
| `docs/journey-map.html` | Visual journey map: change lifecycle, all journeys at a glance, and each journey's flow with its frames. Self-contained page |
| `reference/` | Source material: the Staff Segmentation draft and WF Persona (`.docx`, plus `.txt` copies made with pandoc so they can be searched and diffed) and the MVP screenshots in `reference/mvp-screenshots/` |
| `figma/` | HTML-to-Figma import: `export.js` renders every page with Chromium and writes `figma/plugin/code.js`, a Figma plugin that builds the file (components, journeys, editable text, auto layout). See `figma/plugin/README.md` |
| `tools/` | Python helpers that write the HTML: `python3 tools/build.py` (test data, screens, gallery and design system). The committed HTML needs no build step. |
| `tools/gen_data.py`, `data/staff-segmentation.json`, `js/data.js` | Test dataset in the shape of the Staff Segmentation workbook (Customer Experience, TL's Data), generated with a fixed seed so it is the same on every build |
| `js/views.js` | Renders the dashboard (7 tabs), Workforce inventory, Reports and Movements from `js/data.js`, with working filters, paging and CSV/Excel/PDF export |

**Font:** Proxima Nova first, falling back to Inter, exactly as in the Overtime tool. Licensed woff2 files go in `assets/fonts/` (see the README there).

## Information architecture

The MVP had three nav items and seven dashboard tabs. This version groups the work by what the analyst is doing, following the WFM persona journey:

| WFM Analyst | Admin | Journey stage it serves |
|---|---|---|
| Dashboard | Dashboard | 2 · Workforce dashboard |
| Workforce inventory (with bulk select) | Workforce inventory | 3 · Inventory search, 4 · Segmentation, 7 · Bulk operations |
| Staff profile (from the inventory) | Staff profile | 5 · Profile review, 6 · History |
| Movements | Movements | 6 · Movement tracking, rotations |
| Reshuffle planner | Reshuffle planner | 7 · Reshuffle planning (draft Journey 8) |
| Reports | Reports | 8 · Reporting |
| My change requests | Approvals | 9 · Approval & governance |
| | Users & access | Stage 2 · RBAC |
| | Reference data | Skills catalogue, teams, areas, centres, bands, balancing rules |
| | Audit log | 9 · Auditability |

### Role-based access

- Navigation is defined per role in `tools/shell.py` (`ROLE_NAV`). The other four roles (HR, BP Lead, Unit Lead, Team Lead) slot in by adding an entry; they reuse the shared screens with a narrower data scope.
- **Users & access → Roles and permissions** (`pages/admin/access--roles.html`) sets out all six roles now, with the four not yet designed marked *Planned*. The matrix lives in `tools/data.py` (`PERMISSIONS`).
- **WFM Analyst** changes go to approval: buttons read *Submit for approval*, and the analyst follows them in *My change requests*.
- **Admin** changes apply directly (draft: "Super User · Full administration") and are recorded in the audit log and the person's history. Admin approves analysts' changes in *Approvals*.

## UI decisions (compared with the MVP)

1. **Less on screen at once.** 6 KPI tiles instead of 7, each with one supporting line and a link to its detail. The dashboard filter bar shows 3 filters; the other 10 open on demand, and applied filters show as removable chips.
2. **Dashboard tabs:** 6 instead of 7. *Workforce Deployment* folds into Overview (availability, status). Every chart is single-colour green or a two-tone green, with values printed beside each bar, so nothing depends on colour alone and the MVP's rainbow palette is gone.
3. **"Needs your attention"** on the Overview turns the dashboard into a work queue: pending approvals, rotations ending, returns from leave and incomplete profiles.
4. **Inventory table:** 7 columns instead of 11. PIP, ENT and email move to the profile; filters still cover them. Selecting rows brings up a bulk action bar, which replaces the separate Bulk Operations Hub.
5. **Profile is a full page, not a modal,** with a summary header (status, PLWD, key facts) and 4 tabs. Accessibility details are marked sensitive.
6. **History** shows monthly snapshots as swimlanes (role, team, team leader, core skill, status), with changed cells highlighted, above the movement log. This answers the draft's Journey 6 requirement for role, team leader, skill and status history.
7. **Reshuffle planner** opens from the bulk-action bar after staff are ticked in Workforce inventory (it is not in the sidebar). It suggests team leaders using capacity, previous reporting lines (avoids returning someone to a former team leader), skills and accessibility. The analyst picks; nothing is automatic.
8. **Approvals** show the change as old → new, its impact on headcounts and team sizes, and any rule it breaks, before the Admin decides.
9. **Forms open in a side drawer** (register staff, edit profile, review, invite) so the list stays in context; short confirmations use DIRA modals and toasts.
10. **States:** loading, no results, filtered, selected, submitted and approved states are drawn for the main flows.

**Accessibility:** skip link, landmarks, `aria-current` on nav and tabs, labelled icon buttons, visible focus rings, status shown as icon + text, charts with text values and `role="img"` labels, layouts from 360px up. The DIRA primary green with white text is about 2.9:1, below WCAG AA for small text; this follows the design system, as noted in the Overtime tool.

## Test data and assumptions (please confirm)

- **Dataset:** `tools/gen_data.py` writes 534 staff (518 current, 16 exits) across TCC, JCC, ECC and SCC, 100+ per centre, with every column of the *Customer Experience* sheet (Staff ID such as EK10408, current and ranking team lead, previous lead, gender, role, core and secondary skill, start date, FTE/FTC, call centre, WFO/WFH, device, connection, comments, status, Special/PLWD, username, family, unit lead, BP lead, functional area, PIP, RSO/CCD, general role, location, town, region). *TL's Data* has 33 team leaders with station, segment, number of agents, ops manager and gender. Roles, skills, segments, connections and devices use the lists from the current tool.
- **History:** about 300 movements from 01 Jun to 01 Dec 2026 (team leader changes, leave and returns, work mode, secondary skills, contract conversions, PIP, centre transfers, joiners and exits). The dashboard and reports rebuild any month from Jun to Dec 2026 by rolling each person's record back through its history.
- **"Today"** in the data is 01 Dec 2026, the sprint start.
- Towns and regions per centre are assumptions: TCC and JCC Nairobi area, ECC Eldoret area, SCC Kisumu area.
- Every staff member has a profile: `profile.html?id=EK…` (all four tabs). Without an id it shows Jane Amina Mutua (EK10408).
- The dashboard is live (today only). Past months are in Reports.
- Skill gaps compare agents available today with a staffing plan per core skill and call centre (`required` in the dataset, a test assumption).
- The signed-in WFM Analyst is Fatma Omar Alwi. The Admin, Kevin Mutai, is a placeholder.
- Admin is the approver for now. The matrix also lets Unit Leads approve, so approval can move to them later.
- Balancing rules (15 agents per team leader on the dashboard, avoid a previous team leader within 24 months, keep core skills covered, respect PLWD needs) are examples to be agreed with WFM.

## Screen inventory

| Group | Screen | File | Notes |
|---|---|---|---|
| Shared | Sign in | `pages/login.html` | Safaricom SSO |
| WFM Analyst | Dashboard · Overview | `pages/wfm/dashboard.html` | Tab |
| WFM Analyst | Dashboard · Segmentation | `pages/wfm/dashboard--segmentation.html` | Tab |
| WFM Analyst | Dashboard · Skills & gaps | `pages/wfm/dashboard--skills.html` | Tab |
| WFM Analyst | Skills & gaps · Find staff | `pages/wfm/dashboard--skills-find.html` | Also `--selected`, `--confirm`, `--done` |
| WFM Analyst | Dashboard · Movements | `pages/wfm/dashboard--movements.html` | Tab |
| WFM Analyst | Dashboard · Org & locations | `pages/wfm/dashboard--org.html` | Tab |
| WFM Analyst | Dashboard · Devices & connectivity | `pages/wfm/dashboard--devices.html` | Tab |
| WFM Analyst | Dashboard · Team leaders (TL's Data) | `pages/wfm/dashboard--team-leaders.html` | Tab |
| WFM Analyst | Dashboard · Filters open | `pages/wfm/dashboard--filters.html` | All filters shown |
| WFM Analyst | Dashboard · Filtered | `pages/wfm/dashboard--filtered.html` | Digital Care, Active |
| WFM Analyst | Dashboard · Loading | `pages/wfm/dashboard--loading.html` | Skeletons |
| WFM Analyst | Inventory | `pages/wfm/inventory.html` | Staff directory |
| WFM Analyst | Inventory · Filters | `pages/wfm/inventory--filters.html` | Inventory's own filter panel, PIP set |
| WFM Analyst | Inventory · Filtered | `pages/wfm/inventory--filtered.html` | Digital Care, Available |
| WFM Analyst | Inventory · No results | `pages/wfm/inventory--no-results.html` | Search finds nobody |
| WFM Analyst | Inventory · Loading | `pages/wfm/inventory--loading.html` | Skeleton rows |
| WFM Analyst | Inventory · 3 selected | `pages/wfm/inventory--selected.html` | Bulk action bar |
| WFM Analyst | Inventory · Bulk update | `pages/wfm/inventory--bulk.html` | Move 3 staff to Prepay |
| WFM Analyst | Inventory · Bulk update sent | `pages/wfm/inventory--bulk-done.html` | Toast |
| WFM Analyst | Inventory · Register staff | `pages/wfm/inventory--register.html` | Side drawer |
| WFM Analyst | Profile · Overview | `pages/wfm/profile.html` | Jane Amina Mutua |
| WFM Analyst | Profile · Role & reporting | `pages/wfm/profile--role.html` | Jane Amina Mutua |
| WFM Analyst | Profile · Skills & notes | `pages/wfm/profile--skills.html` | Jane Amina Mutua |
| WFM Analyst | Profile · History | `pages/wfm/profile--history.html` | Jane Amina Mutua |
| WFM Analyst | Profile · Edit | `pages/wfm/profile--edit.html` | Change team leader |
| WFM Analyst | Profile · Sent for approval | `pages/wfm/profile--submitted.html` | Toast |
| WFM Analyst | Movements | `pages/wfm/movements.html` | All movements |
| WFM Analyst | Movements · Log movement | `pages/wfm/movements--log.html` | Modal with history warning |
| WFM Analyst | Reshuffle planner | `pages/wfm/reshuffle.html` | Suggested team leaders |
| WFM Analyst | Reports | `pages/wfm/reports.html` | Library and preview |
| WFM Analyst | My change requests · Waiting | `pages/wfm/requests.html` | 3 pending |
| WFM Analyst | My change requests · Approved | `pages/wfm/requests--approved.html` |  |
| WFM Analyst | My change requests · Returned | `pages/wfm/requests--rejected.html` | With the approver's reason |
| WFM Analyst | My change requests · All | `pages/wfm/requests--all.html` |  |
| Admin | Dashboard · Overview | `pages/admin/dashboard.html` | Tab |
| Admin | Dashboard · Segmentation | `pages/admin/dashboard--segmentation.html` | Tab |
| Admin | Dashboard · Skills & gaps | `pages/admin/dashboard--skills.html` | Tab |
| Admin | Skills & gaps · Find staff | `pages/admin/dashboard--skills-find.html` | Also `--selected`, `--confirm`, `--done` |
| Admin | Dashboard · Movements | `pages/admin/dashboard--movements.html` | Tab |
| Admin | Dashboard · Org & locations | `pages/admin/dashboard--org.html` | Tab |
| Admin | Dashboard · Devices & connectivity | `pages/admin/dashboard--devices.html` | Tab |
| Admin | Dashboard · Team leaders (TL's Data) | `pages/admin/dashboard--team-leaders.html` | Tab |
| Admin | Dashboard · Filters open | `pages/admin/dashboard--filters.html` | All filters shown |
| Admin | Dashboard · Filtered | `pages/admin/dashboard--filtered.html` | Digital Care, Active |
| Admin | Dashboard · Loading | `pages/admin/dashboard--loading.html` | Skeletons |
| Admin | Inventory | `pages/admin/inventory.html` | Staff directory |
| Admin | Inventory · Filters | `pages/admin/inventory--filters.html` | Inventory's own filter panel, PIP set |
| Admin | Inventory · Filtered | `pages/admin/inventory--filtered.html` | Digital Care, Available |
| Admin | Inventory · No results | `pages/admin/inventory--no-results.html` | Search finds nobody |
| Admin | Inventory · Loading | `pages/admin/inventory--loading.html` | Skeleton rows |
| Admin | Inventory · 3 selected | `pages/admin/inventory--selected.html` | Bulk action bar |
| Admin | Inventory · Bulk update | `pages/admin/inventory--bulk.html` | Move 3 staff to Prepay |
| Admin | Inventory · Bulk update sent | `pages/admin/inventory--bulk-done.html` | Toast |
| Admin | Inventory · Register staff | `pages/admin/inventory--register.html` | Side drawer |
| Admin | Profile · Overview | `pages/admin/profile.html` | Jane Amina Mutua |
| Admin | Profile · Role & reporting | `pages/admin/profile--role.html` | Jane Amina Mutua |
| Admin | Profile · Skills & notes | `pages/admin/profile--skills.html` | Jane Amina Mutua |
| Admin | Profile · History | `pages/admin/profile--history.html` | Jane Amina Mutua |
| Admin | Profile · Edit | `pages/admin/profile--edit.html` | Change team leader |
| Admin | Profile · Change saved | `pages/admin/profile--submitted.html` | Toast |
| Admin | Movements | `pages/admin/movements.html` | All movements |
| Admin | Movements · Log movement | `pages/admin/movements--log.html` | Modal with history warning |
| Admin | Reshuffle planner | `pages/admin/reshuffle.html` | Suggested team leaders |
| Admin | Reports | `pages/admin/reports.html` | Library and preview |
| Admin | Approvals | `pages/admin/approvals.html` | Queue |
| Admin | Approvals · 2 selected | `pages/admin/approvals--selected.html` | Approve in bulk |
| Admin | Approvals · Review | `pages/admin/approvals--review.html` | Change, impact and decision |
| Admin | Approvals · Approved | `pages/admin/approvals--approved.html` | Toast |
| Admin | Users & access · Users | `pages/admin/access.html` |  |
| Admin | Users & access · Roles | `pages/admin/access--roles.html` | Permission matrix for all 6 roles |
| Admin | Users & access · Invite | `pages/admin/access--invite.html` | Side drawer |
| Admin | Reference data | `pages/admin/reference-data.html` | Skills catalogue |
| Admin | Audit log | `pages/admin/audit-log.html` |  |