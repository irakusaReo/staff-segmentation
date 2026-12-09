# Staff Segmentation journeys: breakdown for the Figma file

This breaks the **WFM Analyst**, **Admin**, **Team, Chapter and Tribe Lead** and **HR Business Partner** experience of Staff Segmentation into journeys you can lay out in Figma as flows. Each journey lists its goal, trigger, rule, happy path and branches. Every step names the frame to import from `pages/` with html.to.design.

The sources are `reference/wf-persona.txt` (the WFM Analyst journey, Stages 1 to 9), `reference/staff-segmentation-draft-1.txt` (the portal overview), the MVP screenshots in `reference/mvp-screenshots/`, and the decisions in `README.md`. Leads and HRBPs have a scoped, view-only portal: they edit visible profile fields to propose updates, and WFM Admin approves every proposal before the record changes.

A visual version of this document is in [`docs/journey-map.html`](journey-map.html).

---

## 1. Suggested Figma file structure

| Figma page | Contents |
|---|---|
| `WFM Analyst journeys` | Cover, journey map and design system, then one section per journey W1 to W11: happy path left to right, branches and states below |
| `Admin journeys` | One section per journey A1 to A12: approvals, access, reference data, audit, direct changes, registration, and the screens Admin shares with the WFM Analyst |
| `Leads & HRBP journeys` | One section per journey L1 to L6 (Team, Chapter and Tribe Lead) and H1 to H5 (HR Business Partner) |
| `Screen library` | Every screen as a component, grouped WFM Analyst, Admin, Leads, HR Business Partner and Shared. The journey frames are instances of these |

Journeys are sections on three pages rather than one page each. If the plan allows only three pages in all, the plugin puts the Leads & HRBP sections on the Admin page. Every loading, empty, error and validation frame sits in the journey where it happens.

**Frame naming:** `W<journey>.<step> <Screen> / <State>` for the WFM Analyst and `A<journey>.<step> <Screen> / <State>` for Admin, `L…` for leads and `H…` for the HRBP, for example `W5.3 Profile / Sent for approval`. Lay the happy path left to right on one row, and put branches on rows below the step they leave from. Use Figma **Sections**: one for the happy path and one for each branch group.

**Personas for all frames:**

- **WFM Analyst:** Fatma Omar Alwi, Workforce Planning Analyst. Her changes go to approval.
- **Admin:** Kevin Mutai (placeholder name). Approves changes, manages access and reference data. His own changes apply directly and are audited.
- **Team Lead:** Peter Ndwiga Njeru, Social Media Care, JCC. Sees his team of 18. **Chapter Lead:** Mary Wambui Kimani (Social Media Care). **Tribe Lead:** Patrick Mwenda Muriithi (Digital Touchpoints). They propose skill, queue, work mode and team leader corrections.
- **HR Business Partner:** Imani Chepkoech Baraka. Sees all of Customer Operations and proposes contract, band, reporting line and status changes.
- **Sample record:** Jane Amina Mutua, EK10408, Customer Experience Executive, Social Media Care, JCC, reports to Peter Ndwiga Njeru.
- **"Now"** in the test data is Tue 01 Dec 2026; the dashboard is live. Test data is 549 generated staff (533 current) (`tools/gen_data.py`) until the "Segmentation & Headcount DB" workbook is shared.

---

## 2. Journey map overview

```
W1 Access ─▶ W2 Understand ─▶ W3 Find ─▶ W4 Review profile ─▶ W5 Update a record ──┐
                 │                 └──────▶ W6 Bulk update / W10–11 register ────────────┤
                 └─────────────────────────▶ W7 Plan a reshuffle ───────────────────┤
                                                                                    ▼
                                         [Change request] ─▶ A1 Admin approves or returns
                                                                    │
                          W9 Track change requests ◀────────────────┤
                                                                    ▼
                                      Record updated ─▶ A4 Audit log ─▶ W8 Reports / W4 History
A2 Access and A3 Reference data control who can do what, and which values the forms offer.
A5: Admin can make W5 and W6 changes directly. They skip A1 but still land in A4.
L1–L6 and H1–H5: leads and HRBPs see their scope and propose updates (L3, H3).
  Each proposal waits in Approvals; WFM Admin verifies it (A13), then L4 / H5 show the outcome.
```

| # | Journey | Role | Persona stage | Pain point it solves |
|---|---|---|---|---|
| W1 | Access the portal | WFM | Stage 1 | Workforce files kept in many places, version control issues |
| W2 | Understand the workforce | WFM, Admin | Stage 2 | Reports compiled by hand and often outdated |
| W3 | Find staff | WFM, Admin | Stage 3 | Searching spreadsheets, duplicate records |
| W4 | Review a profile and its history | WFM, Admin | Stages 5 and 6 | Data spread across files; history hard to rebuild |
| W5 | Update a record | WFM | Stage 4 | Manual, duplicated segmentation updates |
| W6 | Bulk update | WFM | Stage 4 | One-by-one edits after a restructure |
| W10 | Register one new staff member | WFM, Admin (A11) | Stage 4 | New joiners typed into spreadsheets |
| W11 | Register staff in bulk | WFM, Admin (A12) | Stage 4 | Long intakes entered one by one |
| W7 | Plan a reshuffle | WFM, Admin | Stage 7 | Fully manual spreadsheet analysis |
| W8 | Report | WFM, Admin | Stage 8 | Report compilation is manual |
| W9 | Track change requests | WFM | Stage 9 | Limited traceability |
| A1 | Approve changes | Admin | Stage 9 | No approval workflow |
| A2 | Manage access | Admin | Stage 1 (role-based access) | Everyone sees everything |
| A3 | Maintain reference data | Admin | Stage 4 (validation) | Free-text values that don't match |
| A4 | Audit | Admin | Stage 9 | Limited auditability |
| A5 | Change records directly | Admin | Stages 4 and 9 | Urgent fixes waiting on a queue |
| A11 | Register one new staff member | Admin | Stage 4 | Applies directly |
| A12 | Register staff in bulk | Admin | Stage 4 | Applies directly |
| A13 | Verify a lead's or HRBP's proposal | Admin | Stage 9 | Ground-level corrections sent by email and chat |
| L1 | Monitor my team | Team Lead | Stage 2 | Team status pieced together from rotas and chats |
| L2 | Find someone in my team | Team Lead | Stages 3 and 5 | No single view of a team member |
| L3 | Propose an update | Team Lead | Stage 4 | Corrections lost in email |
| L4 | Track my proposals | Team Lead | Stage 9 | No visibility of what happened to a correction |
| L5 | Monitor the chapter and propose | Chapter Lead | Stages 2 to 4 | Chapter structure kept in personal spreadsheets |
| L6 | Monitor the tribe and propose | Tribe Lead | Stages 2 to 4 | No live view across chapters |
| H1 | Review headcount and diversity | HRBP | Stage 2 | Diversity figures compiled by hand |
| H2 | Validate people data | HRBP | Stages 3, 5 and 6 | HR and WFM records drift apart |
| H3 | Stage a change proposal | HRBP | Stage 4 | HR changes reach WFM late |
| H4 | Report on people and movements | HRBP | Stage 8 | Report compilation is manual |
| H5 | Track my proposals | HRBP | Stage 9 | No visibility of HR corrections |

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

**Branches and states**

| Branch | From | What happens | Frame |
|---|---|---|---|
| Error: SSO doesn't respond | W1.1 | Error with Try again | `pages/login--error.html` |
| Error: No role assigned yet | W1.1 | Ask an Admin for an invite | `pages/login--no-access.html` |
| State: Session expired | W1.1 | Signed out after 30 minutes | `pages/login--expired.html` |
| Error: Opens an Admin-only page | W1.2 | Access denied, links back | `access-denied.html` |

### W2 · Understand the workforce

- **Goal:** see headcount, segmentation, skills, movements and locations at a glance.
- **Trigger:** the start of the day, or a question from leadership.
- **Rule:** every number links to the list behind it; filters apply to every tab.

| Step | Analyst action | System response | Frame |
|---|---|---|---|
| W2.1 | Reads the overview | KPI tiles, headcount by area and centre, "Needs your attention" | `dashboard.html` |
| W2.2 | Opens **Segmentation** | Staff by area, team, role level and family | `dashboard--segmentation.html` |
| W2.3 | Opens **Skills & gaps** | Required against available agents, largest gap first | `dashboard--skills.html` |
| W2.3a | Selects **Find staff** on a short skill | Available agents with that secondary skill, good fits first | `dashboard--skills-find.html` |
| W2.3b | Ticks staff | Selection bar: Move N to the skill | `dashboard--skills-find--selected.html` |
| W2.3c | Selects Move | Suggested team leaders, effective date | `dashboard--skills-find--confirm.html` |
| W2.3d | Submits for approval | Toast; gap after moves updates | `dashboard--skills-find--done.html` |
| W2.4 | Opens **Movements** | Active rotations, ending soon, recent movements | `dashboard--movements.html` |
| W2.5 | Opens **Org & locations** | Reporting structure and headcount by centre | `dashboard--org.html` |
| W2.6 | Opens **Devices & connectivity** | Device and internet mix for WFH planning | `dashboard--devices.html` |
| W2.7 | Opens **Team leaders** | Station, segment, agents against 15, unit lead, gender | `dashboard--team-leaders.html` |
| W2.8 | Opens **Unit leads** | Each unit's lead, BP lead, team leaders, agents and centres | `dashboard--unit-leads.html` |

**Branches and states**

| Branch | From | What happens | Frame |
|---|---|---|---|
| Open all filters | W2.1 | Fourteen more filters in a panel; they follow you across tabs | `dashboard--filters.html` |
| Apply filters | Filters open | KPIs and charts recalculate; chips show what's applied | `dashboard--filtered.html` |
| Loading | Any tab | Skeleton tiles and charts | `dashboard--loading.html` |
| Error: Dashboard fails to load | W2.1 | Error with Try again | `dashboard--error.html` |

**Hand-off:** a KPI or "Find staff" link → W3 with that filter applied.

### W3 · Find staff

- **Goal:** locate a person or a group quickly.
- **Trigger:** a question about someone, or a group to update.
- **Rule:** search by name or staff number; filter by team, unit, band, skill, contract and work mode (persona Stage 3).

| Step | Analyst action | System response | Frame |
|---|---|---|---|
| W3.1 | Opens **Workforce inventory** | Staff table with status, team, centre and skill | `inventory.html` |
| W3.2 | Opens the inventory's own **Filters** (PIP included) | Panel opens on the inventory; it does not go to the dashboard | `inventory--filters.html` |
| W3.3 | Searches or filters | Results narrow; chips show the filters | `inventory--filtered.html` |
| W3.3 | Selects a name | Opens the profile | → W4.1 |

**Branches and states**

| Branch | From | What happens | Frame |
|---|---|---|---|
| No results | W3.2 | Empty state with Clear filters and Register staff | `inventory--no-results.html` |
| Loading | W3.1 | Skeleton rows | `inventory--loading.html` |
| Select rows | W3.1 | Bulk action bar | → W6.1 |
| Error: Inventory fails to load | W3.1 | Error with Try again | `inventory--error.html` |

### W4 · Review a profile and its history

- **Goal:** one complete view of a person, including how they got here.
- **Trigger:** a name selected in W3, W2 or a request.
- **Rule:** PLWD details are sensitive: visible to WFM, Admin, leads and HRBPs, and every view is logged.

| Step | Analyst action | System response | Frame |
|---|---|---|---|
| W4.1 | Reads the overview | Employment, location and equipment, accessibility | `profile.html` |
| W4.2 | Opens **Role & reporting** | Current assignment and the reporting chain | `profile--role.html` |
| W4.3 | Opens **Skills & notes** | Core and additional skills, certification, notes | `profile--skills.html` |
| W4.4 | Opens **History** | Monthly snapshot swimlanes and the movement log | `profile--history.html` |

**Hand-off:** Edit profile → W5.1. Log movement → W5.4.

**Branches and states**

| Branch | From | What happens | Frame |
|---|---|---|---|
| Error: Profile fails to load | W4.1 | Error with Try again | `profile--error.html` |
| Error: Staff number doesn't exist | W4.1 | Not found, back to inventory | `profile--not-found.html` |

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

**Branches and states**

| Branch | From | What happens | Frame |
|---|---|---|---|
| Error: Leaves required fields empty | W5.1 | Inline errors; nothing sent | `profile--edit-invalid.html` |
| Error: Submit fails | W5.2 | Edits kept, Try again | `profile--submit-failed.html` |
| Error: End date before start date | W5.4 | Inline error in the modal | `movements--log-invalid.html` |
| State: No movements in the period | W5.3 | Empty state, widen the range | `movements--empty.html` |
| Error: Movements fail to load | W5.3 | Error with Try again | `movements--error.html` |

### W6 · Bulk update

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
| State: One person skipped | W6.3 | 2 of 3 sent; Arthur has a change waiting | `inventory--bulk-partial.html` |

### W7 · Plan a reshuffle

- **Goal:** place people with the right team leader and balance teams.
- **Trigger:** a restructure or a team leader at capacity.
- **Entry point:** the Reshuffle planner is not in the sidebar. It opens from the bulk-action bar after staff are ticked in Workforce inventory, and the sidebar keeps Workforce inventory highlighted.
- **Rule:** the planner suggests; the analyst decides. Balancing rules shown (capacity of 12, avoid returning to a previous team leader, skill match, same centre) are examples until confirmed.

| Step | Analyst action | System response | Frame |
|---|---|---|---|
| W7.1 | Ticks the staff to move in Workforce inventory | Bulk-action bar docks at the bottom with the count | `inventory--selected.html` |
| W7.2 | Chooses **Reshuffle** in the bar | Planner opens with suggestions per person, a capacity meter and reasons | `reshuffle.html` |
| W7.3 | Chooses a team leader for each | Selected suggestion highlighted | `reshuffle.html` |
| W7.4 | Submits | One change request per move | → W9 |

**Branches and states**

| Branch | From | What happens | Frame |
|---|---|---|---|
| Error: No team leader has room | W7.3 | Choose another team | `reshuffle--no-capacity.html` |
| Error: Suggestions fail to load | W7.2 | Error with Try again | `reshuffle--error.html` |

### W8 · Report

- **Goal:** produce standard reports without compiling them by hand.
- **Trigger:** a weekly or monthly report, or an ad hoc request.
- **Rule:** reports use the same filters and snapshot month as the dashboard.

| Step | Analyst action | System response | Frame |
|---|---|---|---|
| W8.1 | Opens **Reports**, picks one from the library | Preview with the chart and table | `reports.html` |
| W8.2 | Sets the month and filters, then exports | Downloads CSV, Excel or PDF | `reports.html` |

**Branches and states**

| Branch | From | What happens | Frame |
|---|---|---|---|
| Error: Reports fail to load | W8.1 | Error with Try again | `reports--error.html` |
| Error: Export fails | W8.2 | Toast; filters kept | `reports--export-failed.html` |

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

**Branches and states**

| Branch | From | What happens | Frame |
|---|---|---|---|
| State: Nothing waiting | W9.1 | Empty state | `requests--empty.html` |
| Error: Requests fail to load | W9.1 | Error with Try again | `requests--error.html` |

### W10 · Register one new staff member

- **Goal:** Add a new joiner with the right family, team leader and contract.
- **Trigger:** A new joiner from HR or a new intake
- **Rule:** Family, unit lead and BP lead always come from the team leader. Admin approves new records.

| Step | Action | System response | Frame |
|---|---|---|---|
| W10.1 | Selects Register staff | Own page, Individual tab, step 1 of 3 | `register.html` |
| W10.2 | Fills in details | RSO/CCD Yes adds region, town, location; team leaders for the chosen centre | `register--rso.html` |
| W10.3 | Selects Next | Family, unit lead, BP lead, area and team from the team leader | `register--step2.html` |
| W10.4 | Selects Next | Device, status, band, contract, work mode, join date | `register--step3.html` |
| W10.5 | Submits for approval | Reference REG-EK…; Admin notified | `register--done.html` |

**Branches and states**

| Branch | From | What happens | Frame |
|---|---|---|---|
| Error: Duplicate staff number or wrong email | W10.2 | Inline errors, Next blocked | `register--invalid.html` |

---

### W11 · Register staff in bulk

- **Goal:** Add a whole intake from one spreadsheet.
- **Trigger:** A new intake of agents
- **Rule:** Rows with errors are left out unless fixed. The batch goes to Admin as one request.

| Step | Action | System response | Frame |
|---|---|---|---|
| W11.1 | Opens Bulk upload | Drop zone, template and sample file | `register--bulk.html` |
| W11.2 | Uploads the spreadsheet | Rows checked; hierarchy filled from each team leader | `register--bulk-review.html` |
| W11.3 | Shows errors only | Duplicates, missing fields, invalid values | `register--bulk-errors.html` |
| W11.4 | Fixes a row | Edits the row; it is checked again | `register--bulk-fix.html` |
| W11.5 | Submits the valid rows | Onboarding batch ONB-…, pending approval; Admin notified | `register--bulk-done.html` |

**Branches and states**

| Branch | From | What happens | Frame |
|---|---|---|---|
| Error: Wrong file or missing columns | W11.2 | File rejected, nothing uploaded | `register--bulk-file-error.html` |

---

## 4. Admin journeys

Frames in this section are in `pages/admin/`. A6 to A10 cover the screens Admin shares with the WFM Analyst (sign-in, dashboard, inventory, profile, reshuffle, reports), with the Admin navigation.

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
| State: Queue is empty | A1.1 | You're all caught up | `approvals--empty.html` |
| Error: Returns without a comment | A1.2 | Comment required error | `approvals--return-invalid.html` |
| Error: Queue fails to load | A1.1 | Error with Try again | `approvals--error.html` |

### A2 · Manage access

- **Goal:** control who uses the portal, what they can do and whose records they see.
- **Trigger:** a new joiner to WFM, or a role change.
- **Rule:** six roles. Admin and WFM Analyst are designed; HR, BP Lead, Unit Lead and Team Lead are planned and shown as such.

| Step | Admin action | System response | Frame |
|---|---|---|---|
| A2.1 | Opens **Users & access** | Users with role, scope and status | `access.html` |
| A2.2 | Opens **Roles** | Permission matrix for all six roles | `access--roles.html` |
| A2.3 | Selects **Invite user** | Drawer: person, role, data scope | `access--invite.html` |

**Branches and states**

| Branch | From | What happens | Frame |
|---|---|---|---|
| Error: Invites an existing user | A2.3 | Inline error, edit the user instead | `access--invite-invalid.html` |
| Error: Users fail to load | A2.1 | Error with Try again | `access--error.html` |

### A3 · Maintain reference data

- **Goal:** keep the lists every form and filter uses (skills, teams, functional areas, call centres, bands, balancing rules) consistent.
- **Trigger:** a new skill or team.
- **Rule:** values in use can be retired, not deleted.

| Step | Admin action | System response | Frame |
|---|---|---|---|
| A3.1 | Opens **Reference data** | Skills catalogue with required headcount and staff with the skill; tabs for the other lists | `reference-data.html` |

**Branches and states**

| Branch | From | What happens | Frame |
|---|---|---|---|
| Error: Lists fail to load | A3.1 | Error with Try again | `reference-data--error.html` |

### A4 · Audit

- **Goal:** answer "who changed what, when, and who approved it".
- **Trigger:** a query, a dispute, a periodic review.
- **Rule:** every change, approval and sensitive view is logged.

| Step | Admin action | System response | Frame |
|---|---|---|---|
| A4.1 | Opens **Audit log** | Entries with when, user, action and details; entries can't be edited or deleted | `audit-log.html` |

**Branches and states**

| Branch | From | What happens | Frame |
|---|---|---|---|
| State: Search finds nothing | A4.1 | No entries match | `audit-log--no-results.html` |
| Error: Log fails to load | A4.1 | Error with Try again | `audit-log--error.html` |

### A5 · Change records directly

- **Goal:** make an urgent or corrective change without waiting.
- **Trigger:** a correction, or an instruction from leadership.
- **Rule:** Admin changes apply straight away and are written to the audit log (A4).

| Step | Admin action | System response | Frame |
|---|---|---|---|
| A5.1 | Edits a profile | Same drawer as W5.1, button reads **Save change** | `profile--edit.html` |
| A5.2 | Saves | Toast: change saved and audited | `profile--submitted.html` |
| A5.3 | Bulk updates | Same as W6.2, applies directly | `inventory--bulk.html`, `inventory--bulk-done.html` |
| A5.4 | Logs a movement | Same as W5.4 | `movements--log.html` |

**Branches and states**

| Branch | From | What happens | Frame |
|---|---|---|---|
| Error: Leaves required fields empty | A5.1 | Inline errors; nothing saved | `profile--edit-invalid.html` |
| Error: Save fails | A5.2 | Edits kept, Try again | `profile--submit-failed.html` |
| State: One person skipped | A5.4 | 2 of 3 saved | `inventory--bulk-partial.html` |
| Error: End date before start date | A5.1 | Inline error in the modal | `movements--log-invalid.html` |
| Alternate: Opens Movements | A5.1 | All movements | `movements.html` |
| State: No movements in the period | A5.1 | Empty state | `movements--empty.html` |
| Error: Movements fail to load | A5.1 | Error with Try again | `movements--error.html` |

### A6 · Access the portal

- **Goal:** get to the workforce data and the Admin tools.
- **Trigger:** opens Staff Segmentation from the CX Intranet.
- **Rule:** Same sign-in as the WFM Analyst. The role decides the navigation.

| Step | Admin action | System response | Frame |
|---|---|---|---|
| A6.1 | Selects Sign in with Safaricom SSO | Authenticates and reads the role | `pages/login.html` |
| A6.2 | Arrives | Dashboard with the Admin navigation, Approvals and Administration | `dashboard.html` |

**Branches and states**

| Branch | From | What happens | Frame |
|---|---|---|---|
| Error: SSO doesn't respond | A6.1 | Error with Try again | `pages/login--error.html` |
| Error: No role assigned yet | A6.1 | Ask an Admin for an invite | `pages/login--no-access.html` |
| State: Session expired | A6.1 | Signed out after 30 minutes | `pages/login--expired.html` |

### A7 · Understand the workforce

- **Goal:** see headcount, segmentation, skills, movements and locations at a glance.
- **Trigger:** start of the day, or a question from leadership.
- **Rule:** Same dashboard as the WFM Analyst, with the Admin navigation.

| Step | Admin action | System response | Frame |
|---|---|---|---|
| A7.1 | Reads the overview | KPI tiles, headcount charts, Needs your attention | `dashboard.html` |
| A7.2 | Opens Segmentation | Staff by area, team, level and family | `dashboard--segmentation.html` |
| A7.3 | Opens Skills & gaps | Required against available | `dashboard--skills.html` |
| A7.3a | Selects Find staff | Agents who can cover the gap | `dashboard--skills-find.html` |
| A7.3b | Ticks three staff | Selection bar | `dashboard--skills-find--selected.html` |
| A7.3c | Selects Move | Suggested team leaders | `dashboard--skills-find--confirm.html` |
| A7.3d | Applies the moves | Gap after moves; applied directly | `dashboard--skills-find--done.html` |
| A7.4 | Opens Movements | Rotations, ending soon, recent movements | `dashboard--movements.html` |
| A7.5 | Opens Org & locations | Centres, work mode, team leaders | `dashboard--org.html` |
| A7.6 | Opens Devices & connectivity | Devices and internet | `dashboard--devices.html` |
| A7.7 | Opens Team leaders | Agents per team leader | `dashboard--team-leaders.html` |
| A7.8 | Opens Unit leads | Leads per unit and BP lead | `dashboard--unit-leads.html` |

**Branches and states**

| Branch | From | What happens | Frame |
|---|---|---|---|
| Alternate: Opens all filters | A7.1 | Fourteen more filters in a panel | `dashboard--filters.html` |
| Alternate: Applies filters | A7.1 | KPIs and charts recalculate | `dashboard--filtered.html` |
| State: Dashboard loading | A7.1 | Skeletons | `dashboard--loading.html` |
| Error: Dashboard fails to load | A7.1 | Error with Try again | `dashboard--error.html` |

### A8 · Find staff and review a profile

- **Goal:** locate a person and see their full record and history.
- **Trigger:** a question, a request to approve, or an audit query.
- **Rule:** Every profile view is logged. PLWD details are visible to WFM, Admin, leads and HRBPs.

| Step | Admin action | System response | Frame |
|---|---|---|---|
| A8.1 | Opens Workforce inventory | Staff table | `inventory.html` |
| A8.2 | Opens the inventory's own Filters (PIP included) | Panel opens on the inventory | `inventory--filters.html` |
| A8.3 | Searches or filters | Results narrow | `inventory--filtered.html` |
| A8.3 | Opens a profile | Overview | `profile.html` |
| A8.4 | Opens Role & reporting | Assignment and reporting chain | `profile--role.html` |
| A8.5 | Opens Skills & notes | Skills that fit without scrolling, notes | `profile--skills.html` |
| A8.6 | Opens History | Monthly snapshots and the movement log | `profile--history.html` |

**Branches and states**

| Branch | From | What happens | Frame |
|---|---|---|---|
| Alternate: Selects three rows | A8.2 | Bulk bar (A5) | `inventory--selected.html` |
| Alternate: Nobody matches | A8.2 | Clear filters or register staff | `inventory--no-results.html` |
| State: Inventory loading | A8.1 | Skeleton rows | `inventory--loading.html` |
| Error: Inventory fails to load | A8.1 | Error with Try again | `inventory--error.html` |
| Error: Profile fails to load | A8.3 | Error with Try again | `profile--error.html` |
| Error: Staff number doesn't exist | A8.3 | Not found | `profile--not-found.html` |

### A9 · Plan a reshuffle

- **Goal:** place people with the right team leader and balance teams.
- **Trigger:** a restructure or a team leader at capacity.
- **Rule:** Admin moves apply directly and are written to the audit log.

| Step | Admin action | System response | Frame |
|---|---|---|---|
| A9.1 | Ticks the staff in Workforce inventory and chooses **Reshuffle** | Bulk-action bar docks with the count | `inventory--selected.html` |
| A9.2 | Chooses a team leader for each | Suggestions with capacity and reasons | `reshuffle.html` |
| A9.3 | Applies the moves | Saved directly and audited | `inventory--bulk-done.html` |

**Branches and states**

| Branch | From | What happens | Frame |
|---|---|---|---|
| Error: No team leader has room | A9.2 | Choose another team | `reshuffle--no-capacity.html` |
| Error: Suggestions fail to load | A9.2 | Error with Try again | `reshuffle--error.html` |

### A10 · Report

- **Goal:** produce standard reports without compiling them by hand.
- **Trigger:** a weekly or monthly report.
- **Rule:** Reports use the same filters and snapshot month as the dashboard.

| Step | Admin action | System response | Frame |
|---|---|---|---|
| A10.1 | Picks a report, sets the month and exports | CSV, Excel or PDF | `reports.html` |

**Branches and states**

| Branch | From | What happens | Frame |
|---|---|---|---|
| Error: Reports fail to load | A10.1 | Error with Try again | `reports--error.html` |
| Error: Export fails | A10.1 | Toast; filters kept | `reports--export-failed.html` |

---

### A11 · Register one new staff member

- **Goal:** Add a new joiner directly.
- **Trigger:** A new joiner from HR
- **Rule:** Admin records apply directly and are written to the audit log.

| Step | Action | System response | Frame |
|---|---|---|---|
| A11.1 | Selects Register staff | Own page, Individual tab, step 1 of 3 | `register.html` |
| A11.2 | Fills in details | RSO/CCD Yes adds region, town, location | `register--rso.html` |
| A11.3 | Selects Next | Mapped from the team leader | `register--step2.html` |
| A11.4 | Selects Next | Device and contract | `register--step3.html` |
| A11.5 | Saves the staff record | Added to the inventory and audited | `register--done.html` |

**Branches and states**

| Branch | From | What happens | Frame |
|---|---|---|---|
| Error: Duplicate staff number or wrong email | A11.2 | Inline errors, Next blocked | `register--invalid.html` |

---

### A12 · Register staff in bulk

- **Goal:** Add a whole intake from one spreadsheet.
- **Trigger:** A new intake of agents
- **Rule:** Rows with errors are left out unless fixed. Saved records are audited.

| Step | Action | System response | Frame |
|---|---|---|---|
| A12.1 | Opens Bulk upload | Drop zone, template and sample file | `register--bulk.html` |
| A12.2 | Uploads the spreadsheet | Rows checked; hierarchy filled from each team leader | `register--bulk-review.html` |
| A12.3 | Shows errors only | Duplicates, missing fields, invalid values | `register--bulk-errors.html` |
| A12.4 | Fixes a row | Edits the row; it is checked again | `register--bulk-fix.html` |
| A12.5 | Saves the valid rows | Batch ONB-… added to the inventory | `register--bulk-done.html` |

**Branches and states**

| Branch | From | What happens | Frame |
|---|---|---|---|
| Error: Wrong file or missing columns | A12.2 | File rejected, nothing uploaded | `register--bulk-file-error.html` |

---

### A13 · Verify a lead's or HRBP's proposal

- **Goal:** Check a proposal from the field before it reaches the record.
- **Trigger:** A proposal from a Team, Chapter or Tribe Lead or an HRBP in Approvals
- **Rule:** Only WFM Admin commits a change. Leads and HRBPs never change the record directly.

| Step | Action | System response | Frame |
|---|---|---|---|
| A13.1 | Opens Approvals | Proposals sit in the same queue, with who proposed them | `approvals.html` |
| A13.2 | Opens PR-2041 from Peter | Proposed change, checks, note from the lead | `approvals--review-proposal.html` |
| A13.3 | Approves | Record updates on the effective date; the lead is notified | `approvals--approved.html` |

**Branches and states**

| Branch | From | What happens | Frame |
|---|---|---|---|
| Error: Returns without a comment | A13.2 | Comment required error | `approvals--return-invalid.html` |

---

## 5. Lead journeys (Team, Chapter and Tribe Lead)

View only within their scope. They edit visible fields to propose updates; WFM Admin approves every proposal.

### L1 · Monitor my team

- **Goal:** See team capacity, skills and who's away, live.
- **Trigger:** Start of a shift, or a question from the chapter lead
- **Rule:** View only. A Team Lead sees their own team; a Chapter Lead their chapter; a Tribe Lead their tribe.

| Step | Action | System response | Frame |
|---|---|---|---|
| L1.1 | Opens the team dashboard | Headcount, available, unavailable, needs your attention | `lead/dashboard.html` |
| L1.2 | Opens Skills & gaps | Required against available for the team's skills | `lead/dashboard--skills.html` |
| L1.3 | Opens Who's away | Leave and secondments, who returns soon | `lead/dashboard--movements.html` |

**Branches and states**

| Branch | From | What happens | Frame |
|---|---|---|---|
| State: Dashboard loading | L1.1 | Skeletons | `lead/dashboard--loading.html` |
| Error: Dashboard fails to load | L1.1 | Error with Try again | `lead/dashboard--error.html` |
| Error: Opens a WFM-only page | L1.1 | Access denied, links to My proposals | `lead/access-denied.html` |

### L2 · Find someone in my team

- **Goal:** Open the profile of someone in the team.
- **Trigger:** A question about a team member
- **Rule:** Leads see nothing outside their scope: no people, call centres or team leaders from other teams. PLWD is visible and views are logged.

| Step | Action | System response | Frame |
|---|---|---|---|
| L2.1 | Opens My team | Read-only list of the team | `lead/inventory.html` |
| L2.2 | Filters to unavailable staff | Results narrow, chips show the filter | `lead/inventory--filtered.html` |
| L2.3 | Opens a profile | Overview with PLWD details | `lead/profile.html` |
| L2.4 | Opens Role & reporting | Assignment and reporting chain | `lead/profile--role.html` |
| L2.5 | Opens Skills & notes | Core and secondary skill | `lead/profile--skills.html` |

**Branches and states**

| Branch | From | What happens | Frame |
|---|---|---|---|
| Alternate: Nobody matches | L2.2 | Clear search and filters | `lead/inventory--no-results.html` |
| Error: List fails to load | L2.1 | Error with Try again | `lead/inventory--error.html` |
| Error: Opens someone in another team | L2.3 | Outside your scope | `lead/profile--out-of-scope.html` |

### L3 · Propose an update

- **Goal:** Fix a skill, queue, work mode or team leader that is wrong on the ground.
- **Trigger:** A skill passed, a queue move or a reporting correction
- **Rule:** Leads can't commit changes. Nothing changes until WFM Admin approves.

| Step | Action | System response | Frame |
|---|---|---|---|
| L3.1 | Selects Propose update | Drawer with the fields a lead can edit | `lead/profile--edit.html` |
| L3.2 | Changes two fields | Changed badges and a before and after list | `lead/profile--edit-changes.html` |
| L3.3 | Submits to WFM Admin | Toast; pending banner on the profile | `lead/profile--submitted.html` |

**Branches and states**

| Branch | From | What happens | Frame |
|---|---|---|---|
| Error: No reason, backdated date | L3.2 | Inline errors; nothing sent | `lead/profile--edit-invalid.html` |
| Error: Send fails | L3.3 | Edits kept, Try again | `lead/profile--submit-failed.html` |

### L4 · Track my proposals

- **Goal:** Know what's waiting, what went through and what came back.
- **Trigger:** The header bell, or after proposing
- **Rule:** A returned proposal always carries WFM Admin's reason.

| Step | Action | System response | Frame |
|---|---|---|---|
| L4.1 | Opens My proposals | Waiting: PR-2041, PR-2038 | `lead/proposals.html` |
| L4.2 | Opens Approved | PR-2033 | `lead/proposals--approved.html` |
| L4.3 | Opens Returned | PR-2029 with WFM Admin's reason | `lead/proposals--returned.html` |
| L4.4 | Opens All | Every proposal | `lead/proposals--all.html` |

**Branches and states**

| Branch | From | What happens | Frame |
|---|---|---|---|
| State: Nothing waiting | L4.1 | Empty state | `lead/proposals--empty.html` |
| Error: Proposals fail to load | L4.1 | Error with Try again | `lead/proposals--error.html` |

### L5 · Chapter Lead: monitor the chapter and propose

- **Goal:** See every team in the chapter and correct what's wrong.
- **Trigger:** A weekly chapter review
- **Rule:** Same screens as the Team Lead, scoped to the chapter (unit).

| Step | Action | System response | Frame |
|---|---|---|---|
| L5.1 | Opens the chapter dashboard | Social Media Care headcount and status | `chapter/dashboard.html` |
| L5.2 | Opens Teams | Team leaders, agents per team, over 15 | `chapter/dashboard--team-leaders.html` |
| L5.3 | Opens My chapter | Read-only list of the chapter | `chapter/inventory.html` |
| L5.4 | Opens a profile | Someone in another team of the chapter | `chapter/profile.html` |
| L5.5 | Proposes a queue move | Drawer with the change | `chapter/profile--edit.html` |
| L5.6 | Submits | Pending banner | `chapter/profile--submitted.html` |
| L5.7 | Checks My proposals | PR-2042 waiting | `chapter/proposals.html` |

**Branches and states**

| Branch | From | What happens | Frame |
|---|---|---|---|


### L6 · Tribe Lead: monitor the tribe and propose

- **Goal:** See every chapter and team in the tribe.
- **Trigger:** A monthly tribe review
- **Rule:** Same screens as the Team Lead, scoped to the tribe (BP lead).

| Step | Action | System response | Frame |
|---|---|---|---|
| L6.1 | Opens the tribe dashboard | Digital Touchpoints headcount and status | `tribe/dashboard.html` |
| L6.2 | Opens Chapters | Chapter leads, team leaders and agents | `tribe/dashboard--unit-leads.html` |
| L6.3 | Opens Teams | Team leaders in the tribe | `tribe/dashboard--team-leaders.html` |
| L6.4 | Opens My tribe | Read-only list of the tribe | `tribe/inventory.html` |
| L6.5 | Opens a profile | Someone in the tribe | `tribe/profile.html` |
| L6.6 | Proposes a skill update | Drawer with the change | `tribe/profile--edit.html` |
| L6.7 | Submits | Pending banner | `tribe/profile--submitted.html` |
| L6.8 | Checks My proposals | PR-2040 waiting | `tribe/proposals.html` |

**Branches and states**

| Branch | From | What happens | Frame |
|---|---|---|---|


---

## 6. HR Business Partner journeys

View only across Customer Operations. Contract, band, reporting line and status edits are staged as proposals for WFM Admin.

### H1 · Review headcount and diversity

- **Goal:** See headcount, diversity and structure across Customer Operations.
- **Trigger:** A people review or a leadership question
- **Rule:** View only across Customer Operations.

| Step | Action | System response | Frame |
|---|---|---|---|
| H1.1 | Opens the dashboard | Headcount, availability, joiners, PIP | `hrbp/dashboard.html` |
| H1.2 | Opens Headcount & diversity | Family, area, gender, contract | `hrbp/dashboard--segmentation.html` |
| H1.3 | Opens Movements | Who's away and recent changes | `hrbp/dashboard--movements.html` |
| H1.4 | Opens Org & locations | Reporting structure and centres | `hrbp/dashboard--org.html` |

**Branches and states**

| Branch | From | What happens | Frame |
|---|---|---|---|
| State: Dashboard loading | H1.1 | Skeletons | `hrbp/dashboard--loading.html` |
| Error: Dashboard fails to load | H1.1 | Error with Try again | `hrbp/dashboard--error.html` |
| Error: Opens a WFM-only page | H1.1 | Access denied | `hrbp/access-denied.html` |

### H2 · Validate people data

- **Goal:** Check contracts, reporting lines and status against HR records.
- **Trigger:** A contract review, a dispute or an audit
- **Rule:** HRBPs see diversity flags; accommodation details stay with WFM and Admin.

| Step | Action | System response | Frame |
|---|---|---|---|
| H2.1 | Opens Workforce inventory | Every record, read only | `hrbp/inventory.html` |
| H2.2 | Opens Filters | Contract FTC | `hrbp/inventory--filters.html` |
| H2.3 | Applies filters | FTC staff in Care Operations | `hrbp/inventory--filtered.html` |
| H2.4 | Opens a profile | Overview with band and contract | `hrbp/profile.html` |
| H2.5 | Opens Role & reporting | Reporting chain | `hrbp/profile--role.html` |
| H2.6 | Opens History | Monthly snapshots and the movement log | `hrbp/profile--history.html` |

**Branches and states**

| Branch | From | What happens | Frame |
|---|---|---|---|
| Alternate: Opens Skills & notes | H2.4 | Skills, read only | `hrbp/profile--skills.html` |
| Alternate: Nobody matches | H2.3 | Clear search and filters | `hrbp/inventory--no-results.html` |
| State: Inventory loading | H2.1 | Skeleton rows | `hrbp/inventory--loading.html` |
| Error: Inventory fails to load | H2.1 | Error with Try again | `hrbp/inventory--error.html` |
| Error: Profile fails to load | H2.4 | Error with Try again | `hrbp/profile--error.html` |

### H3 · Stage a change proposal

- **Goal:** Correct contract type, band, reporting line or status through WFM Admin.
- **Trigger:** A signed contract letter, a band review or a status change
- **Rule:** HRBPs stage changes; only WFM Admin commits them to the record.

| Step | Action | System response | Frame |
|---|---|---|---|
| H3.1 | Selects Propose update | Contract, band, team leader and status | `hrbp/profile--edit.html` |
| H3.2 | Changes contract and band | Changed badges and a before and after list | `hrbp/profile--edit-changes.html` |
| H3.3 | Submits to WFM Admin | Toast; pending banner | `hrbp/profile--submitted.html` |

**Branches and states**

| Branch | From | What happens | Frame |
|---|---|---|---|
| Error: No reason, backdated date | H3.2 | Inline errors; nothing sent | `hrbp/profile--edit-invalid.html` |
| Error: Send fails | H3.3 | Edits kept, Try again | `hrbp/profile--submit-failed.html` |

### H4 · Report on people and movements

- **Goal:** Export headcount, diversity and movement reports.
- **Trigger:** A monthly people report
- **Rule:** Reports use the same data and snapshot month as the dashboard.

| Step | Action | System response | Frame |
|---|---|---|---|
| H4.1 | Opens Reports | Headcount by family, diversity, history | `hrbp/reports.html` |
| H4.2 | Opens Movements | Six months of changes | `hrbp/movements.html` |

**Branches and states**

| Branch | From | What happens | Frame |
|---|---|---|---|
| Error: Reports fail to load | H4.1 | Error with Try again | `hrbp/reports--error.html` |
| Error: Export fails | H4.1 | Toast; filters kept | `hrbp/reports--export-failed.html` |
| State: No movements match | H4.2 | Empty state | `hrbp/movements--empty.html` |
| Error: Movements fail to load | H4.2 | Error with Try again | `hrbp/movements--error.html` |

### H5 · Track my proposals

- **Goal:** Follow staged changes to approval.
- **Trigger:** The header bell, or after proposing
- **Rule:** A returned proposal always carries WFM Admin's reason.

| Step | Action | System response | Frame |
|---|---|---|---|
| H5.1 | Opens My proposals | Waiting: PR-2046, PR-2045 | `hrbp/proposals.html` |
| H5.2 | Opens Approved | PR-2037 | `hrbp/proposals--approved.html` |
| H5.3 | Opens Returned | PR-2030 with WFM Admin's reason | `hrbp/proposals--returned.html` |
| H5.4 | Opens All | Every proposal | `hrbp/proposals--all.html` |

**Branches and states**

| Branch | From | What happens | Frame |
|---|---|---|---|
| State: Nothing waiting | H5.1 | Empty state | `hrbp/proposals--empty.html` |
| Error: Proposals fail to load | H5.1 | Error with Try again | `hrbp/proposals--error.html` |

---

## 7. Coverage check

All 222 pages belong to a journey. A screen used by two journeys is counted once, in the first: the sign-in states sit in W1 and are reused in A6.

| Journey | Frames | Happy path | Alternate | Error | State |
|---|---|---|---|---|---|
| W1 Access the portal | 5 | 1 | 0 | 3 | 1 |
| W2 Understand the workforce | 16 | 12 | 2 | 1 | 1 |
| W3 Find staff | 6 | 3 | 1 | 1 | 1 |
| W4 Review a profile and its history | 6 | 4 | 0 | 2 | 0 |
| W5 Update a record | 9 | 4 | 0 | 4 | 1 |
| W6 Bulk update | 4 | 3 | 0 | 0 | 1 |
| W10 Register one new staff member | 6 | 5 | 0 | 1 | 0 |
| W11 Register staff in bulk | 6 | 5 | 0 | 1 | 0 |
| W7 Plan a reshuffle | 3 | 1 | 0 | 2 | 0 |
| W8 Report | 3 | 1 | 0 | 2 | 0 |
| W9 Track change requests | 6 | 3 | 0 | 2 | 1 |
| A1 Approve changes | 7 | 3 | 1 | 2 | 1 |
| A2 Manage access | 5 | 3 | 0 | 2 | 0 |
| A3 Maintain reference data | 2 | 1 | 0 | 1 | 0 |
| A4 Audit | 3 | 1 | 0 | 1 | 1 |
| A5 Change records directly | 12 | 4 | 2 | 4 | 2 |
| A6 Access the portal | 0 | 0 | 0 | 0 | 0 |
| A7 Understand the workforce | 16 | 12 | 2 | 1 | 1 |
| A8 Find staff and review a profile | 13 | 7 | 2 | 3 | 1 |
| A9 Plan a reshuffle | 3 | 1 | 0 | 2 | 0 |
| A10 Report | 3 | 1 | 0 | 2 | 0 |
| A11 Register one new staff member | 6 | 5 | 0 | 1 | 0 |
| A12 Register staff in bulk | 6 | 5 | 0 | 1 | 0 |
| A13 Verify a lead's or HRBP's proposal | 1 | 1 | 0 | 0 | 0 |
| L1 Monitor my team | 6 | 3 | 0 | 2 | 1 |
| L2 Find someone in my team | 8 | 5 | 1 | 2 | 0 |
| L3 Propose an update | 5 | 3 | 0 | 2 | 0 |
| L4 Track my proposals | 6 | 4 | 0 | 1 | 1 |
| L5 Chapter Lead: monitor the chapter and propose | 7 | 7 | 0 | 0 | 0 |
| L6 Tribe Lead: monitor the tribe and propose | 8 | 8 | 0 | 0 | 0 |
| H1 Review headcount and diversity | 7 | 4 | 0 | 2 | 1 |
| H2 Validate people data | 11 | 6 | 2 | 2 | 1 |
| H3 Stage a change proposal | 5 | 3 | 0 | 2 | 0 |
| H4 Report on people and movements | 6 | 2 | 0 | 3 | 1 |
| H5 Track my proposals | 6 | 4 | 0 | 1 | 1 |
| **Total** | **222** | | | | |

## 8. Open points to flag in Figma

These are assumptions from `README.md`. Mark them with a sticky note on the relevant frame until they're confirmed:

1. WFM Admin approves everything, including proposals from leads and HRBPs (A1, A13).
2. WFM Analyst changes go to approval; Admin changes apply directly (W5, W6, A5).
3. The reshuffle balancing rules are examples (W7).
4. Sample data is the MVP's 10 staff; the "Segmentation & Headcount DB" workbook hasn't been shared yet (all frames).

Confirmed by Andre on 9 Dec 2026, so no sticky note needed:

- Scope: Tribe Lead = everyone under a BP lead, Chapter Lead = a unit (family), Team Lead = direct reports, HRBP = all of Customer Operations. Leads see nothing outside their scope (L1–L6).
- Bands: I is the lowest (CEEs), then H, then G (H3).
- PLWD is visible to every lead and the HRBP (L2, H2).
