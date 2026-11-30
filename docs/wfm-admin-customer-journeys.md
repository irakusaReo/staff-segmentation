# WFM Analyst and Admin journeys: breakdown for the Figma file

This breaks the **WFM Analyst** and **Admin** experience of Staff Segmentation into journeys you can lay out in Figma as flows. Each journey lists its goal, trigger, rule, happy path and branches. Every step names the frame to import from `pages/` with html.to.design.

The sources are `reference/wf-persona.txt` (the WFM Analyst journey, Stages 1 to 9), `reference/staff-segmentation-draft-1.txt` (the portal overview), the MVP screenshots in `reference/mvp-screenshots/`, and the decisions in `README.md`. Unit Leads, BP Leads, Team Leads and HR are planned roles. They appear here only where they touch these journeys, for example in the permission matrix.

A visual version of this document is in [`docs/journey-map.html`](journey-map.html).

---

## 1. Suggested Figma file structure

| Figma page | Contents |
|---|---|
| `00 · Cover & index` | Title, status, a link to this doc, the journey map overview (section 2 below) |
| `01 · Design system` | Import of `design-system.html`: tokens and components |
| `W1 · Access` | Sign in → Dashboard |
| `W2 · Understand the workforce` | Dashboard tabs, filters, filtered and loading states |
| `W3 · Find staff` | Workforce inventory: search, filters, no results, loading |
| `W4 · Review a profile & history` | Profile tabs: overview, role and reporting, skills, history |
| `W5 · Update a record` | Edit profile, sent for approval, log a movement |
| `W6 · Bulk update & register` | Select rows, bulk update, register staff |
| `W7 · Plan a reshuffle` | Reshuffle planner |
| `W8 · Report` | Reports library and preview |
| `W9 · Track change requests` | My change requests: waiting, approved, returned, all |
| `A1 · Approve changes` | Approvals queue, bulk approve, review drawer, approved |
| `A2 · Manage access` | Users, roles and permission matrix, invite |
| `A3 · Maintain reference data` | Skills catalogue and lookups |
| `A4 · Audit` | Audit log |
| `A5 · Change records directly` | The Admin variants of W5 and W6, applied without approval |
| `99 · State library` | Every loading, empty and confirmation frame side by side, for QA |

**Frame naming:** `W<journey>.<step> <Screen> / <State>` for the WFM Analyst and `A<journey>.<step> <Screen> / <State>` for Admin, for example `W5.3 Profile / Sent for approval`. Lay the happy path left to right on one row, and put branches on rows below the step they leave from. Use Figma **Sections**: one for the happy path and one for each branch group.

**Personas for all frames:**

- **WFM Analyst:** Fatma Omar Alwi, Workforce Planning Analyst. Her changes go to approval.
- **Admin:** Kevin Mutai (placeholder name). Approves changes, manages access and reference data. His own changes apply directly and are audited.
- **Sample record:** Jane Amina Mutua, ST-2001, Customer Experience Executive, Social Media, JCC, reports to Peter Ndwiga Njeru.
- **"Now"** is Mon 30 Nov 2026; the snapshot month is November 2026. Sample data is the MVP's 10 staff until the "Segmentation & Headcount DB" workbook is shared.

---

## 2. Journey map overview

```
W1 Access ─▶ W2 Understand ─▶ W3 Find ─▶ W4 Review profile ─▶ W5 Update a record ──┐
                 │                 └──────▶ W6 Bulk update / register ─────────────┤
                 └─────────────────────────▶ W7 Plan a reshuffle ───────────────────┤
                                                                                    ▼
                                         [Change request] ─▶ A1 Admin approves or returns
                                                                    │
                          W9 Track change requests ◀────────────────┤
                                                                    ▼
                                      Record updated ─▶ A4 Audit log ─▶ W8 Reports / W4 History
A2 Access and A3 Reference data control who can do what, and which values the forms offer.
A5: Admin can make W5 and W6 changes directly. They skip A1 but still land in A4.
```

| # | Journey | Role | Persona stage | Pain point it solves |
|---|---|---|---|---|
| W1 | Access the portal | WFM | Stage 1 | Workforce files kept in many places, version control issues |
| W2 | Understand the workforce | WFM, Admin | Stage 2 | Reports compiled by hand and often outdated |
| W3 | Find staff | WFM, Admin | Stage 3 | Searching spreadsheets, duplicate records |
| W4 | Review a profile and its history | WFM, Admin | Stages 5 and 6 | Data spread across files; history hard to rebuild |
| W5 | Update a record | WFM | Stage 4 | Manual, duplicated segmentation updates |
| W6 | Bulk update and register staff | WFM | Stage 4 | One-by-one edits after a restructure |
| W7 | Plan a reshuffle | WFM, Admin | Stage 7 | Fully manual spreadsheet analysis |
| W8 | Report | WFM, Admin | Stage 8 | Report compilation is manual |
| W9 | Track change requests | WFM | Stage 9 | Limited traceability |
| A1 | Approve changes | Admin | Stage 9 | No approval workflow |
| A2 | Manage access | Admin | Stage 1 (role-based access) | Everyone sees everything |
| A3 | Maintain reference data | Admin | Stage 4 (validation) | Free-text values that don't match |
| A4 | Audit | Admin | Stage 9 | Limited auditability |
| A5 | Change records directly | Admin | Stages 4 and 9 | Urgent fixes waiting on a queue |

---

## 3. WFM Analyst journeys

Frames in this section are in `pages/wfm/` unless a path says otherwise.

### W1 · Access the portal

- **Goal:** get to current workforce data in one place.
- **Trigger:** Fatma opens Staff Segmentation from the CX Intranet.
- **Rule:** single sign-on; what she sees depends on her role.

| Step | Analyst action | System response | Frame |
|---|---|---|---|
| W1.1 | Selects **Sign in with Safaricom SSO** | Authenticates and reads her role | `pages/login.html` |
| W1.2 | Arrives | Loads the Dashboard with the WFM Analyst navigation | `dashboard.html` |

**Prototype links:** Sign in → Dashboard. Log out (sidebar footer) → Sign in.

### W2 · Understand the workforce

- **Goal:** see headcount, segmentation, skills, movements and locations at a glance.
- **Trigger:** the start of the day, or a question from leadership.
- **Rule:** every number links to the list behind it; filters apply to every tab.

| Step | Analyst action | System response | Frame |
|---|---|---|---|
| W2.1 | Reads the overview | KPI tiles, headcount by area and centre, "Needs your attention" | `dashboard.html` |
| W2.2 | Opens **Segmentation** | Staff by area, team, role level and family | `dashboard--segmentation.html` |
| W2.3 | Opens **Skills & gaps** | Required against certified, largest gap first | `dashboard--skills.html` |
| W2.4 | Opens **Movements** | Active rotations, ending soon, recent movements | `dashboard--movements.html` |
| W2.5 | Opens **Org & locations** | Reporting structure and headcount by centre | `dashboard--org.html` |
| W2.6 | Opens **Devices & connectivity** | Device and internet mix for WFH planning | `dashboard--devices.html` |

**Branches and states**

| Branch | From | What happens | Frame |
|---|---|---|---|
| Open all filters | W2.1 | Ten more filters in a panel | `dashboard--filters.html` |
| Apply filters | Filters open | KPIs and charts recalculate; chips show what's applied | `dashboard--filtered.html` |
| Loading | Any tab | Skeleton tiles and charts | `dashboard--loading.html` |

**Hand-off:** a KPI or "Find staff" link → W3 with that filter applied.

### W3 · Find staff

- **Goal:** locate a person or a group quickly.
- **Trigger:** a question about someone, or a group to update.
- **Rule:** search by name or staff number; filter by team, unit, band, skill, contract and work mode (persona Stage 3).

| Step | Analyst action | System response | Frame |
|---|---|---|---|
| W3.1 | Opens **Workforce inventory** | Staff table with status, team, centre and skill | `inventory.html` |
| W3.2 | Searches or filters | Results narrow; chips show the filters | `inventory--filtered.html` |
| W3.3 | Selects a name | Opens the profile | → W4.1 |

**Branches and states**

| Branch | From | What happens | Frame |
|---|---|---|---|
| No results | W3.2 | Empty state with Clear filters and Register staff | `inventory--no-results.html` |
| Loading | W3.1 | Skeleton rows | `inventory--loading.html` |
| Select rows | W3.1 | Bulk action bar | → W6.1 |

### W4 · Review a profile and its history

- **Goal:** one complete view of a person, including how they got here.
- **Trigger:** a name selected in W3, W2 or a request.
- **Rule:** PLWD details are sensitive: visible to WFM and Admin only, and every view is logged.

| Step | Analyst action | System response | Frame |
|---|---|---|---|
| W4.1 | Reads the overview | Employment, location and equipment, accessibility | `profile.html` |
| W4.2 | Opens **Role & reporting** | Current assignment and the reporting chain | `profile--role.html` |
| W4.3 | Opens **Skills & notes** | Core and additional skills, certification, notes | `profile--skills.html` |
| W4.4 | Opens **History** | Monthly snapshot swimlanes and the movement log | `profile--history.html` |

**Hand-off:** Edit profile → W5.1. Log movement → W5.4.

### W5 · Update a record

- **Goal:** keep segmentation and reporting lines accurate.
- **Trigger:** a team change, a new team leader, a rotation, leave or a skill certification.
- **Rule:** WFM Analyst changes go to approval. The record doesn't change until Admin approves (A1).

| Step | Analyst action | System response | Frame |
|---|---|---|---|
| W5.1 | Selects **Edit profile** and changes the team leader | Drawer shows old and new values and asks for a reason | `profile--edit.html` |
| W5.2 | Selects **Submit for approval** | Toast: sent for approval; a pending banner shows on the profile | `profile--submitted.html` |
| W5.3 | Opens **Movements** | All movements with type, change, dates and status | `movements.html` |
| W5.4 | Selects **Log movement** | Modal; warns if the person returns to a previous team leader | `movements--log.html` |

**Hand-off:** the request appears in W9 and in the Admin queue (A1).

### W6 · Bulk update and register staff

- **Goal:** apply one change to many people, or add a new joiner.
- **Trigger:** a restructure, a new intake.
- **Rule:** same approval rule as W5. One request covers the whole group.

| Step | Analyst action | System response | Frame |
|---|---|---|---|
| W6.1 | Selects three rows | Bulk action bar with the count | `inventory--selected.html` |
| W6.2 | Selects **Move team** | Drawer: move 3 staff to Prepay, with impact | `inventory--bulk.html` |
| W6.3 | Submits | Toast: sent for approval | `inventory--bulk-done.html` |

**Branches and states**

| Branch | From | What happens | Frame |
|---|---|---|---|
| Register staff | W3.1 | Drawer for a new record, validated against reference data | `inventory--register.html` |

### W7 · Plan a reshuffle

- **Goal:** place people with the right team leader and balance teams.
- **Trigger:** a restructure or a team leader at capacity.
- **Rule:** the planner suggests; the analyst decides. Balancing rules shown (capacity of 12, avoid returning to a previous team leader, skill match, same centre) are examples until confirmed.

| Step | Analyst action | System response | Frame |
|---|---|---|---|
| W7.1 | Chooses staff (Arthur and Jane) | Suggestions per person with a capacity meter and reasons | `reshuffle.html` |
| W7.2 | Chooses a team leader for each | Selected suggestion highlighted | `reshuffle.html` |
| W7.3 | Submits | One change request per move | → W9 |

### W8 · Report

- **Goal:** produce standard reports without compiling them by hand.
- **Trigger:** a weekly or monthly report, or an ad hoc request.
- **Rule:** reports use the same filters and snapshot month as the dashboard.

| Step | Analyst action | System response | Frame |
|---|---|---|---|
| W8.1 | Opens **Reports**, picks one from the library | Preview with the chart and table | `reports.html` |
| W8.2 | Sets the month and filters, then exports | Downloads CSV, Excel or PDF | `reports.html` |

### W9 · Track change requests

- **Goal:** know what's waiting, what went through and what came back.
- **Trigger:** the bell count in the header, or after submitting.
- **Rule:** a returned request always carries the approver's reason.

| Step | Analyst action | System response | Frame |
|---|---|---|---|
| W9.1 | Opens **My change requests** | Waiting tab: CR-1186, CR-1185, CR-1184 | `requests.html` |
| W9.2 | Opens **Approved** | CR-1179 with who approved and when | `requests--approved.html` |
| W9.3 | Opens **Returned** | CR-1172 with the approver's reason | `requests--rejected.html` |
| W9.4 | Opens **All** | Full list | `requests--all.html` |

---

## 4. Admin journeys

Frames in this section are in `pages/admin/`. Admin also has every WFM screen in W2 to W4, W7 and W8 at the same path under `pages/admin/`, with the Admin navigation.

### A1 · Approve changes

- **Goal:** check each change and its impact before it reaches the record.
- **Trigger:** the bell or the Approvals count.
- **Rule:** nothing changes until Admin approves. Returning needs a comment. (Assumption: Admin is the approver for now; Unit Leads may approve later.)

| Step | Admin action | System response | Frame |
|---|---|---|---|
| A1.1 | Opens **Approvals** | Queue with KPIs and the waiting requests | `approvals.html` |
| A1.2 | Opens CR-1186 | Review drawer: change, impact, warning, justification | `approvals--review.html` |
| A1.3 | Selects **Approve** | Toast; the record updates on the effective date | `approvals--approved.html` |

**Branches and states**

| Branch | From | What happens | Frame |
|---|---|---|---|
| Approve in bulk | A1.1 | Select two, bulk bar, Approve 2 | `approvals--selected.html` |
| Return to analyst | A1.2 | Comment required; the request shows as Returned in W9.3 | `approvals--review.html` |

### A2 · Manage access

- **Goal:** control who uses the portal, what they can do and whose records they see.
- **Trigger:** a new joiner to WFM, or a role change.
- **Rule:** six roles. Admin and WFM Analyst are designed; HR, BP Lead, Unit Lead and Team Lead are planned and shown as such.

| Step | Admin action | System response | Frame |
|---|---|---|---|
| A2.1 | Opens **Users & access** | Users with role, scope and status | `access.html` |
| A2.2 | Opens **Roles** | Permission matrix for all six roles | `access--roles.html` |
| A2.3 | Selects **Invite user** | Drawer: person, role, data scope | `access--invite.html` |

### A3 · Maintain reference data

- **Goal:** keep the lists every form and filter uses (skills, teams, functional areas, call centres, bands, balancing rules) consistent.
- **Trigger:** a new skill or team.
- **Rule:** values in use can be retired, not deleted.

| Step | Admin action | System response | Frame |
|---|---|---|---|
| A3.1 | Opens **Reference data** | Skills catalogue with required headcount and staff with the skill; tabs for the other lists | `reference-data.html` |

### A4 · Audit

- **Goal:** answer "who changed what, when, and who approved it".
- **Trigger:** a query, a dispute, a periodic review.
- **Rule:** every change, approval and sensitive view is logged.

| Step | Admin action | System response | Frame |
|---|---|---|---|
| A4.1 | Opens **Audit log** | Entries with when, user, action and details; entries can't be edited or deleted | `audit-log.html` |

### A5 · Change records directly

- **Goal:** make an urgent or corrective change without waiting.
- **Trigger:** a correction, or an instruction from leadership.
- **Rule:** Admin changes apply straight away and are written to the audit log (A4).

| Step | Admin action | System response | Frame |
|---|---|---|---|
| A5.1 | Edits a profile | Same drawer as W5.1, button reads **Save change** | `profile--edit.html` |
| A5.2 | Saves | Toast: change saved and audited | `profile--submitted.html` |
| A5.3 | Bulk updates | Same as W6.2, applies directly | `inventory--bulk.html`, `inventory--bulk-done.html` |
| A5.4 | Registers or logs a movement | Same as W6 and W5.4 | `inventory--register.html`, `movements--log.html` |

---

## 5. Coverage check

All 68 pages belong to a journey:

| Journey | Frames |
|---|---|
| W1 Access | 1 (login); the Dashboard is counted in W2 |
| W2 Understand | 9 dashboard (6 tabs, filters, filtered, loading) |
| W3 Find | 4 inventory (default, filtered, no results, loading) |
| W4 Profile & history | 4 profile tabs |
| W5 Update | 2 profile (edit, submitted) + 2 movements = 4 |
| W6 Bulk & register | 4 inventory (selected, bulk, bulk-done, register) |
| W7 Reshuffle | 1 |
| W8 Reports | 1 |
| W9 Requests | 4 |
| A1 Approve | 4 |
| A2 Access | 3 |
| A3 Reference data | 1 |
| A4 Audit | 1 |
| A5 Direct changes | 6 (profile edit and saved, bulk, bulk-done, register, log movement) |
| Admin copies of W2–W4, W7, W8 and the rest of W3, W5 | 21 |
| **Total** | **68** |

## 6. Open points to flag in Figma

These are assumptions from `README.md`. Mark them with a sticky note on the relevant frame until they're confirmed:

1. Admin is the approver for now; Unit Leads may approve later (A1).
2. WFM Analyst changes go to approval; Admin changes apply directly (W5, W6, A5).
3. The reshuffle balancing rules are examples (W7).
4. Sample data is the MVP's 10 staff; the "Segmentation & Headcount DB" workbook hasn't been shared yet (all frames).
5. HR, BP Lead, Unit Lead and Team Lead screens are planned; only their access is set (A2).
