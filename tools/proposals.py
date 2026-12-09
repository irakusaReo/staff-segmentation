"""Proposals from the scoped roles (Team, Chapter and Tribe Leads, HR Business Partner).

They edit visible fields on a profile; each edit becomes a proposal that WFM Admin
approves, returns or lets wait. Staff IDs come from the test dataset (js/data.js)."""
import json
import os
from icons import icon
from ui import ROOT, table, tr, status, badge
from parts import who_name, diff

with open(os.path.join(ROOT, "data", "staff-segmentation.json")) as _f:
    _D = json.load(_f)
STAFF = {s["id"]: s for s in _D["staff"]}

BY = {
    "lead": ("Peter Ndwiga Njeru", "Team Lead"),
    "chapter": ("Mary Wambui Kimani", "Chapter Lead"),
    "tribe": ("Patrick Mwenda Muriithi", "Tribe Lead"),
    "hrbp": ("Imani Chepkoech Baraka", "HR Business Partner"),
}

# (ref, role, staff id, kind, field, before, after, effective, submitted, status, return note)
PROPOSALS = [
    ("PR-2041", "lead", "EK10408", "Skill update", "Secondary skill", "Email", "Partner Support", "01 Dec 2026", "Today, 08:10", "Pending", ""),
    ("PR-2038", "lead", "EK13212", "Queue alignment", "Queue", "Social Media", "Prepay", "02 Dec 2026", "Yesterday, 15:40", "Pending", ""),
    ("PR-2033", "lead", "EK11263", "Work mode change", "Work mode", "WFO", "WFH", "24 Nov 2026", "21 Nov 2026", "Approved", ""),
    ("PR-2029", "lead", "EK10854", "Reporting correction", "Team leader", "Peter Ndwiga Njeru", "Dorcas Muriuki", "18 Nov 2026", "17 Nov 2026", "Rejected",
     "Wairimu stays with you: the Social Media rota needs her on JCC evenings until January."),
    ("PR-2042", "chapter", "EK11788", "Queue alignment", "Queue", "Social Media", "Partner Support", "02 Dec 2026", "Today, 07:55", "Pending", ""),
    ("PR-2040", "tribe", "EK11638", "Skill update", "Secondary skill", "None", "Social Media", "03 Dec 2026", "Yesterday, 11:05", "Pending", ""),
    ("PR-2046", "hrbp", "EK13102", "Contract change", "Contract type", "FTC", "FTE", "01 Jan 2027", "Today, 09:20", "Pending", ""),
    ("PR-2045", "hrbp", "EK13382", "Band review", "Band", "H", "I", "01 Jan 2027", "Yesterday, 17:10", "Pending", ""),
    ("PR-2037", "hrbp", "EK10750", "Status update", "Status", "Available", "Secondment", "16 Nov 2026", "14 Nov 2026", "Approved", ""),
    ("PR-2030", "hrbp", "EK12644", "Reporting line correction", "Team leader", "Kennedy Ouma Were", "Stella Omondi", "17 Nov 2026", "16 Nov 2026", "Rejected",
     "Stella's team is full at 15 agents. Pick a team leader with room."),
]
for _p in PROPOSALS:
    assert _p[2] in STAFF, _p

STATUS_LABEL = {"Pending": "Waiting", "Approved": "Approved", "Rejected": "Returned"}


def mine(role, tab="pending"):
    rows = [p for p in PROPOSALS if p[1] == role]
    want = {"pending": "Pending", "approved": "Approved", "rejected": "Rejected"}.get(tab)
    return [p for p in rows if not want or p[9] == want]


def pending(role=None):
    return [p for p in PROPOSALS if p[9] == "Pending" and (role is None or p[1] == role)]


def person(sid, href=True):
    s = STAFF[sid]
    meta = f'{s["id"]} · {s["segment"] or s["family"]}'
    if not href:
        return who_name(s["name"], meta)
    return who_name(s["name"], meta).replace(f'<span class="who__name">{s["name"]}</span>',
                                             f'<a class="who__name" href="profile.html?id={sid}">{s["name"]}</a>', 1)


def status_badge(st):
    return status(st) if st != "Rejected" else badge("error", "Returned", "x")


def rows(items, admin=False):
    out = ""
    for ref, role, sid, kind, fld, before, after, eff, sub, st, note in items:
        extra = f'<span class="table__sub" style="white-space:normal;color:var(--text-error-primary)">{note}</span>' if note else ""
        cells = []
        if admin:
            cells.append(('<input class="cb" type="checkbox" aria-label="Select ' + ref + '">', "table__td--check"))
        cells += [(f'<span class="who__name mono">{ref}</span><span class="table__sub">{kind}</span>', ""),
                  (person(sid, not admin), ""),
                  (f'<span class="who__meta">{fld}</span><br>{diff(before, after)}{extra}', "table__td--wrap table__td--change"),
                  (eff, "")]
        if admin:
            n, r = BY[role]
            act = f'<a class="btn btn--secondary btn--sm" href="approvals--review-proposal.html">Review</a>'
            cells += [(f'{n}<span class="table__sub">{r} · {sub}</span>', ""), (status_badge(st), ""), (act, "table__td--action")]
        else:
            act = '<button class="btn btn--ghost btn--sm" type="button">Withdraw</button>' if st == "Pending" else ""
            cells += [(sub, ""), (status_badge(st), ""), (act, "table__td--action")]
        out += tr(cells)
    return out


def table_html(items):
    return table(["Proposal", "Staff", "Change", "Effective", "Submitted", "Status", '<span class="u-sr-only">Actions</span>'],
                 rows(items), head_classes={6: "table__th--action"}).replace('class="table table--stack"', 'class="table table--stack table--fit"', 1)
