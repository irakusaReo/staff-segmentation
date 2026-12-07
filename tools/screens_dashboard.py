"""Dashboard: one page per tab, plus filter-open and loading states."""
from icons import icon
from ui import write, page_header, field, select, table, tr, status, badge, sk, stat_skeleton
from parts import card, kpi, bars, stacked, cols, tabs, chip, who, who_name, diff, donut
from shell import app_page
from data import (STAFF, BY_ID, SKILLS, MOVEMENTS, REQUESTS, AREAS, CENTRES, CONNECTIVITY, LEVELS,
                  STATUSES, count, SNAPSHOT)

CUR = [STAFF]   # rows in scope for the current page (filtered state narrows it)

DASH_TABS = [
    ("overview",     "Overview",                "dashboard.html"),
    ("segmentation", "Segmentation",            "dashboard--segmentation.html"),
    ("skills",       "Skills & gaps",           "dashboard--skills.html"),
    ("movements",    "Movements",               "dashboard--movements.html"),
    ("org",          "Org & locations",         "dashboard--org.html"),
    ("devices",      "Devices & connectivity",  "dashboard--devices.html"),
    ("tls",          "Team leaders",            "dashboard--team-leaders.html"),
    ("uls",          "Unit leads",              "dashboard--unit-leads.html"),
]


def header_actions(role):
    reg = "Register staff"
    return (f'<a class="btn btn--secondary" href="reports.html" data-keep-filters="reports.html">{icon("download")}Reports</a>'
            f'<a class="btn btn--primary" href="register.html">{icon("users-plus")}{reg}</a>')


def filter_card(open_=False, applied=False):
    n = '<span class="btn__count">2</span>' if applied else ""
    btn = (f'<a class="btn btn--secondary" href="{"dashboard.html" if open_ else "dashboard--filters.html"}" aria-expanded="{str(open_).lower()}">'
           f'{icon("filter-lines")}{"Hide filters" if open_ else "Filters"}{n}</a>')
    shown = 10 if not applied else 3
    bar = (f'<div class="card__bar"><div class="toolbar">'
           f'<div style="width:260px">{field("<span class=u-sr-only>Functional area</span>", select("All functional areas", "layers"))}</div>'
           f'<div style="width:220px">{field("<span class=u-sr-only>Call centre</span>", select("All call centres", "map-pin"))}</div>'
           f'<div style="width:200px">{field("<span class=u-sr-only>Snapshot month</span>", select(SNAPSHOT, "calendar"))}</div>'
           f'{btn}<span class="grow"></span><span class="toolbar__count"><strong>{shown}</strong> of 10 staff</span></div>')
    if applied:
        bar += (f'<div class="row row--2 row--wrap"><span class="chip-row__label">Filtered by</span>'
                f'{chip("Family: Social Media Care")}{chip("Status: Active")}'
                f'<a class="btn btn--link btn--sm" href="dashboard.html">Clear all</a></div>')
    bar += '</div>'
    if open_:
        f = lambda l, v: field(l, select(v))
        bar += ('<div class="filter-panel">' + f("Skill", "All skills") + f("Role level", "All levels") + f("Status", "All statuses")
                + f("Family", "All families") + f("Band", "All bands") + f("Contract", "FTE and FTC") + f("Work mode", "WFH and WFO")
                + f("Device", "All devices") + f("Team leader", "All team leaders") + f("Accessibility (PLWD)", "All staff")
                + '<div class="filter-panel__foot"><a class="btn btn--ghost" href="dashboard--filters.html">Reset</a>'
                  '<a class="btn btn--primary" href="dashboard--filtered.html">Apply filters</a></div></div>')
    return f'<section class="card" aria-label="Filters">{bar}</section>'


def kpis(rows=STAFF):
    total = len(rows)
    f = count("gender", "F", rows)
    avail = sum(1 for s in rows if s["status"] == "Active")
    rot = count("status", "Rotation", rows)
    away = sum(1 for s in rows if s["status"] in ("Maternity", "Extended leave", "Redeployment"))
    short = sum(max(r - c, 0) for _, _, r, c in SKILLS)
    teams = len({s["team"] for s in rows})
    areas = len({s["area"] for s in rows})
    return ('<div class="kpi-grid">'
            + kpi("Total headcount", total, f"<strong>{f}</strong> female · <strong>{total - f}</strong> male", "inventory.html")
            + kpi("Available", avail, f"{round(avail / total * 100)}% of staff", "inventory--filtered.html")
            + kpi("On rotation", rot, "1 ends in December" if rot else "None in this selection", "dashboard--movements.html")
            + kpi("On leave", away, "Maternity or extended leave", "dashboard--movements.html")
            + kpi("Skill shortfall", short, "Short across 9 skills", "dashboard--skills.html")
            + kpi("Teams", teams, f"In {areas} functional areas", "dashboard--segmentation.html")
            + '</div>')


def tab_nav(active):
    return tabs([(k, l, h, None) for k, l, h in DASH_TABS], active)


def overview():
    S = CUR[0]
    by_centre = []
    for c in CENTRES:
        rows = [s for s in S if s["centre"] == c]
        a = sum(1 for s in rows if s["status"] == "Active")
        by_centre.append((c, a, len(rows) - a))
    status_items = [(st, count("status", st, S)) for st in STATUSES]
    attention = [
        ("inbox", "3 changes waiting for approval", "Oldest submitted yesterday at 16:30", "requests.html", "View"),
        ("clock", "Mercy Chepngetich Rono returns from leave on 15 Dec", "Prepay · ECC. Plan her return to the team.", "profile.html", "Open profile"),
        ("swap", "Fatma Omar Alwi's rotation ends on 31 Dec", "Workforce Planning → back to Experience Analytics", "movements.html", "View"),
        ("alert-triangle", "3 profiles have no additional skill recorded", "Profile completeness is 91%. Target is 95%.", "inventory--filtered.html", "Review"),
    ]
    att = '<ul class="list">' + "".join(
        f'<li class="list-item"><div class="who"><span class="notif__icon notif__icon--slot" style="width:36px;height:36px">{icon(i, "icon icon--sm")}</span>'
        f'<div class="list-item__main"><span class="list-item__title">{t}</span><span class="list-item__meta">{m}</span></div></div>'
        f'<span></span><a class="btn btn--secondary btn--sm list-item__action" href="{h}">{a}</a></li>' for i, t, m, h, a in attention) + '</ul>'
    mode = [(c, count("mode", "WFO", [s for s in S if s["centre"] == c]), count("mode", "WFH", [s for s in S if s["centre"] == c])) for c in CENTRES]
    return ('<div class="grid-dash">'
            + card("Availability by call centre", stacked(by_centre, ("Available", "Unavailable")),
                   "Unavailable means on rotation, redeployment or leave.", cls="span-7")
            + card("Workforce status", bars(status_items, total=len(S)), "Each person counts once, by current status.", cls="span-5")
            + card("Needs your attention", att, "Things to act on this week.", flush=True, cls="span-7")
            + card("Work mode by call centre", stacked(mode, ("Office (WFO)", "Home (WFH)")), "Where each centre's staff work from.", cls="span-5")
            + '</div>')


def segmentation():
    area_items = [(a, count("area", a)) for a in AREAS]
    teams = sorted(count("team").items(), key=lambda x: -x[1])
    lv = [(l.split(" · ")[1], sum(1 for s in STAFF if s["level"] == i)) for i, l in enumerate(LEVELS)]
    bands = [(f"Band {b}", count("band", b)) for b in "GHI"]
    f = count("gender", "F"); ftc = count("contract", "FTC")
    return ('<div class="grid-dash">'
            + card("Headcount by functional area", bars(area_items, total=len(STAFF)), "Primary CX functional areas.", cls="span-6")
            + card("Headcount by team", bars(teams, total=len(STAFF)), "Operational queues and units.", cls="span-6")
            + card("Headcount by role level", cols(lv), "L1 CEE to L5 BP Lead.", cls="span-6")
            + card("Headcount by band", cols(bands), "Grading bands G to I.", cls="span-6")
            + card("Gender", donut(f, len(STAFF) - f, "staff", "Female", "Male"), cls="span-6")
            + card("Contract type", donut(len(STAFF) - ftc, ftc, "staff", "Permanent (FTE)", "Fixed term (FTC)"), cls="span-6")
            + '</div>')


def skills():
    rows = ""
    for name, cat, req, have in sorted(SKILLS, key=lambda x: -(x[2] - x[3])):
        gap = req - have
        pct = round(have / req * 100)
        sev = badge("error", f"{gap} short", "alert-triangle") if gap >= 3 else badge("warning", f"{gap} short", "alert-circle")
        rows += tr([(f'<span class="who__name">{name}</span><span class="table__sub">{cat}</span>', ""), (str(req), "table__td--num"), (str(have), "table__td--num"),
                    (f'<div class="meter"><div class="meter__row"><span>{have} of {req} certified</span><strong>{pct}%</strong></div>'
                     f'<div class="meter__track"><div class="meter__fill{" meter__fill--warn" if pct < 50 else ""}" style="width:{pct}%"></div></div></div>', ""),
                    (sev, ""), (f'<a class="btn btn--link btn--sm" href="inventory--filtered.html">Find staff</a>', "table__td--action")])
    t = table(["Skill", "Required", "Certified", "Coverage", "Gap", '<span class="u-sr-only">Action</span>'], rows,
              head_classes={1: "table__th--num", 2: "table__th--num", 5: "table__th--action"})
    core = sorted(count("skill").items(), key=lambda x: -x[1])
    return ('<div class="grid-dash">'
            + card("Skill gaps", f'<div class="card--table">{t}</div>', "Required headcount against certified staff. Largest gap first.",
                   actions=f'<a class="btn btn--secondary btn--sm" href="reports.html">{icon("download")}Export</a>', flush=True, cls="span-12")
            + card("Staff by core skill", bars(core, total=len(STAFF)), "Each person has one core skill.", cls="span-6")
            + card("Skill depth", donut(len(STAFF), sum(len(s["extra"]) for s in STAFF), "skills held", "Core skills", "Additional skills"),
                   "Core skills against additional (cross-skilled) skills.", cls="span-6")
            + '</div>')


def movement_rows(items, link=True):
    rows = ""
    for m in items:
        s = BY_ID[m["who"]]
        rows += tr([(who(s, "profile.html" if link else None, f'{s["id"]} · {s["team"]}'), ""),
                    (badge("neutral", m["type"]) if m["type"] != "Rotation" else badge("brand", "Rotation", "swap"), ""),
                    (diff(m["frm"], m["to"]), ""), (m["date"], ""), (m["end"] or "Permanent", ""), (status(m["status"]), "")])
    return table(["Staff", "Type", "Change", "Effective", "Ends", "Status"], rows)


def movements_tab():
    return ('<div class="kpi-grid kpi-grid--4">'
            + kpi("Active rotations", 2, "John Kiprono Koech, Fatma Omar Alwi")
            + kpi("Ending in 30 days", 1, "Mercy returns 15 Dec")
            + kpi("Movements this year", 4, "Rotations, leave and reporting changes")
            + kpi("Waiting for approval", 3, "Submitted by WFM", "requests.html")
            + '</div>'
            + card("Recent movements", f'<div class="card--table">{movement_rows(MOVEMENTS[:4])}</div>', "Newest first.",
                   actions='<a class="btn btn--secondary btn--sm" href="movements.html">View all movements</a>', flush=True))


def org():
    leads = {"Digital Care": "Mary Wambui Kimani", "Financial Services": "David Kiprop Limo", "CBU": "Rose Kipruto",
             "Trade and Partners": "Joseph Kimani", "Performance & Analytics COE": "Grace Ochieng", "EBU": "Dominic Ng'eno"}
    nodes = ""
    for a in AREAS:
        rows = [s for s in STAFF if s["area"] == a]
        teams = sorted({s["team"] for s in rows}) or ["No teams staffed"]
        nodes += (f'<div class="org__node"><div class="org__node-head"><span class="org__area">{a}</span>{badge("neutral", f"{len(rows)} staff")}</div>'
                  f'<span class="who__meta">Lead: {leads[a]}</span><span class="who__meta">{", ".join(teams)}</span></div>')
    tree = (f'<div class="org"><div class="org__root"><span class="avatar">HO</span><div class="who__text"><span class="who__name">Hellen Omwamba</span>'
            f'<span class="who__meta">Care Operations Lead · 10 staff</span></div></div><div class="org__grid">{nodes}</div></div>')
    cats = [("CEEs and analysts", (0, 1)), ("Team leaders", (2,)), ("Unit and BP leads", (3, 4))]
    rows = ""
    for label, lv in cats:
        cells = [count("centre", c, [s for s in STAFF if s["level"] in lv]) for c in CENTRES]
        rows += tr([(label, "table__td--strong")] + [(str(v), "table__td--num") for v in cells] + [(str(sum(cells)), "table__td--num table__td--strong")])
    tot = [count("centre", c) for c in CENTRES]
    foot = '<tfoot class="table__foot">' + tr([("Total", "")] + [(str(v), "table__td--num") for v in tot] + [(str(sum(tot)), "table__td--num")]) + '</tfoot>'
    t = table(["Role group"] + CENTRES + ["Total"], rows, head_classes={i: "table__th--num" for i in range(1, 7)}, foot=foot)
    return (card("Reporting structure", tree, "Care Operations Lead → BP lead → Unit lead → Team leader → Staff.")
            + card("Staff by location", f'<div class="card--table">{t}</div>', "Headcount per call centre. Support covers staff outside the centres.", flush=True))


def devices():
    dev = donut(count("device", "Laptop"), count("device", "VDI"), "devices", "Laptop", "VDI (virtual desktop)")
    net = [(n, count("net", n)) for n in CONNECTIVITY]
    plwd = [s for s in STAFF if s["plwd"]]
    return ('<div class="grid-dash">'
            + card("Assigned devices", dev, "From current assignment records.", cls="span-5")
            + card("Internet connectivity", bars(net, total=len(STAFF)) +
                   f'<p class="note" style="margin-top:16px">{icon("check-circle")}10 of 10 staff have a connectivity type recorded.</p>',
                   "Connection type per person.", cls="span-7")
            + card("Accessibility equipment", '<ul class="list">' + "".join(
                f'<li class="list-item">{who(s, "profile.html", s["centre"] + " · " + s["mode"])}<span class="list-item__meta">Screen reader licence, dual monitor</span>'
                f'<a class="btn btn--secondary btn--sm list-item__action" href="profile.html">Open profile</a></li>' for s in plwd) + '</ul>',
                   f"{len(plwd)} staff · WFM and Admin only", flush=True, cls="span-12")
            + '</div>')


TAB_BODY = {"overview": overview, "segmentation": segmentation, "skills": skills,
            "movements": movements_tab, "org": org, "devices": devices}


DASH_PRESETS = {"filters": {"open": True}, "filtered": {"family": "Social Media Care", "status": "Available"}}


def dash_page(role, tab="overview", state=None):
    """Filters, KPIs, tabs and charts are rendered by js/views.js from js/data.js (monthly snapshots, Jun to Dec 2026)."""
    import json
    sub = "Live data, updated today at 08:00."
    p = json.dumps(DASH_PRESETS.get(state, {}))
    body = (page_header("Workforce dashboard", sub, header_actions(role))
            + f"<div data-view=\"dashboard\" data-tab=\"{tab}\" data-preset='{p}'></div>")
    return app_page(role, "Dashboard", "dashboard", body)


def find_page(role, extra):
    """Skills & gaps journey: pick staff who can cover a short skill and move them (js/views.js findStaff)."""
    import json
    p = json.dumps(dict(extra, admin=role == "admin"))
    return app_page(role, "Find staff", "dashboard", f"<div data-view=\"findstaff\" data-preset='{p}'></div>")


def loading(role):
    sub = "Live data, updated today at 08:00."
    k = '<div class="kpi-grid">' + "".join(f'<div class="kpi">{sk("96px", 14)}{sk("48px", 28, 6, "margin:6px 0")}{sk("120px", 12)}</div>' for _ in range(6)) + '</div>'
    sc = lambda span: (f'<section class="card {span}" aria-busy="true"><div class="card__header">{sk("200px", 18)}</div><div class="card__body"><div class="stack stack--4">'
                       + "".join(sk(f"{w}%", 12) for w in (90, 70, 80, 50, 60)) + '</div></div></section>')
    body = (page_header("Workforce dashboard", sub, header_actions(role)) + filter_card() + k + tab_nav("overview")
            + f'<div class="grid-dash">{sc("span-7")}{sc("span-5")}{sc("span-7")}{sc("span-5")}</div>')
    return app_page(role, "Dashboard", "dashboard", body)


def build(role, group):
    names = {"overview": "Overview", "segmentation": "Segmentation", "skills": "Skills & gaps",
             "movements": "Movements", "org": "Org & locations", "devices": "Devices & connectivity", "tls": "Team leaders", "uls": "Unit leads"}
    for k, _, f in DASH_TABS:
        write(group, f"{role}/{f}", f"Dashboard · {names[k]}", "Tab", dash_page(role, k))
    write(group, f"{role}/dashboard--filters.html", "Dashboard · Filters open", "All filters shown", dash_page(role, "overview", "filters"))
    write(group, f"{role}/dashboard--filtered.html", "Dashboard · Filtered", "Social Media Care, Available", dash_page(role, "overview", "filtered"))
    write(group, f"{role}/dashboard--loading.html", "Dashboard · Loading", "Skeletons", loading(role))
    for key, label, note, extra in [("", "Find staff", "Candidates for the largest gap", {}),
                                    ("--selected", "Find staff · 3 selected", "Selection bar", {"selected": True}),
                                    ("--confirm", "Find staff · Confirm moves", "Suggested team leaders", {"selected": True, "modal": True}),
                                    ("--done", "Find staff · Moves sent" if role == "wfm" else "Find staff · Moves applied", "Gap after moves", {"done": True})]:
        write(group, f"{role}/dashboard--skills-find{key}.html", f"Skills & gaps · {label}", note, find_page(role, extra))
