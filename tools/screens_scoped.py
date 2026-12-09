"""Scoped roles: Team Lead, Chapter Lead and Tribe Lead (operational leadership) and the HR Business Partner.

They see live workforce data within their scope (view only) and edit visible profile fields to
propose updates. Every proposal goes to WFM Admin, who approves it before the record changes.
The pages reuse the data-driven views in js/views.js; <body data-scope> narrows them to the scope.

Scope mapping (assumption until confirmed): Team Lead = the team leader's direct reports,
Chapter Lead = a unit (family) under its unit lead, Tribe Lead = everyone under a BP lead,
HRBP = all of Customer Operations."""
import json
from icons import icon
from ui import write, page_header, table, sk, skeleton_rows, toast, empty_state, error_state
from parts import tabs
from shell import app_page, PENDING_BY
import proposals as PR

STAFF = list(PR.STAFF.values())
SCOPES = {
    "lead":    {"key": "tl", "value": "Peter Ndwiga Njeru", "label": "your team"},
    "chapter": {"key": "unitLead", "value": "Mary Wambui Kimani", "label": "your chapter (Social Media Care)"},
    "tribe":   {"key": "bpLead", "value": "Patrick Mwenda Muriithi", "label": "your tribe (Digital Touchpoints)"},
    "hrbp":    {"key": "", "value": "", "label": "Customer Operations"},
}
EDITS = {"lead": ["core", "secondary", "segment", "mode", "tl"], "chapter": ["core", "secondary", "segment", "mode", "tl"],
         "tribe": ["core", "secondary", "segment", "mode", "tl"], "hrbp": ["contract", "band", "tl", "status"]}
KIND = {"lead": "lead", "chapter": "lead", "tribe": "lead", "hrbp": "hrbp"}
SAMPLE = {"lead": "EK10408", "chapter": "EK11788", "tribe": "EK11638", "hrbp": "EK10408"}
CRUMB = {"lead": "My team", "chapter": "My chapter", "tribe": "My tribe", "hrbp": "Workforce inventory"}
DASH = {  # tabs, labels, title
    "lead": (["overview", "skills", "movements"], {"movements": "Who's away"}, "Team dashboard"),
    "chapter": (["overview", "tls"], {"tls": "Teams"}, "Chapter dashboard"),
    "tribe": (["overview", "uls", "tls"], {"uls": "Chapters", "tls": "Teams"}, "Tribe dashboard"),
    "hrbp": (["overview", "segmentation", "org", "movements"], {"segmentation": "Headcount & diversity"}, "Workforce dashboard"),
}
TAB_FILE = {"overview": "dashboard.html", "segmentation": "dashboard--segmentation.html", "skills": "dashboard--skills.html",
            "movements": "dashboard--movements.html", "org": "dashboard--org.html", "tls": "dashboard--team-leaders.html",
            "uls": "dashboard--unit-leads.html"}
PAGES = {r: [] for r in SCOPES}   # files each role has, filled by plan() before anything is written


def count(role):
    sc = SCOPES[role]
    today = PR._D["today"]
    live = [s for s in STAFF if s["start"] <= today and not (s["exit"] and s["exit"] <= today)]
    return sum(1 for s in live if not sc["key"] or s[sc["key"]] == sc["value"])


def scope(role):
    sc = dict(SCOPES[role], pages=PAGES[role], pending=PENDING_BY[role], hidePlwd=role != "hrbp")
    return sc


def page(role, title, active, body, overlay=""):
    return app_page(role, title, active, body, overlay, scope=scope(role))


def view(name, preset=None, tab=None, tag="div", attrs=""):
    p = json.dumps(preset or {}).replace("'", "&#39;")
    t = f' data-tab="{tab}"' if tab else ""
    return f"<{tag} data-view=\"{name}\"{t} data-preset='{p}'{attrs}></{tag}>"


def first(role):
    from shell import USERS
    return USERS[role]["name"].split()[0]


# ---------------------------------------------------------------- dashboard
def dash_header(role):
    n = count(role)
    sub = {"lead": f"{first(role)}'s team today: {n} people. Capacity, skills and who's away.",
           "chapter": f"Social Media Care today: {n} people across its teams.",
           "tribe": f"Digital Touchpoints today: {n} people across its chapters and teams.",
           "hrbp": f"Customer Operations today: {n} people. Headcount, diversity and structure."}[role]
    act = f'<a class="btn btn--secondary" href="reports.html">{icon("download")}Reports</a>' if role == "hrbp" else ""
    return page_header(DASH[role][2], sub, act)


def dash_page(role, tab):
    tabs_, labels, title = DASH[role]
    body = dash_header(role) + view("dashboard", {"tabs": tabs_, "labels": labels}, tab)
    return page(role, title, "dashboard", body)


def dash_tabs_static(role):
    tabs_, labels, _ = DASH[role]
    names = {"overview": "Overview", "segmentation": "Segmentation", "skills": "Skills & gaps", "movements": "Movements",
             "org": "Org & locations", "tls": "Team leaders", "uls": "Unit leads"}
    return tabs([(k, labels.get(k, names[k]), TAB_FILE[k], None) for k in tabs_], "overview")


def dash_loading(role):
    k = '<div class="kpi-grid">' + "".join(f'<div class="kpi">{sk("96px", 14)}{sk("48px", 28, 6, "margin:6px 0")}{sk("120px", 12)}</div>' for _ in range(6)) + '</div>'
    sc = lambda span: (f'<section class="card {span}" aria-busy="true"><div class="card__header">{sk("200px", 18)}</div><div class="card__body"><div class="stack stack--4">'
                       + "".join(sk(f"{w}%", 12) for w in (90, 70, 80, 50, 60)) + '</div></div></section>')
    body = dash_header(role) + k + dash_tabs_static(role) + f'<div class="grid-dash">{sc("span-7")}{sc("span-5")}</div>'
    return page(role, DASH[role][2], "dashboard", body)


def dash_error(role):
    body = dash_header(role) + f'<section class="card">{error_state("the dashboard")}</section>'
    return page(role, DASH[role][2], "dashboard", body)


# ---------------------------------------------------------------- inventory
def inv_header(role):
    n = count(role)
    title = CRUMB[role]
    sub = {"hrbp": f"Every Customer Operations record. {n} staff. View only: changes go to WFM Admin as proposals."}.get(
        role, f"{n} people in {SCOPES[role]['label']}. View only: propose changes from a profile.")
    act = f'<a class="btn btn--secondary" href="#" data-export="inventory">{icon("download")}Export</a>' if role == "hrbp" else ""
    return page_header(title, sub, act)


def inv_page(role, preset=None):
    p = dict(preset or {}, readonly=True)
    body = inv_header(role) + view("inventory", p, tag="section", attrs=' class="card" aria-label="Staff"')
    return page(role, CRUMB[role], "inventory", body)


def inv_error(role):
    return page(role, CRUMB[role], "inventory", inv_header(role) + f'<section class="card">{error_state("the staff list")}</section>')


def inv_loading(role):
    head = ["Staff", "Role and team", "Core skill", "Location", "Status", ""]
    t = table(head, skeleton_rows([200, 180, 120, 80, "pill", 24], 8))
    body = inv_header(role) + f'<section class="card"><div class="card--table" aria-busy="true">{t}</div></section>'
    return page(role, CRUMB[role], "inventory", body)


# ---------------------------------------------------------------- profile and proposals
def prof_preset(role, **kw):
    tabs_ = ["overview", "role", "skills", "history"] if role == "hrbp" else ["overview", "role", "skills"] if role == "lead" else ["overview"]
    return dict({"tabs": tabs_, "edits": EDITS[role], "crumb": CRUMB[role], "id": SAMPLE[role]}, **kw)


def prof_page(role, tab="overview", overlay="", **kw):
    body = view("profile", prof_preset(role, **kw), tab)
    return page(role, "Staff profile", "inventory", body, overlay)


def propose_page(role, **kw):
    ov = view("propose", dict({"kind": KIND[role], "id": SAMPLE[role]}, **kw))
    return prof_page(role, "overview", ov)


def submitted_page(role):
    ref = {"lead": "PR-2047", "chapter": "PR-2048", "tribe": "PR-2049", "hrbp": "PR-2050"}[role]
    what = "Secondary skill and work mode" if KIND[role] == "lead" else "Contract type and band"
    t = toast("success", "check-circle", "Proposal sent to WFM Admin", f"{ref} · You'll see the outcome in My proposals.")
    return prof_page(role, "overview", t, pending=f"{ref} · {what}.")


def prof_error(role):
    crumb = (f'<nav class="breadcrumb" aria-label="Breadcrumb"><a href="inventory.html">{CRUMB[role]}</a>{icon("chevron-right")}'
             f'<span aria-current="page">Jane Amina Mutua</span></nav>')
    return page(role, "Staff profile", "inventory", crumb + f'<section class="card">{error_state("this profile")}</section>')


def proposals_page(role, tab="pending", state=None):
    n = {t: len(PR.mine(role, t)) for t in ("pending", "approved", "rejected", "all")}
    t = tabs([("pending", "Waiting", "proposals.html", n["pending"]), ("approved", "Approved", "proposals--approved.html", n["approved"]),
              ("rejected", "Returned", "proposals--returned.html", n["rejected"]), ("all", "All", "proposals--all.html", n["all"])], tab)
    if state == "empty":
        content = empty_state("inbox", "You have no proposals waiting",
                              "Open a profile and choose Propose update. Proposals stay here until WFM Admin approves or returns them.",
                              f'<a class="btn btn--primary" href="inventory.html">{CRUMB[role]}</a>', pad="64px 24px")
    elif state == "error":
        content = error_state("your proposals", "64px 24px")
    else:
        content = f'<div class="card--table">{PR.table_html(PR.mine(role, tab))}</div>'
    body = (page_header("My proposals", "WFM Admin checks each proposal. The record changes only once it is approved.")
            + f'<section class="card"><div class="card__bar">{t}</div>{content}</section>')
    return page(role, "My proposals", "proposals", body)


def denied_page(role):
    d = empty_state("lock", "You don't have access to this page",
                    "Only WFM Admin and WFM Analysts manage records. Propose changes from a profile instead.",
                    f'<a class="btn btn--secondary" href="dashboard.html">Go to dashboard</a>'
                    f'<a class="btn btn--primary" href="proposals.html">My proposals</a>', pad="120px 24px")
    return page(role, "Access denied", "", f'<section class="card">{d}</section>')


# ---------------------------------------------------------------- HRBP only
def movements_page(role, preset=None, error=False):
    body = page_header("Movements", "Every change in the last six months, across Customer Operations.",
                       f'<a class="btn btn--secondary" href="reports.html?r=movements">{icon("download")}Export</a>')
    body += f'<section class="card">{error_state("movements")}</section>' if error else view("movements", preset or {})
    return page(role, "Movements", "movements", body)


def reports_page(role, error=False, failed=False):
    body = page_header("Reports", "Headcount, diversity and history reports. Pick one, set the month, then export.")
    body += f'<section class="card">{error_state("reports")}</section>' if error else view("reports", {"r": "family"})
    ov = toast("error", "alert-circle", "Export didn't finish", "Your filters are kept. Try again.") if failed else ""
    return page(role, "Reports", "reports", body, ov)


# ---------------------------------------------------------------- build
def plan():
    """(role, file, label, note, builder) for every page. PAGES must be known before any page renders."""
    out = []
    G = lambda r: "Leads" if r != "hrbp" else "HR Business Partner"
    L = lambda r: {"lead": "Team Lead", "chapter": "Chapter Lead", "tribe": "Tribe Lead", "hrbp": "HRBP"}[r]

    def add(r, f, label, note, fn):
        out.append((r, f, f"{L(r)} · {label}", note, fn))

    for r in ("lead", "hrbp"):
        tabs_, labels, _ = DASH[r]
        for k in tabs_:
            nm = labels.get(k, {"overview": "Overview", "skills": "Skills & gaps", "movements": "Movements",
                                "segmentation": "Segmentation", "org": "Org & locations"}[k])
            add(r, TAB_FILE[k], f"Dashboard · {nm}", "Scoped, live", lambda r=r, k=k: dash_page(r, k))
        add(r, "dashboard--loading.html", "Dashboard · Loading", "Skeletons", lambda r=r: dash_loading(r))
        add(r, "dashboard--error.html", "Dashboard · Couldn't load", "Error state", lambda r=r: dash_error(r))
        add(r, "inventory.html", f"{CRUMB[r]}", "Read-only list", lambda r=r: inv_page(r))
        if r == "hrbp":
            add(r, "inventory--filters.html", "Inventory · Filters", "Filter panel open", lambda r=r: inv_page(r, {"open": True, "contract": "FTC"}))
            add(r, "inventory--loading.html", "Inventory · Loading", "Skeleton rows", lambda r=r: inv_loading(r))
        add(r, "inventory--filtered.html", f"{CRUMB[r]} · Filtered", "Unavailable staff",
            lambda r=r: inv_page(r, {"status": "unavailable"} if r == "lead" else {"contract": "FTC", "family": "Care Operations"}))
        add(r, "inventory--no-results.html", f"{CRUMB[r]} · No results", "Search finds nobody", lambda r=r: inv_page(r, {"q": "Wanjiru"}))
        add(r, "inventory--error.html", f"{CRUMB[r]} · Couldn't load", "Error state", lambda r=r: inv_error(r))
        tabs_p = prof_preset(r)["tabs"]
        names = {"overview": ("profile.html", "Overview"), "role": ("profile--role.html", "Role & reporting"),
                 "skills": ("profile--skills.html", "Skills & notes"), "history": ("profile--history.html", "History")}
        for k in tabs_p:
            add(r, names[k][0], f"Profile · {names[k][1]}", "Jane Amina Mutua", lambda r=r, k=k: prof_page(r, k))
        if r == "lead":
            add(r, "profile--out-of-scope.html", "Profile · Outside your scope", "Someone in another team",
                lambda r=r: prof_page(r, "overview", id="EK11873"))
        else:
            add(r, "profile--error.html", "Profile · Couldn't load", "Error state", lambda r=r: prof_error(r))
        what = "Skills, queue, work mode, team leader" if r == "lead" else "Contract, band, reporting line, status"
        add(r, "profile--edit.html", "Propose update", what, lambda r=r: propose_page(r))
        add(r, "profile--edit-changes.html", "Propose update · Changes", "Two fields changed, with a diff", lambda r=r: propose_page(r, fill="changes"))
        add(r, "profile--edit-invalid.html", "Propose update · Fix errors", "No reason, backdated", lambda r=r: propose_page(r, fill="invalid"))
        add(r, "profile--submit-failed.html", "Propose update · Send failed", "Edits kept", lambda r=r: propose_page(r, failed=True))
        add(r, "profile--submitted.html", "Profile · Proposal sent", "Toast and pending banner", lambda r=r: submitted_page(r))
        if r == "hrbp":
            add(r, "movements.html", "Movements", "Six months of changes", lambda r=r: movements_page(r))
            add(r, "movements--empty.html", "Movements · No results", "Search matches nothing", lambda r=r: movements_page(r, {"q": "Wanjiru"}))
            add(r, "movements--error.html", "Movements · Couldn't load", "Error state", lambda r=r: movements_page(r, error=True))
            add(r, "reports.html", "Reports", "Headcount and diversity", lambda r=r: reports_page(r))
            add(r, "reports--error.html", "Reports · Couldn't load", "Error state", lambda r=r: reports_page(r, error=True))
            add(r, "reports--export-failed.html", "Reports · Export failed", "Toast", lambda r=r: reports_page(r, failed=True))
        for t, f, label in [("pending", "proposals.html", "Waiting"), ("approved", "proposals--approved.html", "Approved"),
                            ("rejected", "proposals--returned.html", "Returned"), ("all", "proposals--all.html", "All")]:
            add(r, f, f"My proposals · {label}", "With WFM Admin's reason" if t == "rejected" else "", lambda r=r, t=t: proposals_page(r, t))
        add(r, "proposals--empty.html", "My proposals · Empty", "Nothing waiting", lambda r=r: proposals_page(r, "pending", "empty"))
        add(r, "proposals--error.html", "My proposals · Couldn't load", "Error state", lambda r=r: proposals_page(r, "pending", "error"))
        add(r, "access-denied.html", "Access denied", "Opened a WFM-only page", lambda r=r: denied_page(r))

    for r in ("chapter", "tribe"):
        tabs_, labels, _ = DASH[r]
        for k in tabs_:
            nm = labels.get(k, "Overview")
            add(r, TAB_FILE[k], f"Dashboard · {nm}", "Scoped, live", lambda r=r, k=k: dash_page(r, k))
        add(r, "inventory.html", CRUMB[r], "Read-only list", lambda r=r: inv_page(r))
        add(r, "profile.html", "Profile", "Someone in scope", lambda r=r: prof_page(r))
        add(r, "profile--edit.html", "Propose update", "Skills, queue, work mode, team leader", lambda r=r: propose_page(r, fill="changes"))
        add(r, "profile--submitted.html", "Profile · Proposal sent", "Toast and pending banner", lambda r=r: submitted_page(r))
        add(r, "proposals.html", "My proposals", "Waiting", lambda r=r: proposals_page(r))
    for r, f, *_ in out:
        PAGES[r].append(f)
    return [(G(r), r, f, label, note, fn) for r, f, label, note, fn in out]


def build():
    for group, r, f, label, note, fn in plan():
        write(group, f"{r}/{f}", label, note, fn())
