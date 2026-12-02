"""Movements, reshuffle planner, reports, change requests (WFM) and the Admin-only screens."""
from icons import icon
from ui import (write, page_header, field, select, text_input, datefield, table, tr, status, badge, toast, alert, modal,
                empty_state, summary)
from parts import card, kpi, bars, tabs, chip, who, who_name, diff, drawer, dl
from shell import app_page
from data import (STAFF, BY_ID, MOVEMENTS, REQUESTS, AUDIT, ROLES, USERS, PERMISSIONS, SKILLS, count)
from screens_dashboard import movement_rows
from screens_people import governance_note, submit_label, is_admin


# ---------------------------------------------------------------- movements
def movements_page(role, log=False):
    actions = (f'<a class="btn btn--secondary" href="reports.html">{icon("download")}Export</a>'
               f'<a class="btn btn--primary" href="movements--log.html">{icon("plus")}Log movement</a>')
    t = tabs([("all", "All", "movements.html", len(MOVEMENTS)), ("rot", "Rotations", "movements.html", 2),
              ("leave", "Leave and redeployment", "movements.html", 1), ("line", "Reporting and team changes", "movements.html", 3)], "all")
    bar = (f'<div class="card__bar"><div class="toolbar"><label class="input toolbar__search">{icon("search")}'
           f'<input class="input__control" type="search" placeholder="Search by name or staff number"></label>'
           f'<div style="width:200px">{select("Last 12 months", "calendar")}</div><div style="width:180px">{select("All statuses")}</div></div>{t}</div>')
    body = (page_header("Movements", "Rotations, redeployments, leave and reporting changes. Every movement is kept in the person's history.", actions)
            + '<div class="kpi-grid kpi-grid--4">' + kpi("Active rotations", 2, "John and Fatma") + kpi("Ending in 30 days", 1, "Mercy returns 15 Dec")
            + kpi("This year", 4, "Approved movements") + kpi("Waiting for approval", 3, "Submitted by WFM", "approvals.html" if is_admin(role) else "requests.html") + '</div>'
            + f'<section class="card">{bar}<div class="card--table">{movement_rows(MOVEMENTS)}</div></section>')
    overlay = ""
    if log:
        b = (field("Staff member", select("Jane Amina Mutua · ST-2001", "search"), req=True)
             + '<div class="form-grid form-grid--2">' + field("Movement type", select("Rotation"), req=True)
             + field("Destination team", select("Email"), req=True)
             + field("Starts", datefield("01 Dec 2026"), req=True) + field("Ends", datefield("28 Feb 2027"), hint="Leave empty for a permanent move.") + '</div>'
             + field("Reason", select("Cross-skilling"), req=True)
             + field("Justification", '<div class="input textarea"><span class="input__value">Support the Email queue during the festive peak.</span></div>')
             + alert("warning", "alert-triangle", "Jane was on rotation 18 months ago",
                     "Email channel launch, Jun to Sep 2024. Rotating her again is allowed; the approver will see this.")
             + governance_note(role))
        f = (f'<a class="btn btn--secondary" href="movements.html">Cancel</a>'
             f'<a class="btn btn--primary" href="movements.html">{"Log movement" if is_admin(role) else "Submit for approval"}</a>')
        overlay = modal("brand", "swap", "Log movement", "Record a rotation, redeployment, leave or team change.", b, f, wide=True)
    return app_page(role, "Movements", "movements", body, overlay)


# ---------------------------------------------------------------- reshuffle
def reshuffle_page(role):
    steps = ('<ol class="steps">'
             '<li class="steps__item steps__item--done"><span class="steps__num">1</span>Choose staff</li><li class="steps__sep" aria-hidden="true"></li>'
             '<li class="steps__item steps__item--current" aria-current="step"><span class="steps__num">2</span>Review suggestions</li><li class="steps__sep" aria-hidden="true"></li>'
             '<li class="steps__item"><span class="steps__num">3</span>Submit</li></ol>')
    crumb = (f'<nav class="breadcrumb" aria-label="Breadcrumb"><a href="inventory--selected.html">Workforce inventory</a>{icon("chevron-right")}'
             f'<span aria-current="page">Reshuffle planner</span></nav>')
    ph = crumb + page_header("Reshuffle planner",
                     "Reshuffling the staff you selected in Workforce inventory. The planner suggests team leaders using capacity, past reporting lines and skills. You make the final call.",
                     f'<a class="btn btn--secondary" href="inventory--selected.html">{icon("users-plus")}Add staff</a>')
    arthur, jane = BY_ID["ST-2010"], BY_ID["ST-2001"]

    def rec(name, team, load, cap, reasons, best=False, choose=True):
        pct = round(load / cap * 100)
        r = "".join(f'<span class="rec__reason{" rec__reason--warn" if w else ""}">{icon("alert-triangle" if w else "check-circle")}{t}</span>' for t, w in reasons)
        btn = (f'<button class="btn btn--{"primary" if best else "secondary"} btn--sm">{"Selected" if best else "Choose"}</button>' if choose else "")
        return (f'<div class="rec{" rec--best" if best else ""}"><div class="row row--4">{who_name(name, team)}'
                f'{badge("brand", "Best match", "sparkle") if best else ""}</div>'
                f'<div class="row row--4"><div class="meter"><div class="meter__row"><span>Team size after move</span><strong>{load + 1} of {cap}</strong></div>'
                f'<div class="meter__track"><div class="meter__fill{" meter__fill--warn" if pct > 70 else ""}" style="width:{round((load + 1) / cap * 100)}%"></div></div></div>{btn}</div>'
                f'<div class="rec__reasons">{r}</div></div>')

    a_recs = (rec("George Mwangi Ndungu", "Mpesa Business · ECC", 2, 12,
                  [("Has capacity", False), ("Has not led Arthur before", False), ("Team holds Customer Empathy skill", False),
                   ("Different centre: Arthur moves SCC → ECC", True)], best=True)
              + rec("Mary Wambui Kimani", "2nd Line Support · Support", 2, 12,
                    [("Has capacity", False), ("Unit Lead: usually not a direct team leader", True)])
              + rec("Grace Wanjiku", "SMS · JCC", 9, 12,
                    [("Led Arthur from Apr 2023 to Jun 2025. Avoid returning to a previous team leader", True), ("Near capacity", True)]))
    v_recs = (rec("Peter Ndwiga Njeru", "Social Media · JCC", 1, 12, [("Current team leader", False), ("Same team and site: no move needed", False)], best=True)
              + rec("George Mwangi Ndungu", "Mpesa Business · ECC", 3, 12, [("Has capacity after Arthur's move", False), ("Different team and site: Jane works from home for JCC", True)]))

    def person_block(s, recs, note):
        return card(f'{s["name"]}', f'<div class="stack stack--3">{recs}</div>',
                    f'{s["id"]} · {s["role"]} · {s["team"]} · now reports to {s["tl"]}. {note}',
                    actions=f'<button class="btn btn--ghost btn--sm">{icon("x", "icon icon--sm")}Remove</button>')

    rules = ('<ul class="list">' + "".join(
        f'<li class="list-item"><div class="list-item__main"><span class="list-item__title">{t}</span><span class="list-item__meta">{m}</span></div><span></span>'
        f'<span class="list-item__action">{badge("success", "On", "check")}</span></li>' for t, m in [
            ("Team leader capacity", "No more than 12 direct reports"),
            ("Avoid previous team leaders", "Within the last 24 months"),
            ("Keep core skills covered", "A team keeps at least 1 person per core skill"),
            ("Respect accessibility needs", "PLWD staff only move to sites with their equipment")]) + '</ul>')
    summ = summary([("Moves", "1 team leader change"), ("Unchanged", "Jane stays with Peter"),
                    ("Peter's team", "3 → 2 staff"), ("George's team", "2 → 3 staff")])
    side = (card("Balancing rules", rules, "Set by Admin in Reference data." if not is_admin(role) else "Edit them in Reference data.", flush=True)
            + card("Summary", summ + '<div style="height:16px"></div>' + governance_note(role)
                   + f'<div class="row row--3" style="margin-top:16px"><a class="btn btn--secondary grow" href="inventory.html">Cancel</a>'
                     f'<a class="btn btn--primary grow" href="inventory--bulk-done.html">{"Apply move" if is_admin(role) else "Submit for approval"}</a></div>'))
    body = (ph + steps + alert("warning", "accessibility", "Arthur is PLWD",
                               "ECC has an accessible workstation free from 01 Dec. Check his equipment moves with him.")
            + '<div class="grid-main-aside grid-main-aside--400">'
            + f'<div class="stack stack--6">{person_block(arthur, a_recs, "")}{person_block(jane, v_recs, "")}</div>'
            + f'<div class="stack stack--6">{side}</div></div>')
    return app_page(role, "Reshuffle planner", "inventory", body)


# ------------------------------------------------------------------ reports
REPORTS = [
    ("Workforce summary", "Headcount, active staff, staff by team, chapter and workstation", "users"),
    ("Headcount by team", "Team, functional area, status and gender split", "layers"),
    ("Skills summary", "Staff per skill, certified staff and shortages", "award"),
    ("Team leader summary", "Team leaders, segments supported and direct reports", "org"),
    ("Organisation summary", "Staff by Unit Lead, functional area and call centre", "map-pin"),
    ("Movement history", "Rotations, leave and reporting changes for any period", "history"),
    ("Tenure and band", "Tenure distribution and headcount by band", "chart"),
]


def reports_page(role):
    lst = '<ul class="list">' + "".join(
        f'<li class="list-item{"" if i else " table__row--selected"}"><div class="who"><span class="notif__icon notif__icon--slot" style="width:36px;height:36px">{icon(ic, "icon icon--sm")}</span>'
        f'<div class="list-item__main"><a class="list-item__title" href="reports.html"{" aria-current=page" if not i else ""}>{t}</a>'
        f'<span class="list-item__meta">{d}</span></div></div><span></span><span class="list-item__action">{icon("chevron-right")}</span></li>'
        for i, (t, d, ic) in enumerate(REPORTS)) + '</ul>'
    teams = sorted(count("team").items(), key=lambda x: -x[1])
    rows = ""
    for tname, n in teams:
        r = [s for s in STAFF if s["team"] == tname]
        rows += tr([(tname, "table__td--strong"), (r[0]["area"], ""), (str(n), "table__td--num"),
                    (str(count("status", "Active", r)), "table__td--num"), (str(count("status", "Rotation", r)), "table__td--num"),
                    (str(count("status", "Extended leave", r)), "table__td--num"), (str(count("gender", "F", r)), "table__td--num"),
                    (str(count("gender", "M", r)), "table__td--num")])
    foot = '<tfoot class="table__foot">' + tr([("Total", ""), ("", ""), ("10", "table__td--num"), ("7", "table__td--num"), ("2", "table__td--num"),
                                                ("1", "table__td--num"), ("5", "table__td--num"), ("5", "table__td--num")]) + '</tfoot>'
    t = table(["Team", "Functional area", "Headcount", "Active", "Rotation", "Leave", "Female", "Male"], rows,
              head_classes={i: "table__th--num" for i in range(2, 8)}, foot=foot)
    controls = (f'<div class="card__bar"><div class="toolbar"><div style="width:200px">{select("Nov 2026", "calendar")}</div>'
                f'<div style="width:240px">{select("All functional areas", "layers")}</div><span class="grow"></span>'
                f'<a class="btn btn--secondary" href="#">{icon("download")}CSV</a><a class="btn btn--secondary" href="#">{icon("download")}Excel</a>'
                f'<a class="btn btn--primary" href="#">{icon("download")}PDF</a></div></div>')
    prev = (f'<section class="card"><div class="card__header card__header--rule"><div class="card__titles"><h2 class="card__title">Headcount by team</h2>'
            f'<p class="card__subtitle">Snapshot Nov 2026 · 8 teams · 10 staff</p></div></div>{controls}<div class="card--table">{t}</div></section>')
    body = (page_header("Reports", "Ready-made workforce reports. Pick one, set the month and filters, then export.")
            + f'<div class="grid-main-aside grid-aside-main--380">'
            + card("Report library", lst, flush=True) + prev + '</div>')
    return app_page(role, "Reports", "reports", body)


# ----------------------------------------------------------- change requests
def req_rows(items, admin=False, selected=()):
    out = ""
    for r in items:
        s = BY_ID[r["who"]]
        if admin:
            act = (f'<a class="btn btn--secondary btn--sm" href="approvals--review.html">Review</a>' if r["status"] == "Pending" else "")
        else:
            act = (f'<button class="btn btn--ghost btn--sm">Withdraw</button>' if r["status"] == "Pending" else "")
        extra = f'<span class="table__sub" style="white-space:normal;color:var(--text-error-primary)">{r["note"]}</span>' if r.get("note") else ""
        cells = []
        if admin:
            on = r["ref"] in selected
            cells.append((f'<input class="cb" type="checkbox" aria-label="Select {r["ref"]}"{" checked" if on else ""}{" disabled" if r["status"] != "Pending" else ""}>', "table__td--check"))
        cells += [(f'<span class="who__name mono">{r["ref"]}</span><span class="table__sub">{r["kind"]}</span>', ""),
                  (who(s, "profile.html", f'{s["id"]} · {s["team"]}'), ""),
                  (f'<span class="who__meta">{r["field"]}</span><br>{diff(r["before"], r["after"])}{extra}', "table__td--wrap table__td--change"),
                  (r["effective"], "")]
        cells += [(f'{r["by"]}<span class="table__sub">{r["submitted"]}</span>', "")] if admin else [(r["submitted"], "")]
        cells += [(status(r["status"]), ""), (act, "table__td--action")]
        out += tr(cells, "table__row--selected" if r["ref"] in selected else "")
    return out


def requests_page(role, tab="pending"):
    items = {"pending": [r for r in REQUESTS if r["status"] == "Pending"], "all": REQUESTS,
             "approved": [r for r in REQUESTS if r["status"] == "Approved"], "rejected": [r for r in REQUESTS if r["status"] == "Rejected"]}[tab]
    t = tabs([("pending", "Waiting", "requests.html", 3), ("approved", "Approved", "requests--approved.html", 1),
              ("rejected", "Returned", "requests--rejected.html", 1), ("all", "All", "requests--all.html", 5)], tab)
    tbl = table(["Request", "Staff", "Change", "Effective", "Submitted", "Status", '<span class="u-sr-only">Actions</span>'],
                req_rows(items), head_classes={6: "table__th--action"})
    body = (page_header("My change requests", "Changes you submitted. They apply to profiles once approved.")
            + f'<section class="card"><div class="card__bar">{t}</div><div class="card--table">{tbl}</div></section>')
    return app_page(role, "My change requests", "requests", body)


# ---------------------------------------------------------------- approvals
def approvals_page(state=None):
    role = "admin"
    pend = [r for r in REQUESTS if r["status"] == "Pending"]
    selected = ("CR-1186", "CR-1185") if state == "selected" else ()
    t = tabs([("pending", "Waiting", "approvals.html", 3), ("done", "Decided", "approvals.html", 2)], "pending")
    head = ['<input class="cb" type="checkbox" aria-label="Select all">', "Request", "Staff", "Change", "Effective", "Submitted by", "Status", '<span class="u-sr-only">Actions</span>']
    tbl = table(head, req_rows(pend, True, selected), head_classes={0: "table__th--check", 7: "table__th--action"})
    body = (page_header("Approvals", "Review workforce changes submitted by WFM Analysts. Nothing changes until you approve.")
            + '<div class="kpi-grid kpi-grid--4">' + kpi("Waiting", 3, "Oldest: yesterday 16:30") + kpi("Approved this month", 6, "Average 4 h to decide")
            + kpi("Returned this month", 1, "With a reason") + kpi("Auto-approved", 0, "No auto-approval rules set") + '</div>'
            + f'<section class="card"><div class="card__bar">{t}</div><div class="card--table">{tbl}</div></section>')
    if state in (None, "selected"):
        n = len(selected)
        body += (f'<div class="bulk-bar" role="region" aria-label="Bulk actions" aria-live="polite"{"" if n else " hidden"}>'
                 f'<div class="bulk-bar__lead"><span class="bulk-bar__count"><span data-bulk-count>{n}</span> selected</span>'
                 f'<a class="btn btn--ghost btn--sm" href="approvals.html" data-bulk-clear>Clear</a></div><div class="bulk-bar__actions">'
                 f'<a class="btn btn--secondary btn--sm" href="approvals.html" title="Return">{icon("x", "icon icon--sm")}<span class="bulk-bar__label">Return</span></a>'
                 f'<a class="btn btn--primary btn--sm" href="approvals--approved.html" title="Approve">{icon("check", "icon icon--sm")}'
                 f'<span class="bulk-bar__label">Approve <span data-bulk-count>{n}</span></span></a></div></div>')
    overlay = ""
    if state == "review":
        r = pend[0]; s = BY_ID[r["who"]]
        b = (who(s, "profile.html", f'{s["id"]} · {s["role"]} · {s["team"]}', "lg")
             + summary([("Request", f'{r["ref"]} · {r["kind"]}'), ("Submitted by", f'{r["by"]} (WFM Analyst), {r["submitted"]}'),
                        ("Effective", r["effective"]), ("Ends", "28 Feb 2027")])
             + f'<div class="form-section"><h3 class="form-section__title">Change</h3>'
               f'<div class="summary"><div class="summary__row"><span class="summary__key">Team</span>{diff(r["before"], r["after"])}</div>'
               f'<div class="summary__row"><span class="summary__key">Functional area</span>{diff("Trade and Partners", "CBU")}</div>'
               f'<div class="summary__row"><span class="summary__key">Team leader</span>{diff("Peter Ndwiga Njeru", "George Mwangi Ndungu")}</div></div></div>'
             + f'<div class="form-section"><h3 class="form-section__title">Impact</h3>'
             + summary([("Dealer Support headcount", "1 → 0"), ("Prepay headcount", "1 → 2"), ("George's direct reports", "2 → 3 of 12")])
             + alert("warning", "alert-triangle", "Dealer Support will have no staff", "Dealer & Retail Channel Support is already 3 short.") + '</div>'
             + f'<div class="form-section"><h3 class="form-section__title">Justification</h3><p class="section-desc">“Prepay festive peak. Vivian covers Mercy\'s leave until she returns.”</p></div>'
             + field("Comment to the analyst", '<div class="input textarea"><span class="input__placeholder">Required if you return the request</span></div>'))
        f = (f'<a class="btn btn--destructive-outline" href="approvals.html">Return to analyst</a>'
             f'<a class="btn btn--primary" href="approvals--approved.html">{icon("check")}Approve</a>')
        overlay = drawer("Review change request", "Check the change and its impact before you decide.", b, f)
    if state == "approved":
        overlay = toast("success", "check-circle", "Approved", "Vivian's move applies on 01 Dec 2026. Fatma has been notified.")
    return app_page(role, "Approvals", "approvals", body, overlay)


# ------------------------------------------------------------- access (RBAC)
def access_page(tab="users", invite=False):
    role = "admin"
    t = tabs([("users", "Users", "access.html", len(USERS)), ("roles", "Roles and permissions", "access--roles.html", len(ROLES))], tab)
    actions = f'<a class="btn btn--primary" href="access--invite.html">{icon("users-plus")}Invite user</a>'
    if tab == "users":
        rows = "".join(tr([(who_name(n, e), ""), (badge("brand" if r in ("Admin", "WFM Analyst") else "neutral", r), ""), (sc, ""),
                           (status(st), ""), (la, ""),
                           (f'<button class="btn btn--ghost btn--sm">Edit</button>', "table__td--action")]) for n, e, r, sc, st, la in USERS)
        content = table(["User", "Role", "Data scope", "Status", "Last active", '<span class="u-sr-only">Actions</span>'], rows, head_classes={5: "table__th--action"})
        content = (f'<div class="card__bar"><div class="toolbar"><label class="input toolbar__search">{icon("search")}'
                   f'<input class="input__control" type="search" placeholder="Search users"></label><div style="width:200px">{select("All roles")}</div></div>{t}</div>'
                   f'<div class="card--table">{content}</div>')
    else:
        names = ["Admin", "WFM Analyst", "HR", "BP Lead", "Unit Lead", "Team Lead"]
        sym = {"full": ("perm--full", "check", "Full"), "approve": ("perm--full", "check-circle", "Approve"),
               "submit": ("", "inbox", "Needs approval"), "read": ("", "eye", "View"), "scoped": ("", "eye", "Own scope"), "": ("perm--none", "slash", "No access")}
        rows = ""
        for p in PERMISSIONS:
            cells = [(p[0], "table__td--strong")]
            for i, v in enumerate(p[1:]):
                c, ic, lab = sym[v]
                cells.append((f'<span class="perm {c}">{icon(ic)}{lab}</span>', "table__td--planned" if i > 1 else ""))
            rows += tr(cells)
        head = ["Capability", "Admin", "WFM Analyst"] + [f'{n}<span class="table__sub" style="font-weight:400">Planned</span>' for n in names[2:]]
        content = (f'<div class="card__bar">{t}{alert("info", "info", "HR, BP Lead, Unit Lead and Team Lead are planned", "Their screens come next. Their access is set here now so the rules are agreed early. Scoped roles see only their own people.")}</div>'
                   f'<div class="card--table matrix">{table(head, rows, head_classes={i: "table__th--planned" for i in range(3, 7)})}</div>')
    body = page_header("Users & access", "Who can use the portal, what they can do, and whose records they can see.", actions) + f'<section class="card">{content}</section>'
    overlay = ""
    if invite:
        b = (field("Safaricom email", text_input("name@safaricom.co.ke", True), req=True)
             + field("Role", select("WFM Analyst"), req=True, hint="Roles marked Planned can be assigned; those users see the shared screens with their scope.")
             + field("Data scope", select("All staff"), req=True, hint="Scoped roles are limited to a functional area, unit or direct reports.")
             + alert("info", "shield", "Sign-in uses Safaricom single sign-on", "The user gets an email and signs in with their Safaricom account. No password is set here."))
        f = '<a class="btn btn--secondary" href="access.html">Cancel</a><a class="btn btn--primary" href="access.html">Send invite</a>'
        overlay = drawer("Invite user", "Give a colleague access to Staff Segmentation.", b, f)
    return app_page(role, "Users & access", "access", body, overlay)


def reference_page():
    role = "admin"
    t = tabs([("skills", "Skills catalogue", "reference-data.html", len(SKILLS)), ("teams", "Teams", "reference-data.html", 8),
              ("areas", "Functional areas", "reference-data.html", 6), ("centres", "Call centres", "reference-data.html", 5),
              ("bands", "Bands", "reference-data.html", 3), ("rules", "Balancing rules", "reference-data.html", 4)], "skills")
    rows = "".join(tr([(n, "table__td--strong"), (c, ""), (str(r), "table__td--num"), (str(sum(1 for s in STAFF if s["skill"] == n or n in s["extra"])), "table__td--num"),
                       ('<span class="toggle toggle--on"><span class="toggle__track"><span class="toggle__thumb"></span></span><span class="u-sr-only">Active</span></span>', ""),
                       (f'<button class="btn btn--ghost btn--sm">Edit</button>', "table__td--action")]) for n, c, r, _ in SKILLS)
    tbl = table(["Skill", "Category", "Required headcount", "Staff with skill", "Active", '<span class="u-sr-only">Actions</span>'], rows,
                head_classes={2: "table__th--num", 3: "table__th--num", 5: "table__th--action"})
    body = (page_header("Reference data", "The lists every form and filter uses. Changes apply portal-wide and are logged.",
                        f'<a class="btn btn--primary" href="#">{icon("plus")}Add skill</a>')
            + f'<section class="card"><div class="card__bar">{t}</div><div class="card--table">{tbl}</div></section>')
    return app_page(role, "Reference data", "reference", body)


def audit_page():
    role = "admin"
    rows = "".join(tr([(w, ""), (who_name(n, r), ""), (a, "table__td--strong"), (d, "table__td--wrap")]) for w, n, r, a, d in AUDIT)
    bar = (f'<div class="card__bar"><div class="toolbar"><label class="input toolbar__search">{icon("search")}'
           f'<input class="input__control" type="search" placeholder="Search by staff, user or request number"></label>'
           f'<div style="width:180px">{select("All users")}</div><div style="width:180px">{select("All actions")}</div>'
           f'<div style="width:200px">{select("Last 90 days", "calendar")}</div></div></div>')
    body = (page_header("Audit log", "Who changed what, and when. Entries cannot be edited or deleted.",
                        f'<a class="btn btn--secondary" href="#">{icon("download")}Export</a>')
            + f'<section class="card">{bar}<div class="card--table">{table(["When", "User", "Action", "Details"], rows)}</div></section>')
    return app_page(role, "Audit log", "audit", body)


def build(role, group):
    write(group, f"{role}/movements.html", "Movements", "All movements", movements_page(role))
    write(group, f"{role}/movements--log.html", "Movements · Log movement", "Modal with history warning", movements_page(role, True))
    write(group, f"{role}/reshuffle.html", "Reshuffle planner", "Suggested team leaders", reshuffle_page(role))
    write(group, f"{role}/reports.html", "Reports", "Library and preview", reports_page(role))
    if role == "wfm":
        write(group, "wfm/requests.html", "My change requests · Waiting", "3 pending", requests_page(role))
        write(group, "wfm/requests--approved.html", "My change requests · Approved", "", requests_page(role, "approved"))
        write(group, "wfm/requests--rejected.html", "My change requests · Returned", "With the approver's reason", requests_page(role, "rejected"))
        write(group, "wfm/requests--all.html", "My change requests · All", "", requests_page(role, "all"))
    else:
        write(group, "admin/approvals.html", "Approvals", "Queue", approvals_page())
        write(group, "admin/approvals--selected.html", "Approvals · 2 selected", "Approve in bulk", approvals_page("selected"))
        write(group, "admin/approvals--review.html", "Approvals · Review", "Change, impact and decision", approvals_page("review"))
        write(group, "admin/approvals--approved.html", "Approvals · Approved", "Toast", approvals_page("approved"))
        write(group, "admin/access.html", "Users & access · Users", "", access_page())
        write(group, "admin/access--roles.html", "Users & access · Roles", "Permission matrix for all 6 roles", access_page("roles"))
        write(group, "admin/access--invite.html", "Users & access · Invite", "Side drawer", access_page("users", True))
        write(group, "admin/reference-data.html", "Reference data", "Skills catalogue", reference_page())
        write(group, "admin/audit-log.html", "Audit log", "", audit_page())
