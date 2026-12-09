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

- Navigation is defined per role in `tools/shell.py` (`ROLE_NAV`).
- **Team, Chapter and Tribe Leads and the HR Business Partner** (`pages/lead`, `pages/chapter`, `pages/tribe`, `pages/hrbp`, built by `tools/screens_scoped.py`) reuse the data-driven views with `<body data-scope>`: views show only people in scope, links to pages the role doesn't have are dropped, and profiles offer **Propose update** instead of Edit. Proposals (`tools/proposals.py`) wait in Admin's Approvals queue; nothing changes until WFM Admin approves. Leads see nobody outside their scope: call centres, team leaders and movements outside it are dropped, and team leader names outside it read "Another team". Every lead and the HRBP see PLWD (flag, filter and accessibility card); views are logged.
- Scope mapping (assumption): Team Lead = their direct reports, Chapter Lead = a unit (family) under its unit lead, Tribe Lead = everyone under a BP lead, HRBP = all of Customer Operations.
- **Users & access → Roles and permissions** (`pages/admin/access--roles.html`) sets out all six roles: Admin, WFM Analyst, HRBP, Tribe Lead, Chapter Lead and Team Lead. The matrix lives in `tools/data.py` (`PERMISSIONS`).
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
9. **Forms open in a side drawer** (edit profile, review, invite) so the list stays in context; short confirmations use DIRA modals and toasts. **Register staff** is its own page: Individual (details → family mapping from the team leader → device and contract) or Bulk upload (.xlsx/.csv → batch validation → review and fix rows → pending onboarding batch).
10. **States:** loading, no results, filtered, selected, submitted and approved states are drawn for the main flows.

**Accessibility:** skip link, landmarks, `aria-current` on nav and tabs, labelled icon buttons, visible focus rings, status shown as icon + text, charts with text values and `role="img"` labels, layouts from 360px up. The DIRA primary green with white text is about 2.9:1, below WCAG AA for small text; this follows the design system, as noted in the Overtime tool.

## Test data and assumptions (please confirm)

- **Dataset:** `tools/gen_data.py` writes 549 staff (533 current, 16 exits) across TCC, JCC, ECC and SCC, 100+ per centre, with all 37 roles from the role list and every column of the *Customer Experience* sheet (Staff ID such as EK10408, current and ranking team lead, previous lead, gender, role, core and secondary skill, start date, FTE/FTC, call centre, WFO/WFH, device, connection, comments, status, Special/PLWD, username, family, unit lead, BP lead, functional area, PIP, RSO/CCD, general role, location, town, region). *TL's Data* has 33 team leaders with station, segment, number of agents, unit lead (was ops manager) and gender. Roles, skills, segments, connections and devices use the lists from the current tool.
- **History:** about 300 movements from 01 Jun to 01 Dec 2026 (team leader changes, leave and returns, work mode, secondary skills, contract conversions, PIP, centre transfers, joiners and exits). The dashboard and reports rebuild any month from Jun to Dec 2026 by rolling each person's record back through its history.
- **Hierarchy:** Care Operations Lead (Hellen Omwamba) → BP lead → Unit lead → Team leader → staff. Family = unit; the 8 units are Care Operations, Complex Resolution, Experience Assurance and Governance, Experience Excellence, Digital Care Case Management, Workforce Intelligence, Digital Care Enablement and Social Media Care. Assumptions: Care Operations has one unit lead per call centre, each under that centre's Care Operations & BP lead; Experience Assurance and Governance has six stream leads (CBO, EBPS & FTTx, FS, DC&E, S&D, Tech & Risk); Complex Resolution, EA&G and Workforce Intelligence sit under the Workforce Intelligence, Resolution & BP Lead; DCCM, Digital Care Enablement and Social Media Care under the Digital Touchpoints & BP Lead; Experience Excellence under the Experience Excellence Lead.
- **Bulk registration:** `assets/templates/staff-register-template.xlsx` (dropdowns on a Lists sheet) and `sample-new-joiners.xlsx` (12 rows, 6 with errors) are written by `tools/build_templates.py`. Bulk batches from WFM go to Admin as pending onboarding; Admin's batches apply directly (same rule as other Admin changes).
- **"Today"** in the data is 01 Dec 2026, the sprint start.
- Towns and regions per centre are assumptions: TCC and JCC Nairobi area, ECC Eldoret area, SCC Kisumu area.
- Every staff member has a profile: `profile.html?id=EK…` (all four tabs). Without an id it shows Jane Amina Mutua (EK10408).
- The dashboard is live (today only). Past months are in Reports.
- Skill gaps compare agents available today with a staffing plan per core skill and call centre (`required` in the dataset, a test assumption).
- The signed-in WFM Analyst is Fatma Omar Alwi. The Admin, Kevin Mutai, is a placeholder.
- WFM Admin approves every change, including proposals from leads and HRBPs.
- Bands follow the general role in the test data. I is the lowest (CEEs and support), then H (team leaders), then G (unit leads, BP leads and other management). Confirmed by Andre, 9 Dec 2026.
- Balancing rules (15 agents per team leader on the dashboard, avoid a previous team leader within 24 months, keep core skills covered, respect PLWD needs) are examples to be agreed with WFM.

## Screen inventory

| Group | Screen | File | Notes |
|---|---|---|---|
| Shared | Sign in | `pages/login.html` | Safaricom SSO |
| Shared | Sign in · SSO error | `pages/login--error.html` | Error state |
| Shared | Sign in · No access | `pages/login--no-access.html` | No role assigned |
| Shared | Sign in · Session expired | `pages/login--expired.html` | Signed out after inactivity |
| WFM Analyst | Dashboard · Overview | `pages/wfm/dashboard.html` | Tab |
| WFM Analyst | Dashboard · Segmentation | `pages/wfm/dashboard--segmentation.html` | Tab |
| WFM Analyst | Dashboard · Skills & gaps | `pages/wfm/dashboard--skills.html` | Tab |
| WFM Analyst | Dashboard · Movements | `pages/wfm/dashboard--movements.html` | Tab |
| WFM Analyst | Dashboard · Org & locations | `pages/wfm/dashboard--org.html` | Tab |
| WFM Analyst | Dashboard · Devices & connectivity | `pages/wfm/dashboard--devices.html` | Tab |
| WFM Analyst | Dashboard · Team leaders | `pages/wfm/dashboard--team-leaders.html` | Tab |
| WFM Analyst | Dashboard · Unit leads | `pages/wfm/dashboard--unit-leads.html` | Tab |
| WFM Analyst | Dashboard · Filters open | `pages/wfm/dashboard--filters.html` | All filters shown |
| WFM Analyst | Dashboard · Filtered | `pages/wfm/dashboard--filtered.html` | Social Media Care, Available |
| WFM Analyst | Dashboard · Loading | `pages/wfm/dashboard--loading.html` | Skeletons |
| WFM Analyst | Skills & gaps · Find staff | `pages/wfm/dashboard--skills-find.html` | Candidates for the largest gap |
| WFM Analyst | Skills & gaps · Find staff · 3 selected | `pages/wfm/dashboard--skills-find--selected.html` | Selection bar |
| WFM Analyst | Skills & gaps · Find staff · Confirm moves | `pages/wfm/dashboard--skills-find--confirm.html` | Suggested team leaders |
| WFM Analyst | Skills & gaps · Find staff · Moves sent | `pages/wfm/dashboard--skills-find--done.html` | Gap after moves |
| WFM Analyst | Inventory | `pages/wfm/inventory.html` | Staff directory |
| WFM Analyst | Inventory · Filters | `pages/wfm/inventory--filters.html` | Inventory's own filter panel, PIP set |
| WFM Analyst | Inventory · Filtered | `pages/wfm/inventory--filtered.html` | Social Media Care, Available |
| WFM Analyst | Inventory · No results | `pages/wfm/inventory--no-results.html` | Search finds nobody |
| WFM Analyst | Inventory · Loading | `pages/wfm/inventory--loading.html` | Skeleton rows |
| WFM Analyst | Inventory · 3 selected | `pages/wfm/inventory--selected.html` | Bulk action bar |
| WFM Analyst | Inventory · Bulk update | `pages/wfm/inventory--bulk.html` | Move 3 staff to Prepay |
| WFM Analyst | Inventory · Bulk update sent | `pages/wfm/inventory--bulk-done.html` | Toast |
| WFM Analyst | Register staff · Individual · Details | `pages/wfm/register.html` | Step 1 of 3, empty |
| WFM Analyst | Register staff · Individual · RSO/CCD | `pages/wfm/register--rso.html` | RSO/CCD Yes shows region, town, location; TLs for JCC |
| WFM Analyst | Register staff · Individual · Fix errors | `pages/wfm/register--invalid.html` | Duplicate staff number, wrong email, missing fields |
| WFM Analyst | Register staff · Individual · Family mapping | `pages/wfm/register--step2.html` | Step 2 of 3, mapped from the team leader |
| WFM Analyst | Register staff · Individual · Device and contract | `pages/wfm/register--step3.html` | Step 3 of 3 with summary |
| WFM Analyst | Register staff · Individual · Done | `pages/wfm/register--done.html` | Saved or sent for approval |
| WFM Analyst | Register staff · Bulk · Upload | `pages/wfm/register--bulk.html` | Drop zone, template |
| WFM Analyst | Register staff · Bulk · File rejected | `pages/wfm/register--bulk-file-error.html` | Missing columns |
| WFM Analyst | Register staff · Bulk · Review rows | `pages/wfm/register--bulk-review.html` | 12 rows, 6 with errors |
| WFM Analyst | Register staff · Bulk · Errors only | `pages/wfm/register--bulk-errors.html` | Filtered to rows with errors |
| WFM Analyst | Register staff · Bulk · Fix a row | `pages/wfm/register--bulk-fix.html` | Edit row with an invalid gender |
| WFM Analyst | Register staff · Bulk · Batch submitted | `pages/wfm/register--bulk-done.html` | Batch reference, records pending |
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
| WFM Analyst | Dashboard · Couldn't load | `pages/wfm/dashboard--error.html` | Error state |
| WFM Analyst | Inventory · Couldn't load | `pages/wfm/inventory--error.html` | Error state |
| WFM Analyst | Movements · Couldn't load | `pages/wfm/movements--error.html` | Error state |
| WFM Analyst | Reshuffle planner · Couldn't load | `pages/wfm/reshuffle--error.html` | Error state |
| WFM Analyst | Reports · Couldn't load | `pages/wfm/reports--error.html` | Error state |
| WFM Analyst | Profile · Couldn't load | `pages/wfm/profile--error.html` | Error state |
| WFM Analyst | Profile · Not found | `pages/wfm/profile--not-found.html` | Staff number doesn't exist |
| WFM Analyst | Profile · Edit · Fix errors | `pages/wfm/profile--edit-invalid.html` | Required fields and a backdated date |
| WFM Analyst | Profile · Edit · Save failed | `pages/wfm/profile--submit-failed.html` | Server error, edits kept |
| WFM Analyst | Inventory · Bulk update · Partly done | `pages/wfm/inventory--bulk-partial.html` | One person skipped |
| WFM Analyst | Movements · Log movement · Fix errors | `pages/wfm/movements--log-invalid.html` | End date before start date |
| WFM Analyst | Movements · No results | `pages/wfm/movements--empty.html` | Search and period match nothing |
| WFM Analyst | Reshuffle planner · No capacity | `pages/wfm/reshuffle--no-capacity.html` | Every team leader is full |
| WFM Analyst | Reports · Export failed | `pages/wfm/reports--export-failed.html` | Toast |
| WFM Analyst | My change requests · Couldn't load | `pages/wfm/requests--error.html` | Error state |
| WFM Analyst | My change requests · Empty | `pages/wfm/requests--empty.html` | Nothing waiting |
| WFM Analyst | Access denied | `pages/wfm/access-denied.html` | Opened an Admin-only page |
| Admin | Dashboard · Overview | `pages/admin/dashboard.html` | Tab |
| Admin | Dashboard · Segmentation | `pages/admin/dashboard--segmentation.html` | Tab |
| Admin | Dashboard · Skills & gaps | `pages/admin/dashboard--skills.html` | Tab |
| Admin | Dashboard · Movements | `pages/admin/dashboard--movements.html` | Tab |
| Admin | Dashboard · Org & locations | `pages/admin/dashboard--org.html` | Tab |
| Admin | Dashboard · Devices & connectivity | `pages/admin/dashboard--devices.html` | Tab |
| Admin | Dashboard · Team leaders | `pages/admin/dashboard--team-leaders.html` | Tab |
| Admin | Dashboard · Unit leads | `pages/admin/dashboard--unit-leads.html` | Tab |
| Admin | Dashboard · Filters open | `pages/admin/dashboard--filters.html` | All filters shown |
| Admin | Dashboard · Filtered | `pages/admin/dashboard--filtered.html` | Social Media Care, Available |
| Admin | Dashboard · Loading | `pages/admin/dashboard--loading.html` | Skeletons |
| Admin | Skills & gaps · Find staff | `pages/admin/dashboard--skills-find.html` | Candidates for the largest gap |
| Admin | Skills & gaps · Find staff · 3 selected | `pages/admin/dashboard--skills-find--selected.html` | Selection bar |
| Admin | Skills & gaps · Find staff · Confirm moves | `pages/admin/dashboard--skills-find--confirm.html` | Suggested team leaders |
| Admin | Skills & gaps · Find staff · Moves applied | `pages/admin/dashboard--skills-find--done.html` | Gap after moves |
| Admin | Inventory | `pages/admin/inventory.html` | Staff directory |
| Admin | Inventory · Filters | `pages/admin/inventory--filters.html` | Inventory's own filter panel, PIP set |
| Admin | Inventory · Filtered | `pages/admin/inventory--filtered.html` | Social Media Care, Available |
| Admin | Inventory · No results | `pages/admin/inventory--no-results.html` | Search finds nobody |
| Admin | Inventory · Loading | `pages/admin/inventory--loading.html` | Skeleton rows |
| Admin | Inventory · 3 selected | `pages/admin/inventory--selected.html` | Bulk action bar |
| Admin | Inventory · Bulk update | `pages/admin/inventory--bulk.html` | Move 3 staff to Prepay |
| Admin | Inventory · Bulk update sent | `pages/admin/inventory--bulk-done.html` | Toast |
| Admin | Register staff · Individual · Details | `pages/admin/register.html` | Step 1 of 3, empty |
| Admin | Register staff · Individual · RSO/CCD | `pages/admin/register--rso.html` | RSO/CCD Yes shows region, town, location; TLs for JCC |
| Admin | Register staff · Individual · Fix errors | `pages/admin/register--invalid.html` | Duplicate staff number, wrong email, missing fields |
| Admin | Register staff · Individual · Family mapping | `pages/admin/register--step2.html` | Step 2 of 3, mapped from the team leader |
| Admin | Register staff · Individual · Device and contract | `pages/admin/register--step3.html` | Step 3 of 3 with summary |
| Admin | Register staff · Individual · Done | `pages/admin/register--done.html` | Saved or sent for approval |
| Admin | Register staff · Bulk · Upload | `pages/admin/register--bulk.html` | Drop zone, template |
| Admin | Register staff · Bulk · File rejected | `pages/admin/register--bulk-file-error.html` | Missing columns |
| Admin | Register staff · Bulk · Review rows | `pages/admin/register--bulk-review.html` | 12 rows, 6 with errors |
| Admin | Register staff · Bulk · Errors only | `pages/admin/register--bulk-errors.html` | Filtered to rows with errors |
| Admin | Register staff · Bulk · Fix a row | `pages/admin/register--bulk-fix.html` | Edit row with an invalid gender |
| Admin | Register staff · Bulk · Batch submitted | `pages/admin/register--bulk-done.html` | Batch reference, records pending |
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
| Admin | Approvals · Review a lead's proposal | `pages/admin/approvals--review-proposal.html` | From a Team Lead |
| Admin | Users & access · Users | `pages/admin/access.html` |  |
| Admin | Users & access · Roles | `pages/admin/access--roles.html` | Permission matrix for all 6 roles |
| Admin | Users & access · Invite | `pages/admin/access--invite.html` | Side drawer |
| Admin | Reference data | `pages/admin/reference-data.html` | Skills catalogue |
| Admin | Audit log | `pages/admin/audit-log.html` |  |
| Admin | Dashboard · Couldn't load | `pages/admin/dashboard--error.html` | Error state |
| Admin | Inventory · Couldn't load | `pages/admin/inventory--error.html` | Error state |
| Admin | Movements · Couldn't load | `pages/admin/movements--error.html` | Error state |
| Admin | Reshuffle planner · Couldn't load | `pages/admin/reshuffle--error.html` | Error state |
| Admin | Reports · Couldn't load | `pages/admin/reports--error.html` | Error state |
| Admin | Profile · Couldn't load | `pages/admin/profile--error.html` | Error state |
| Admin | Profile · Not found | `pages/admin/profile--not-found.html` | Staff number doesn't exist |
| Admin | Profile · Edit · Fix errors | `pages/admin/profile--edit-invalid.html` | Required fields and a backdated date |
| Admin | Profile · Edit · Save failed | `pages/admin/profile--submit-failed.html` | Server error, edits kept |
| Admin | Inventory · Bulk update · Partly done | `pages/admin/inventory--bulk-partial.html` | One person skipped |
| Admin | Movements · Log movement · Fix errors | `pages/admin/movements--log-invalid.html` | End date before start date |
| Admin | Movements · No results | `pages/admin/movements--empty.html` | Search and period match nothing |
| Admin | Reshuffle planner · No capacity | `pages/admin/reshuffle--no-capacity.html` | Every team leader is full |
| Admin | Reports · Export failed | `pages/admin/reports--export-failed.html` | Toast |
| Admin | Approvals · Couldn't load | `pages/admin/approvals--error.html` | Error state |
| Admin | Users & access · Couldn't load | `pages/admin/access--error.html` | Error state |
| Admin | Reference data · Couldn't load | `pages/admin/reference-data--error.html` | Error state |
| Admin | Audit log · Couldn't load | `pages/admin/audit-log--error.html` | Error state |
| Admin | Approvals · All caught up | `pages/admin/approvals--empty.html` | Empty queue |
| Admin | Approvals · Return · Comment missing | `pages/admin/approvals--return-invalid.html` | Return needs a reason |
| Admin | Users & access · Invite · Already a user | `pages/admin/access--invite-invalid.html` | Duplicate user |
| Admin | Audit log · No results | `pages/admin/audit-log--no-results.html` | Search finds nothing |
| Leads | Team Lead · Dashboard · Overview | `pages/lead/dashboard.html` | Scoped, live |
| Leads | Team Lead · Dashboard · Skills & gaps | `pages/lead/dashboard--skills.html` | Scoped, live |
| Leads | Team Lead · Dashboard · Who's away | `pages/lead/dashboard--movements.html` | Scoped, live |
| Leads | Team Lead · Dashboard · Loading | `pages/lead/dashboard--loading.html` | Skeletons |
| Leads | Team Lead · Dashboard · Couldn't load | `pages/lead/dashboard--error.html` | Error state |
| Leads | Team Lead · My team | `pages/lead/inventory.html` | Read-only list |
| Leads | Team Lead · My team · Filtered | `pages/lead/inventory--filtered.html` | Unavailable staff |
| Leads | Team Lead · My team · No results | `pages/lead/inventory--no-results.html` | Search finds nobody |
| Leads | Team Lead · My team · Couldn't load | `pages/lead/inventory--error.html` | Error state |
| Leads | Team Lead · Profile · Overview | `pages/lead/profile.html` | Jane Amina Mutua |
| Leads | Team Lead · Profile · Role & reporting | `pages/lead/profile--role.html` | Jane Amina Mutua |
| Leads | Team Lead · Profile · Skills & notes | `pages/lead/profile--skills.html` | Jane Amina Mutua |
| Leads | Team Lead · Profile · Outside your scope | `pages/lead/profile--out-of-scope.html` | Someone in another team |
| Leads | Team Lead · Propose update | `pages/lead/profile--edit.html` | Skills, queue, work mode, team leader |
| Leads | Team Lead · Propose update · Changes | `pages/lead/profile--edit-changes.html` | Two fields changed, with a diff |
| Leads | Team Lead · Propose update · Fix errors | `pages/lead/profile--edit-invalid.html` | No reason, backdated |
| Leads | Team Lead · Propose update · Send failed | `pages/lead/profile--submit-failed.html` | Edits kept |
| Leads | Team Lead · Profile · Proposal sent | `pages/lead/profile--submitted.html` | Toast and pending banner |
| Leads | Team Lead · My proposals · Waiting | `pages/lead/proposals.html` |  |
| Leads | Team Lead · My proposals · Approved | `pages/lead/proposals--approved.html` |  |
| Leads | Team Lead · My proposals · Returned | `pages/lead/proposals--returned.html` | With WFM Admin's reason |
| Leads | Team Lead · My proposals · All | `pages/lead/proposals--all.html` |  |
| Leads | Team Lead · My proposals · Empty | `pages/lead/proposals--empty.html` | Nothing waiting |
| Leads | Team Lead · My proposals · Couldn't load | `pages/lead/proposals--error.html` | Error state |
| Leads | Team Lead · Access denied | `pages/lead/access-denied.html` | Opened a WFM-only page |
| HR Business Partner | HRBP · Dashboard · Overview | `pages/hrbp/dashboard.html` | Scoped, live |
| HR Business Partner | HRBP · Dashboard · Headcount & diversity | `pages/hrbp/dashboard--segmentation.html` | Scoped, live |
| HR Business Partner | HRBP · Dashboard · Org & locations | `pages/hrbp/dashboard--org.html` | Scoped, live |
| HR Business Partner | HRBP · Dashboard · Movements | `pages/hrbp/dashboard--movements.html` | Scoped, live |
| HR Business Partner | HRBP · Dashboard · Loading | `pages/hrbp/dashboard--loading.html` | Skeletons |
| HR Business Partner | HRBP · Dashboard · Couldn't load | `pages/hrbp/dashboard--error.html` | Error state |
| HR Business Partner | HRBP · Workforce inventory | `pages/hrbp/inventory.html` | Read-only list |
| HR Business Partner | HRBP · Inventory · Filters | `pages/hrbp/inventory--filters.html` | Filter panel open |
| HR Business Partner | HRBP · Inventory · Loading | `pages/hrbp/inventory--loading.html` | Skeleton rows |
| HR Business Partner | HRBP · Workforce inventory · Filtered | `pages/hrbp/inventory--filtered.html` | Unavailable staff |
| HR Business Partner | HRBP · Workforce inventory · No results | `pages/hrbp/inventory--no-results.html` | Search finds nobody |
| HR Business Partner | HRBP · Workforce inventory · Couldn't load | `pages/hrbp/inventory--error.html` | Error state |
| HR Business Partner | HRBP · Profile · Overview | `pages/hrbp/profile.html` | Jane Amina Mutua |
| HR Business Partner | HRBP · Profile · Role & reporting | `pages/hrbp/profile--role.html` | Jane Amina Mutua |
| HR Business Partner | HRBP · Profile · Skills & notes | `pages/hrbp/profile--skills.html` | Jane Amina Mutua |
| HR Business Partner | HRBP · Profile · History | `pages/hrbp/profile--history.html` | Jane Amina Mutua |
| HR Business Partner | HRBP · Profile · Couldn't load | `pages/hrbp/profile--error.html` | Error state |
| HR Business Partner | HRBP · Propose update | `pages/hrbp/profile--edit.html` | Contract, band, reporting line, status |
| HR Business Partner | HRBP · Propose update · Changes | `pages/hrbp/profile--edit-changes.html` | Two fields changed, with a diff |
| HR Business Partner | HRBP · Propose update · Fix errors | `pages/hrbp/profile--edit-invalid.html` | No reason, backdated |
| HR Business Partner | HRBP · Propose update · Send failed | `pages/hrbp/profile--submit-failed.html` | Edits kept |
| HR Business Partner | HRBP · Profile · Proposal sent | `pages/hrbp/profile--submitted.html` | Toast and pending banner |
| HR Business Partner | HRBP · Movements | `pages/hrbp/movements.html` | Six months of changes |
| HR Business Partner | HRBP · Movements · No results | `pages/hrbp/movements--empty.html` | Search matches nothing |
| HR Business Partner | HRBP · Movements · Couldn't load | `pages/hrbp/movements--error.html` | Error state |
| HR Business Partner | HRBP · Reports | `pages/hrbp/reports.html` | Headcount and diversity |
| HR Business Partner | HRBP · Reports · Couldn't load | `pages/hrbp/reports--error.html` | Error state |
| HR Business Partner | HRBP · Reports · Export failed | `pages/hrbp/reports--export-failed.html` | Toast |
| HR Business Partner | HRBP · My proposals · Waiting | `pages/hrbp/proposals.html` |  |
| HR Business Partner | HRBP · My proposals · Approved | `pages/hrbp/proposals--approved.html` |  |
| HR Business Partner | HRBP · My proposals · Returned | `pages/hrbp/proposals--returned.html` | With WFM Admin's reason |
| HR Business Partner | HRBP · My proposals · All | `pages/hrbp/proposals--all.html` |  |
| HR Business Partner | HRBP · My proposals · Empty | `pages/hrbp/proposals--empty.html` | Nothing waiting |
| HR Business Partner | HRBP · My proposals · Couldn't load | `pages/hrbp/proposals--error.html` | Error state |
| HR Business Partner | HRBP · Access denied | `pages/hrbp/access-denied.html` | Opened a WFM-only page |
| Leads | Chapter Lead · Dashboard · Overview | `pages/chapter/dashboard.html` | Scoped, live |
| Leads | Chapter Lead · Dashboard · Teams | `pages/chapter/dashboard--team-leaders.html` | Scoped, live |
| Leads | Chapter Lead · My chapter | `pages/chapter/inventory.html` | Read-only list |
| Leads | Chapter Lead · Profile | `pages/chapter/profile.html` | Someone in scope |
| Leads | Chapter Lead · Propose update | `pages/chapter/profile--edit.html` | Skills, queue, work mode, team leader |
| Leads | Chapter Lead · Profile · Proposal sent | `pages/chapter/profile--submitted.html` | Toast and pending banner |
| Leads | Chapter Lead · My proposals | `pages/chapter/proposals.html` | Waiting |
| Leads | Tribe Lead · Dashboard · Overview | `pages/tribe/dashboard.html` | Scoped, live |
| Leads | Tribe Lead · Dashboard · Chapters | `pages/tribe/dashboard--unit-leads.html` | Scoped, live |
| Leads | Tribe Lead · Dashboard · Teams | `pages/tribe/dashboard--team-leaders.html` | Scoped, live |
| Leads | Tribe Lead · My tribe | `pages/tribe/inventory.html` | Read-only list |
| Leads | Tribe Lead · Profile | `pages/tribe/profile.html` | Someone in scope |
| Leads | Tribe Lead · Propose update | `pages/tribe/profile--edit.html` | Skills, queue, work mode, team leader |
| Leads | Tribe Lead · Profile · Proposal sent | `pages/tribe/profile--submitted.html` | Toast and pending banner |
| Leads | Tribe Lead · My proposals | `pages/tribe/proposals.html` | Waiting |

