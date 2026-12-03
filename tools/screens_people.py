"""Workforce inventory (directory, filters, bulk select, register) and the employee profile."""
from icons import icon
from ui import (write, page_header, field, select, text_input, datefield, table, tr, status, badge, toast,
                alert, modal, empty_state, sk, skeleton_rows)
from parts import card, kpi, tabs, chip, who, who_name, diff, drawer, dl
from shell import app_page
from data import STAFF, BY_ID, HISTORY, SKILLS, LEVELS


def is_admin(role):
    return role == "admin"


def submit_label(role, n=1):
    if is_admin(role):
        return "Save change" if n == 1 else f"Apply to {n} staff"
    return "Submit for approval" if n == 1 else f"Submit {n} changes for approval"


def governance_note(role, n=1):
    if is_admin(role):
        return alert("info", "info", "Applies on the effective date",
                     "As Admin, your change skips approval. It is recorded in the audit log and in each person's history.")
    what = "This change goes" if n == 1 else f"These {n} changes go"
    return alert("info", "shield", f"{what} to an approver first",
                 "Nothing changes on the profile until it is approved. You can follow it in My change requests.")


# ---------------------------------------------------------------- inventory
def bulk_bar(n):
    """Docked action bar. Rendered on every inventory page; hidden until rows are ticked (js/app.js)."""
    def act(href, ico, label, primary=False):
        kind = "primary" if primary else "secondary"
        return (f'<a class="btn btn--{kind} btn--sm" href="{href}" title="{label}">{icon(ico, "icon icon--sm")}'
                f'<span class="bulk-bar__label">{label}</span></a>')
    hidden = "" if n else " hidden"
    return (f'<div class="bulk-bar" role="region" aria-label="Bulk actions" aria-live="polite"{hidden}>'
            f'<div class="bulk-bar__lead"><span class="bulk-bar__count"><span data-bulk-count>{n}</span> selected</span>'
            f'<a class="btn btn--ghost btn--sm" href="inventory.html" data-bulk-clear>Clear</a></div>'
            f'<div class="bulk-bar__actions">'
            + act("reshuffle.html", "sparkle", "Reshuffle", primary=True)
            + act("inventory--bulk.html", "swap", "Move team")
            + act("inventory--bulk.html", "org", "Change team leader")
            + act("inventory--bulk.html", "check-circle", "Update status")
            + act("inventory--bulk.html", "award", "Assign skill")
            + '</div></div>')


# Static markup kept for the design system page (build_design_system.py).
def inv_toolbar(filtered=False, count_=10, search=""):
    n = '<span class="btn__count">2</span>' if filtered else ""
    q = (f'<input class="input__control" type="search" value="{search}" placeholder="Search by name, staff number, email or town">')
    bar = (f'<div class="card__bar"><div class="toolbar">'
           f'<label class="input toolbar__search">{icon("search")}<span class="u-sr-only">Search staff</span>{q}</label>'
           f'<a class="btn btn--secondary btn--lg" href="inventory--filters.html">{icon("filter-lines")}Filters{n}</a>'
           f'<span class="toolbar__count"><strong>{count_}</strong> of 10 staff</span></div>')
    if filtered:
        bar += (f'<div class="row row--2 row--wrap"><span class="chip-row__label">Filtered by</span>'
                f'{chip("Functional area: Digital Care")}{chip("Status: Active")}'
                f'<a class="btn btn--link btn--sm" href="inventory.html">Clear all</a></div>')
    return bar + '</div>'


def inv_rows(rows, selected=(), selectable=True):
    out = ""
    for s in rows:
        on = s["id"] in selected
        cb = (f'<input class="cb" type="checkbox" aria-label="Select {s["name"]}"{" checked" if on else ""}>', "table__td--check")
        plwd = (f' <span class="badge badge--neutral" title="Person living with disability">{icon("accessibility", "icon icon--xs")}PLWD</span>'
                if s["plwd"] else "")
        person = (f'<div class="who"><span class="avatar avatar--sm">{s["initials"]}</span><div class="who__text">'
                  f'<span class="row row--2"><a class="who__name" href="profile.html">{s["name"]}</a>{plwd}</span>'
                  f'<span class="who__meta mono">{s["id"]}</span></div></div>')
        role = f'<span class="who__name">{s["role"]}</span><span class="table__sub">{s["area"]} · {s["team"]}</span>'
        site = f'<span class="who__name">{s["centre"]}</span><span class="table__sub">{s["mode"]} · {s["town"]}</span>'
        cells = ([cb] if selectable else []) + [
            (person, ""), (role, "table__td--wrap table__td--role"), (f'<span class="who__name">Band {s["band"]}</span><span class="table__sub">{s["contract"]}</span>', "table__td--nowrap"), (site, ""), (status(s["status"]), ""),
            (f'<a class="btn btn--ghost btn--icon-only btn--sm" href="profile.html" aria-label="Open {s["name"]}">{icon("chevron-right")}</a>', "table__td--action")]
        out += tr(cells, "table__row--selected" if on else "")
    return out


def inv_table(rows, selected=(), all_checked=False):
    head = [f'<input class="cb" type="checkbox" aria-label="Select all"{" checked" if all_checked else ""}>',
            "Staff", "Role and team", "Band", "Location", "Status", '<span class="u-sr-only">Open</span>']
    t = table(head, inv_rows(rows, selected), head_classes={0: "table__th--check", 6: "table__th--action"})
    t = t.replace('class="table table--stack"', 'class="table table--stack table--fit"', 1)
    pag = (f'<div class="pagination"><span>Showing 1 to {len(rows)} of {len(rows)}</span>'
           f'<div class="row row--3"><button class="btn btn--secondary btn--sm" disabled>Previous</button>'
           f'<button class="btn btn--secondary btn--sm" disabled>Next</button></div></div>')
    return f'<div class="card--table">{t}</div>{pag}'


INV_PRESETS = {
    "filtered": {"family": "Digital Care", "status": "Available"},
    "filters": {"open": True, "pip": "Yes"},
    "no-results": {"q": "Wanjiru"},
}
SELECTED = ("EK10408", "EK13102", "EK12290")


def inv_view(state):
    """Container that js/views.js fills from js/data.js: toolbar, its own filter panel (PIP included), table, pages."""
    import json
    preset = dict(INV_PRESETS.get(state, {}))
    if state in ("selected", "bulk", "bulk-done"):
        preset["selected"] = list(SELECTED)
    p = json.dumps(preset).replace("'", "&#39;")
    return f'<section class="card" data-view="inventory" data-preset=\'{p}\' aria-label="Staff"></section>'


def inv_page(role, state="default"):
    actions = (f'<a class="btn btn--secondary" href="#">{icon("upload")}Import CSV</a>'
               f'<a class="btn btn--secondary" href="#" data-export="inventory">{icon("download")}Export</a>'
               f'<a class="btn btn--primary" href="inventory--register.html">{icon("users-plus")}Register staff</a>')
    ph = page_header("Workforce inventory", "Every CX staff record in one place. Filter, search, or select people to reshuffle them or update them together.", actions)
    selected, overlay = SELECTED, ""
    body = ph
    if state == "loading":
        head = ["", "Staff", "Role and team", "Core skill", "Location", "Status", ""]
        tb = (f'<div class="card__bar"><div class="toolbar"><label class="input toolbar__search">{icon("search")}'
              f'<span class="input__placeholder">Search by name, staff ID, username or town</span></label>'
              f'<button class="btn btn--secondary btn--lg" type="button" disabled>{icon("filter-lines")}Filters</button></div></div>')
        body += f'<section class="card">{tb}<div class="card--table" aria-busy="true">{table(head, skeleton_rows([20, 200, 180, 120, 80, "pill", 24], 8))}</div></section>'
    else:
        body += inv_view(state) + bulk_bar(0)
    if state == "bulk":
        names = ", ".join(BY_ID[i]["name"].split()[0] for i in selected)
        b = (field("What to change", select("Team", "swap"), req=True)
             + '<div class="form-grid form-grid--2">'
             + field("Move to team", select("Prepay"), req=True) + field("Effective date", datefield("01 Dec 2026"), req=True) + '</div>'
             + field("Reason", select("Queue rebalancing"), req=True)
             + field("Note (optional)", '<div class="input textarea"><span class="input__placeholder">Add context for the approver</span></div>')
             + governance_note(role, 3))
        f = (f'<a class="btn btn--secondary" href="inventory--selected.html">Cancel</a>'
             f'<a class="btn btn--primary" href="inventory--bulk-done.html">{submit_label(role, 3)}</a>')
        overlay = modal("brand", "users", "Update 3 staff", f"{names}. Each person's history keeps the old and new value.", b, f, wide=True)
    if state == "bulk-done":
        overlay = (toast("success", "check-circle", "3 moves saved", "Applied on 01 Dec 2026 and logged in the audit log.") if is_admin(role)
                   else toast("success", "check-circle", "3 changes sent for approval", "You can follow them in My change requests."))
    if state == "register":
        b = ('<div class="form-section"><h3 class="form-section__title">Personal details</h3><div class="form-grid form-grid--2">'
             + field("Full name", text_input("e.g. Samuel Kipchoge", True), req=True) + field("Staff number", text_input("e.g. EK14521", True), req=True)
             + field("Email", text_input("name@safaricom.co.ke", True), req=True) + field("Gender", select("Select", placeholder=True), req=True)
             + field("Residing town", text_input("e.g. Nairobi", True)) + field("Person living with disability", select("No"))
             + '</div></div><div class="form-section"><h3 class="form-section__title">Role and placement</h3><div class="form-grid form-grid--2">'
             + field("Functional area", select("Digital Care"), req=True) + field("Team", select("Social Media"), req=True)
             + field("Role", select("Customer Experience Executive"), req=True) + field("Band", select("G"), req=True)
             + field("Team leader", select("Peter Ndwiga Njeru"), req=True) + field("Contract", select("FTE"), req=True)
             + field("Core skill", select("Social Media Sentiment Analysis"), req=True) + field("Start date", datefield("01 Dec 2026"), req=True)
             + '</div></div><div class="form-section"><h3 class="form-section__title">Location and equipment</h3><div class="form-grid form-grid--2">'
             + field("Call centre", select("JCC"), req=True) + field("Work mode", select("WFO"), req=True)
             + field("Device", select("Laptop")) + field("Internet", select("FTTH"))
             + '</div></div>' + governance_note(role))
        f = (f'<a class="btn btn--secondary" href="inventory.html">Cancel</a>'
             f'<a class="btn btn--primary" href="inventory.html">{"Register staff" if is_admin(role) else "Submit for approval"}</a>')
        overlay = drawer("Register staff", "Add a new CX staff member. Fields marked * are required.", b, f)
    return app_page(role, "Workforce inventory", "inventory", body, overlay)


# ------------------------------------------------------------------ profile
JANE = BY_ID["EK10408"]
PROFILE_TABS = [("overview", "Overview", "profile.html", None), ("role", "Role & reporting", "profile--role.html", None),
                ("skills", "Skills & notes", "profile--skills.html", None), ("history", "History", "profile--history.html", len(HISTORY))]


def profile_head(role):
    s = JANE
    meta = "".join(f'<span>{icon(i)}{t}</span>' for i, t in [
        ("id-card", s["id"]), ("briefcase", s["role"]), ("layers", f'{s["area"]} · {s["team"]}'),
        ("map-pin", f'{s["centre"]} · {s["mode"]}'), ("mail", s["email"])])
    facts = "".join(f'<div class="profile-facts__item"><dt>{k}</dt><dd>{v}</dd></div>' for k, v in [
        ("Band", f'Band {s["band"]}'), ("Contract", "Permanent (FTE)"), ("Joined", s["joined"]), ("Tenure", s["tenure"]), ("Team leader", s["tl"])])
    return (f'<nav class="breadcrumb" aria-label="Breadcrumb"><a href="inventory.html">Workforce inventory</a>{icon("chevron-right")}'
            f'<span aria-current="page">{s["name"]}</span></nav>'
            f'<section class="card"><div class="profile-head"><span class="avatar avatar--xl">{s["initials"]}</span>'
            f'<div class="profile-head__main"><h1 class="profile-head__name">{s["name"]}{status(s["status"])}'
            f'<span class="badge badge--neutral">{icon("accessibility", "icon icon--xs")}PLWD</span></h1>'
            f'<div class="profile-head__meta">{meta}</div></div>'
            f'<div class="profile-head__actions"><a class="btn btn--secondary" href="movements--log.html">{icon("swap")}Log movement</a>'
            f'<a class="btn btn--primary" href="profile--edit.html">{icon("edit")}Edit profile</a></div></div>'
            f'<dl class="profile-facts" style="margin:0">{facts}</dl></section>')


def p_overview(role):
    s = JANE
    emp = dl([("Staff number", s["id"]), ("Gender", "Female"), ("Contract", "Permanent (FTE)"), ("Band", f'Band {s["band"]}'),
              ("Joined", s["joined"]), ("Tenure", s["tenure"]), ("Performance plan (PIP)", "No"), ("Entitlement (ENT)", "No")])
    loc = dl([("Call centre", s["centre"]), ("Work mode", "Home (WFH)"), ("Residing town", f'{s["town"]}, {s["region"]}'),
              ("Device", "Laptop"), ("Internet", "FTTH"), ("Last verified", "12 Nov 2026")])
    acc = (alert("info", "lock", "Sensitive information", "Visible to WFM Analysts and Admin only. Every view is logged.")
           + '<div style="height:16px"></div>'
           + dl([("Classification", "Visual impairment"), ("Certified on", "15 Jan 2024"),
                 ("Accommodation", "High-contrast display, JAWS screen reader licence, dual monitors, WFH preferred")]))
    return ('<div class="grid-dash">' + card("Employment", emp, cls="span-6") + card("Location and equipment", loc, cls="span-6")
            + card("Accessibility (PLWD)", acc, cls="span-12") + '</div>')


def p_role(role):
    s = JANE
    cur = dl([("Functional area (tribe)", s["area"]), ("Team", s["team"]), ("Role", s["role"]), ("Role level", LEVELS[0]),
              ("Family segment", "Strikers: Care Workforce"), ("Core skill", s["skill"])])
    chain = [("HO", "Hellen Omwamba", "Head of Department"), ("DL", "David Kiprop Limo", "BP Lead"),
             ("MK", "Mary Wambui Kimani", "Unit Lead (Chapter Lead)"), ("PN", "Peter Ndwiga Njeru", "Team Leader · substantive"),
             (s["initials"], s["name"], "This person")]
    ch = '<ol class="chain">' + "".join(
        f'<li class="chain__item{" chain__item--self" if i == len(chain) - 1 else ""}"><span class="avatar">{a}</span>'
        f'<div class="who__text"><span class="who__name">{n}</span><span class="chain__role">{r}</span></div></li>'
        for i, (a, n, r) in enumerate(chain)) + '</ol>'
    acts = (f'<a class="btn btn--secondary btn--sm" href="profile--edit.html">Change team</a>'
            f'<a class="btn btn--secondary btn--sm" href="profile--edit.html">Change team leader</a>')
    return ('<div class="grid-dash">' + card("Current assignment", cur, actions=acts, cls="span-7")
            + card("Reporting line", ch + '<p class="note" style="margin-top:12px">' + icon("info") + 'No acting team leader is set.</p>', cls="span-5") + '</div>')


def p_skills(role):
    rows = [("Social Media Sentiment Analysis", "Core", "Expert", "Certified", "Mar 2024"),
            ("Customer Empathy & Escalation", "Additional", "Advanced", "Certified", "Jan 2023"),
            ("Postpay Contract Onboarding", "Additional", "Intermediate", "Not certified", "Aug 2025")]
    t = table(["Skill", "Type", "Proficiency", "Certification", "Since", '<span class="u-sr-only">Actions</span>'],
              "".join(tr([(n, "table__td--strong"), (badge("brand", t) if t == "Core" else badge("neutral", t), ""), (p, ""),
                          (badge("success", c, "check") if c == "Certified" else badge("neutral", c), ""), (d, ""),
                          (f'<button class="btn btn--ghost btn--icon-only btn--sm" aria-label="Edit {n}">{icon("edit")}</button>', "table__td--action")])
                      for n, t, p, c, d in rows), head_classes={5: "table__th--action"})
    notes = [("Shift", "01 Feb 2024", "Permanent day shift only, following medical guidance.", "Mary Wambui Kimani"),
             ("Training", "14 Oct 2025", "Completed Postpay onboarding module 1 of 3.", "Fatma Omar Alwi")]
    nl = '<ul class="list">' + "".join(
        f'<li class="list-item"><div class="list-item__main"><span class="list-item__title">{t}</span>'
        f'<span class="list-item__meta">{x}</span><span class="list-item__meta">{w} · {d}</span></div><span></span>'
        f'<button class="btn btn--ghost btn--sm list-item__action">Archive</button></li>' for t, d, x, w in notes) + '</ul>'
    form = ('<div class="stack stack--4" style="padding:24px">' + '<div class="form-grid form-grid--2">'
            + field("Category", select("Training")) + field("Start date", datefield("30 Nov 2026")) + '</div>'
            + field("Note", '<div class="input textarea"><span class="input__placeholder">Constraints, shift times, project tags</span></div>')
            + '<div class="row"><span class="grow"></span><button class="btn btn--secondary">Add note</button></div></div>')
    return ('<div class="grid-dash">'
            + card("Skills", t.replace('class="table table--stack"', 'class="table table--stack table--fit"', 1),
                   "One core skill per person. Additional skills are cross-skills.",
                   actions=f'<a class="btn btn--secondary btn--sm" href="profile--edit.html">{icon("plus")}Add skill</a>', flush=True, cls="span-12")
            + card("Notes and restrictions", '<div class="split-2">' + nl + form + '</div>', flush=True, cls="span-12") + '</div>')


def p_history(role):
    # monthly snapshot swimlanes (Journey 6)
    lanes_rows = [("Role", "role"), ("Team", "team"), ("Team leader", "tl"), ("Core skill", "skill"), ("Status", "status")]
    keymap = {"Team": "team", "Core skill": "skill", "Status": "status", "Team Leader": "tl", "Role": "role"}
    cols_ = len(HISTORY)
    g = '<div class="lanes__h">Snapshot</div>' + "".join(f'<div class="lanes__h">{h["month"]}</div>' for h in HISTORY)
    for label, key in lanes_rows:
        g += f'<div class="lanes__k">{label}</div>'
        prev = None
        for h in HISTORY:
            changed = prev is not None and h[key] != prev
            val = status(h[key]) if key == "status" else h[key]
            g += f'<div class="lanes__c{" lanes__c--changed" if changed else ""}">{val}</div>'
            prev = h[key]
    lanes = f'<div class="lanes" style="--cols:{cols_}" role="table" aria-label="Monthly snapshots">{g}</div>'
    legend = (f'<div class="legend" style="margin-top:12px"><span class="legend__item"><span class="legend__swatch"></span>Changed from the previous snapshot</span></div>')
    items = ""
    for i, h in enumerate(reversed(HISTORY)):
        cur = i == 0
        idx = len(HISTORY) - 1 - i
        prev = HISTORY[idx - 1] if idx > 0 else None
        ch = ""
        if prev:
            for c in h["changes"]:
                k = keymap[c]
                ch += f'<div class="row row--3"><span class="who__meta" style="min-width:110px">{c}</span>{diff(prev[k], h[k])}</div>'
        cur_b = badge("success", "Current", "check") if cur else ""
        items += (f'<li class="timeline__item"><span class="timeline__dot{" timeline__dot--current" if cur else ""}">{icon("swap" if h["changes"] else "user")}</span>'
                  f'<div class="timeline__body"><div class="timeline__head"><span class="timeline__title">{h["kind"]}</span>{cur_b}'
                  f'<span class="timeline__when">{h["month"]}</span></div>'
                  f'{ch}<p class="timeline__text">{h["reason"]}</p>'
                  f'<p class="timeline__text">Approved by {h["by"]} · Requested by {h["req"]}</p></div></li>')
    tl = f'<ol class="timeline">{items}</ol>'
    return (card("Monthly snapshots", f'<div style="overflow-x:auto">{lanes}</div>{legend}',
                 "Role, team, team leader, skill and status at every change since joining.",
                 actions=f'<a class="btn btn--secondary btn--sm" href="reports.html">{icon("download")}Export history</a>')
            + card("Movement log", tl, "Newest first, with who approved each change."))


P_BODY = {"overview": p_overview, "role": p_role, "skills": p_skills, "history": p_history}


def profile_page(role, tab="overview", state=None):
    body = profile_head(role) + tabs(PROFILE_TABS, tab, "tabs--underline") + P_BODY[tab](role)
    overlay = ""
    if state == "edit":
        b = (field("What to change", select("Team leader", "org"), req=True)
             + f'<div class="summary"><div class="summary__row"><span class="summary__key">Current team leader</span><span class="summary__val">Peter Ndwiga Njeru</span></div></div>'
             + field("New team leader", select("George Mwangi Ndungu"), req=True,
                     hint="Recommended: has capacity (2 of 12) and has not led Jane before.")
             + '<div class="form-grid form-grid--2">' + field("Effective date", datefield("01 Dec 2026"), req=True)
             + field("Reason", select("Team balancing"), req=True) + '</div>'
             + field("Note (optional)", '<div class="input textarea"><span class="input__placeholder">Add context for the approver</span></div>')
             + governance_note(role))
        f = (f'<a class="btn btn--secondary" href="profile--role.html">Cancel</a>'
             f'<a class="btn btn--primary" href="profile--submitted.html">{submit_label(role)}</a>')
        overlay = drawer("Edit Jane Amina Mutua", "Changes are tracked in History, with the old and new value.", b, f)
    if state == "submitted":
        overlay = (toast("success", "check-circle", "Team leader changed", "From 01 Dec 2026. Logged in History and the audit log.") if is_admin(role)
                   else toast("success", "check-circle", "Change sent for approval", "CR-1187 · Jane's profile updates once it is approved."))
    return app_page(role, JANE["name"], "inventory", body, overlay)


def build(role, group):
    write(group, f"{role}/inventory.html", "Inventory", "Staff directory", inv_page(role))
    write(group, f"{role}/inventory--filters.html", "Inventory · Filters", "Inventory's own filter panel, PIP set", inv_page(role, "filters"))
    write(group, f"{role}/inventory--filtered.html", "Inventory · Filtered", "Digital Care, Available", inv_page(role, "filtered"))
    write(group, f"{role}/inventory--no-results.html", "Inventory · No results", "Search finds nobody", inv_page(role, "no-results"))
    write(group, f"{role}/inventory--loading.html", "Inventory · Loading", "Skeleton rows", inv_page(role, "loading"))
    write(group, f"{role}/inventory--selected.html", "Inventory · 3 selected", "Bulk action bar", inv_page(role, "selected"))
    write(group, f"{role}/inventory--bulk.html", "Inventory · Bulk update", "Move 3 staff to Prepay", inv_page(role, "bulk"))
    write(group, f"{role}/inventory--bulk-done.html", "Inventory · Bulk update sent", "Toast", inv_page(role, "bulk-done"))
    write(group, f"{role}/inventory--register.html", "Inventory · Register staff", "Side drawer", inv_page(role, "register"))
    for k, label, f, _ in PROFILE_TABS:
        write(group, f"{role}/{f}", f"Profile · {label}", "Jane Amina Mutua", profile_page(role, k))
    write(group, f"{role}/profile--edit.html", "Profile · Edit", "Change team leader", profile_page(role, "role", "edit"))
    write(group, f"{role}/profile--submitted.html", "Profile · Change saved" if is_admin(role) else "Profile · Sent for approval", "Toast",
          profile_page(role, "role", "submitted"))
