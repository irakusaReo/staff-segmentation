"""Test data for the prototype, shaped like the export of the current Staff Segmentation tool
(sheets: Customer Experience, TL's Data, Summaries, Dashboard).

Deterministic (fixed seed), so every build gives the same people. Writes:
  data/staff-segmentation.json   the dataset, also readable by Python pages
  js/data.js                     the same dataset for the pages (window.SEG)

Rules the data follows:
  * 100+ staff in each call centre (TCC, JCC, ECC, SCC).
  * Agents report to a Team Leader in their centre, whose segment matches their core skill.
    Team Leaders report to an Ops Manager (Care Operations Lead), then a Unit Lead (one per
    family), then a BP Lead.
  * Six months of history (01 Jun 2026 to 01 Dec 2026): reporting-line changes, leave and
    returns, work-mode and skill changes, transfers, contract conversions, PIPs, promotions,
    new joiners and exits. Each staff record holds its current values; going back through its
    history gives its values on any earlier date, which is how monthly snapshots are built.
  * The ten people used in the static screens (Jane Amina Mutua, EK10408, and others) are
    included with the same names, IDs, centres and reporting lines.
"""
import json
import os
import random
from datetime import date, timedelta

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
R = random.Random(20261201)

TODAY = date(2026, 12, 1)
HISTORY_START = date(2026, 6, 1)
MONTHS = [date(2026, m, 1) for m in range(6, 13)]          # snapshot months Jun to Dec 2026

CENTRES = ["TCC", "JCC", "ECC", "SCC"]
CENTRE_INFO = {
    "TCC": ("TCC · Thika Road", ["Nairobi", "Ruiru", "Thika", "Juja", "Kiambu"], "Central"),
    "JCC": ("JCC · Jambo Contact Centre", ["Nairobi", "Kitengela", "Machakos", "Ngong", "Kikuyu"], "Nairobi"),
    "ECC": ("ECC · Eldoret", ["Eldoret", "Kitale", "Iten", "Kapsabet", "Nakuru"], "Rift Valley"),
    "SCC": ("SCC · Kisumu", ["Kisumu", "Kakamega", "Kisii", "Bungoma", "Homa Bay"], "Western & Nyanza"),
}
TOWN_REGION = {"Nairobi": "Nairobi", "Kitengela": "Nairobi", "Ngong": "Nairobi", "Machakos": "Eastern", "Kikuyu": "Central",
               "Ruiru": "Central", "Thika": "Central", "Juja": "Central", "Kiambu": "Central", "Eldoret": "Rift Valley",
               "Kitale": "Rift Valley", "Iten": "Rift Valley", "Kapsabet": "Rift Valley", "Nakuru": "Rift Valley",
               "Kisumu": "Nyanza", "Kisii": "Nyanza", "Homa Bay": "Nyanza", "Kakamega": "Western", "Bungoma": "Western"}
AGENTS_PER_CENTRE = {"TCC": 104, "JCC": 118, "ECC": 108, "SCC": 102}

ROLES = ["Analyst", "Business Manager", "Care Operations Lead", "Care Operations & Business Partner Lead",
         "Care Operations Unit Lead", "Customer Experience Executive", "Departmental Admin", "Digital Care Enablement",
         "Experience Capability Specialist", "Experience Culture Specialist", "Experience Enablement Specialist",
         "Experience Excellence Lead", "Service Recovery & Insights Specialist", "Unit Lead", "Team Leader",
         "Workforce Intelligence Unit Lead"]
SKILLS = ["Care Operations", "Social Media", "Prepay", "Postpay", "Mpesa Corporate", "FTTH", "FTTX", "Data Reversals",
          "Email", "Reversals", "Workforce Intelligence", "Partner Support", "SMS", "Digital Care Enablement",
          "Complex Resolution", "Digital Touchpoints", "Experience Assurance and Journey Redesign", "Diaspora", "CBU",
          "Unit Lead", "Team Leader"]
SEGMENTS = ["FTTX", "Digital Care Case Management", "Reversals", "Prepay", "Mpesa Corporate", "Postpay", "Partner Support",
            "BPO-CBK", "Social Media", "Reversals-Merchants", "Virtual Agent and IVR"]
# segment -> (core skills its agents hold, family, functional area)
SEGMENT_INFO = {
    "FTTX":                         (["FTTX", "FTTH"], "Home & Enterprise Care", "Voice"),
    "Digital Care Case Management": (["Email", "Digital Touchpoints"], "Digital Care", "Digital"),
    "Reversals":                    (["Reversals", "Data Reversals"], "Financial Services Care", "Back Office"),
    "Prepay":                       (["Prepay"], "Consumer Care", "Voice"),
    "Mpesa Corporate":              (["Mpesa Corporate"], "Financial Services Care", "Voice"),
    "Postpay":                      (["Postpay", "Diaspora"], "Consumer Care", "Voice"),
    "Partner Support":              (["Partner Support"], "Partner Care", "Voice"),
    "BPO-CBK":                      (["CBU", "Complex Resolution"], "Partner Care", "Back Office"),
    "Social Media":                 (["Social Media"], "Digital Care", "Digital"),
    "Reversals-Merchants":          (["Reversals"], "Financial Services Care", "Back Office"),
    "Virtual Agent and IVR":        (["SMS", "Digital Touchpoints"], "Digital Care", "Digital"),
}
CENTRE_SEGMENTS = {
    "TCC": ["Prepay", "Prepay", "Postpay", "FTTX", "Partner Support", "BPO-CBK", "Social Media", "Reversals"],
    "JCC": ["Social Media", "Social Media", "Digital Care Case Management", "Virtual Agent and IVR", "Prepay", "Postpay", "Mpesa Corporate", "FTTX", "Partner Support"],
    "ECC": ["Mpesa Corporate", "Mpesa Corporate", "Reversals", "Reversals-Merchants", "Prepay", "Postpay", "FTTX", "Partner Support"],
    "SCC": ["Prepay", "Postpay", "Postpay", "Digital Care Case Management", "Reversals", "BPO-CBK", "Partner Support", "FTTX"],
}
FAMILIES = ["Consumer Care", "Digital Care", "Financial Services Care", "Home & Enterprise Care", "Partner Care",
            "Experience Excellence", "Workforce Intelligence"]
UNIT_LEADS = {   # family -> (name, gender, role)
    "Consumer Care": ("Rose Kipruto", "F", "Care Operations Unit Lead"),
    "Digital Care": ("Mary Wambui Kimani", "F", "Unit Lead"),
    "Financial Services Care": ("Samuel Kiptoo Rotich", "M", "Care Operations Unit Lead"),
    "Home & Enterprise Care": ("Dominic Ng'eno", "M", "Unit Lead"),
    "Partner Care": ("Joseph Kimani", "M", "Care Operations Unit Lead"),
    "Experience Excellence": ("Grace Ochieng", "F", "Unit Lead"),
    "Workforce Intelligence": ("Lucy Wanjala", "F", "Workforce Intelligence Unit Lead"),
}
BP_LEADS = {   # family -> BP Lead
    "Consumer Care": "Esther Muthoni Kamau", "Digital Care": "Esther Muthoni Kamau",
    "Financial Services Care": "David Kiprop Limo", "Partner Care": "David Kiprop Limo",
    "Home & Enterprise Care": "Collins Oduor", "Experience Excellence": "Collins Oduor",
    "Workforce Intelligence": "Collins Oduor",
}
BP_LEAD_GENDER = {"Esther Muthoni Kamau": "F", "David Kiprop Limo": "M", "Collins Oduor": "M"}
HEAD = "Hellen Omwamba"
STATUS_WEIGHTS = [("Available", 860), ("Annual Leave", 35), ("Maternity Leave", 28), ("Sick Leave", 20),
                  ("Secondment", 18), ("Study Leave", 10), ("Paternity Leave", 8), ("Unpaid Leave", 6),
                  ("Extended Leave", 10), ("Suspended", 5)]
UNAVAILABLE = [s for s, _ in STATUS_WEIGHTS if s != "Available"]
CONNECTIONS = ["FTTH", "4G router", "MiFi", "Tethering"]

FIRST_F = ["Achieng", "Akinyi", "Amina", "Anne", "Beatrice", "Brenda", "Caroline", "Catherine", "Charity", "Cynthia",
           "Diana", "Dorcas", "Esther", "Eunice", "Faith", "Gladys", "Grace", "Halima", "Irene", "Janet", "Josephine",
           "Joy", "Judith", "Linda", "Lucy", "Mercy", "Mwanaisha", "Naomi", "Nancy", "Nekesa", "Purity", "Rehema",
           "Ruth", "Sharon", "Stella", "Susan", "Sylvia", "Tabitha", "Valentine", "Winnie", "Zawadi", "Zipporah",
           "Jacinta", "Lilian", "Mary", "Pauline", "Rose", "Salome", "Teresia", "Wairimu"]
FIRST_M = ["Abdi", "Allan", "Amos", "Bernard", "Brian", "Caleb", "Collins", "Daniel", "Dennis", "Edwin", "Emmanuel",
           "Eric", "Felix", "Francis", "George", "Hassan", "Ian", "Isaac", "James", "Joel", "John", "Joseph", "Kelvin",
           "Kevin", "Kipchumba", "Mark", "Martin", "Moses", "Nelson", "Omar", "Otieno", "Patrick", "Paul", "Peter",
           "Philip", "Ronald", "Samuel", "Simon", "Stephen", "Tom", "Victor", "Vincent", "Wycliffe", "Yusuf",
           "Alex", "Benson", "Cyrus", "Duncan", "Erick", "Gideon"]
MIDDLE = ["Wanjiku", "Atieno", "Chebet", "Njeri", "Auma", "Wambui", "Nduta", "Jepkosgei", "Moraa", "Nafula", "Kerubo",
          "Muthoni", "Wangari", "Adhiambo", "Jeptoo", "Kiprono", "Ochieng", "Mutua", "Kamau", "Odhiambo", "Kibet",
          "Mwangi", "Onyango", "Kiprotich", "Omondi", "Barasa", "Wafula", "Korir", "Juma", "Mohamed"]
SURNAMES = ["Kamau", "Otieno", "Mwangi", "Ochieng", "Kiprop", "Mutai", "Njoroge", "Odhiambo", "Wekesa", "Chege",
            "Kariuki", "Onyango", "Langat", "Kosgei", "Wanyama", "Maina", "Owino", "Kimani", "Ruto", "Cheruiyot",
            "Mutua", "Nyambura", "Achieng", "Omondi", "Kiplagat", "Macharia", "Gitau", "Wairimu", "Nyaga", "Abdullahi",
            "Hassan", "Ali", "Barasa", "Simiyu", "Wafula", "Kiprono", "Koech", "Rotich", "Tanui", "Nderitu",
            "Muriuki", "Githinji", "Okoth", "Opiyo", "Were", "Masika", "Nekesa", "Kilonzo", "Musyoka", "Mbithi"]

COMMENTS_ANY = ["First aider", "Fire marshal", "Fire marshal and first aider", "Medically advised WFH",
                "Medically advised day shift only", "Shift accommodation: no night shifts", "Peer coach",
                "Floor support on weekends", "Quality champion", "Assisting Complaints Desk 2 days a week",
                "Assisting Retail Experience on Saturdays", "Assisting the Email queue during peak",
                "Union representative", "Sign language interpreter"]
PLWD_NOTES = ["Screen reader and dual monitor", "Ground-floor workstation", "Ergonomic chair and adjustable desk",
              "Hearing loop at workstation", "Accessible parking bay"]

USED_IDS, USED_USERS, USED_NAMES = set(), set(), set()


def staff_id(new=False):
    while True:
        n = R.randint(14600, 15400) if new else R.randint(10100, 14400)
        sid = f"EK{n}"
        if sid not in USED_IDS:
            USED_IDS.add(sid)
            return sid


def username(name):
    p = name.lower().replace("'", "").split()
    base = p[0][0] + p[-1]
    u, i = base, 1
    while u in USED_USERS:
        i += 1
        u = f"{base}{i}"
    USED_USERS.add(u)
    return u


def person_name(gender):
    while True:
        first = R.choice(FIRST_F if gender == "F" else FIRST_M)
        name = f"{first} {R.choice(MIDDLE)} {R.choice(SURNAMES)}" if R.random() < 0.6 else f"{first} {R.choice(SURNAMES)}"
        if name not in USED_NAMES and "Wanjiru" not in name:
            USED_NAMES.add(name)
            return name


def iso(d):
    return d.isoformat()


def rand_date(a, b):
    return a + timedelta(days=R.randint(0, (b - a).days))


def weighted(pairs):
    total = sum(w for _, w in pairs)
    x = R.uniform(0, total)
    for v, w in pairs:
        x -= w
        if x <= 0:
            return v
    return pairs[-1][0]


def general_role(role):
    if role == "Customer Experience Executive":
        return "Agent"
    if role == "Team Leader":
        return "Team Leader"
    if role in ("Care Operations Lead", "Care Operations Unit Lead", "Unit Lead", "Workforce Intelligence Unit Lead",
                "Care Operations & Business Partner Lead", "Business Manager", "Experience Excellence Lead"):
        return "Management"
    return "Support"


def make(name, gender, role, centre, family, area, core, tl, **kw):
    loc, towns, _ = CENTRE_INFO[centre]
    mode = kw.get("mode") or ("WFH" if R.random() < 0.38 else "WFO")
    town = kw.get("town") or R.choice(towns)
    start = kw.get("start") or rand_date(date(2012, 1, 9), date(2026, 5, 25))
    contract = kw.get("contract") or ("FTC" if (start > date(2025, 6, 1) and R.random() < 0.7) or R.random() < 0.18 else "FTE")
    status = kw.get("status") or weighted(STATUS_WEIGHTS)
    if status in ("Maternity Leave", "Paternity Leave"):
        status = "Maternity Leave" if gender == "F" else "Paternity Leave"
    plwd = kw.get("plwd", R.random() < 0.035)
    secondary = kw.get("secondary")
    if secondary is None:
        pool = [s for s in SKILLS if s not in (core, "Unit Lead", "Team Leader", "Care Operations")]
        secondary = R.choice(pool) if R.random() < 0.68 else ""
    comments = kw.get("comments")
    if comments is None:
        notes = []
        if start >= date(2026, 3, 1):
            notes.append("New Joiner")
        if R.random() < 0.2:
            notes.append(R.choice(COMMENTS_ANY))
        if status == "Secondment":
            notes.append(R.choice(["Seconded to Retail Experience", "Seconded to Enterprise Business Unit",
                                   "Seconded to the Fraud Management team", "Seconded to the M-PESA Africa project"]))
        if plwd:
            notes.append(R.choice(PLWD_NOTES))
        comments = "; ".join(notes)
    device = kw.get("device") or (("Laptop" if R.random() < 0.78 else "VDI") if mode == "WFH" else ("VDI" if R.random() < 0.55 else "Laptop"))
    conn = kw.get("conn")
    if conn is None:
        conn = weighted([("FTTH", 48), ("4G router", 24), ("MiFi", 18), ("Tethering", 10)]) if mode == "WFH" else ""
    rec = dict(
        id=kw.get("id") or staff_id(start >= date(2026, 1, 1)), name=name, tl=tl, tlRank=kw.get("tlRank", tl),
        prevTl=kw.get("prevTl", ""), gender=gender, role=role, core=core, secondary=secondary, start=iso(start),
        contract=contract, centre=centre, mode=mode, device=device, conn=conn, comments=comments, status=status,
        plwd="PLWD" if plwd else "", username=username(name), family=family, unitLead=UNIT_LEADS[family][0],
        bpLead=BP_LEADS[family], area=area, pip=kw.get("pip") or ("Yes" if R.random() < 0.04 and role == "Customer Experience Executive" else "No"),
        rso=kw.get("rso") or ("RSO" if R.random() < 0.14 else "CCD"), generalRole=general_role(role),
        location=loc if mode == "WFO" else "Home (WFH)", town=town, region=TOWN_REGION[town],
        segment=kw.get("segment", ""), history=[], exit="",
    )
    return rec


# ------------------------------------------------------------------ the ten featured people
FEATURED = [
    # id, name, gender, role, centre, segment/family, core, secondary, tl, mode, town, contract, status, plwd, start, device, conn, pip
    ("EK10408", "Jane Amina Mutua", "F", "Customer Experience Executive", "JCC", "Social Media", "Social Media", "Email",
     "Peter Ndwiga Njeru", "WFH", "Nairobi", "FTE", "Available", True, date(2023, 1, 15), "Laptop", "FTTH", "No"),
    ("EK11873", "John Kiprono Koech", "M", "Customer Experience Executive", "ECC", "Reversals", "Reversals", "Mpesa Corporate",
     "George Mwangi Ndungu", "WFO", "Eldoret", "FTC", "Secondment", False, date(2024, 5, 2), "Laptop", "", "No"),
    ("EK10952", "Fatma Omar Alwi", "F", "Analyst", "JCC", None, "Workforce Intelligence", "Care Operations",
     "Lucy Wanjala", "WFH", "Nairobi", "FTE", "Available", False, date(2021, 9, 11), "Laptop", "MiFi", "No"),
    ("EK10217", "Peter Ndwiga Njeru", "M", "Team Leader", "JCC", "Social Media", "Team Leader", "Social Media",
     "Wilson Kiprotich Bett", "WFO", "Nairobi", "FTE", "Available", False, date(2019, 2, 20), "Laptop", "", "No"),
    ("EK10066", "Mary Wambui Kimani", "F", "Unit Lead", "JCC", None, "Unit Lead", "Care Operations",
     "Esther Muthoni Kamau", "WFO", "Nairobi", "FTE", "Available", False, date(2016, 6, 6), "Laptop", "", "No"),
    ("EK10031", "David Kiprop Limo", "M", "Care Operations & Business Partner Lead", "ECC", None, "Care Operations", "",
     HEAD, "WFO", "Eldoret", "FTE", "Available", False, date(2015, 3, 14), "Laptop", "", "No"),
    ("EK12644", "Mercy Chepngetich Rono", "F", "Customer Experience Executive", "ECC", "Prepay", "Prepay", "",
     "Kennedy Ouma Were", "WFO", "Eldoret", "FTC", "Extended Leave", False, date(2024, 8, 9), "Laptop", "", "No"),
    ("EK10388", "George Mwangi Ndungu", "M", "Team Leader", "ECC", "Reversals", "Team Leader", "Mpesa Corporate",
     "Philip Kiprotich Sang", "WFO", "Eldoret", "FTE", "Available", False, date(2018, 10, 30), "VDI", "", "No"),
    ("EK13102", "Vivian Nafula Simiyu", "F", "Customer Experience Executive", "SCC", "Partner Support", "Partner Support", "",
     "Hezron Odhiambo Ouma", "WFO", "Kisumu", "FTC", "Available", False, date(2025, 1, 17), "Laptop", "", "No"),
    ("EK12290", "Arthur Pendragon", "M", "Customer Experience Executive", "SCC", "Postpay", "Postpay", "Prepay",
     "Brenda Achieng Otieno", "WFO", "Kisumu", "FTE", "Available", True, date(2023, 4, 3), "Laptop", "", "No"),
]


def build():
    staff, tls = [], []
    for n in ["Jane Amina Mutua", "Peter Ndwiga Njeru", "George Mwangi Ndungu", HEAD] + [v[0] for v in UNIT_LEADS.values()] + list(BP_LEAD_GENDER):
        USED_NAMES.add(n)
    for f in FEATURED:
        USED_IDS.add(f[0])

    # leadership: BP Leads and Unit Leads
    for name, g in BP_LEAD_GENDER.items():
        if name == "David Kiprop Limo":
            continue
        fam = next(f for f, b in BP_LEADS.items() if b == name)
        staff.append(make(name, g, "Care Operations & Business Partner Lead", R.choice(["JCC", "TCC"]), fam, "Leadership",
                          "Care Operations", HEAD, secondary="", status="Available", plwd=False, mode="WFO",
                          start=rand_date(date(2012, 1, 9), date(2017, 1, 1)), contract="FTE", comments="", pip="No"))
    for fam, (name, g, role) in UNIT_LEADS.items():
        if name == "Mary Wambui Kimani":
            continue
        staff.append(make(name, g, role, R.choice(CENTRES), fam, "Leadership", "Unit Lead", BP_LEADS[fam], secondary="Care Operations",
                          status="Available", plwd=False, mode="WFO", start=rand_date(date(2012, 1, 9), date(2019, 1, 1)),
                          contract="FTE", comments="", pip="No"))

    featured = {}
    for (sid, name, g, role, centre, seg, core, sec, tl, mode, town, contract, status, plwd, start, device, conn, pip) in FEATURED:
        if seg:
            fam, area = SEGMENT_INFO[seg][1], SEGMENT_INFO[seg][2]
        elif role == "Analyst":
            fam, area = "Workforce Intelligence", "Support & Enablement"
        elif role == "Unit Lead":
            fam, area = "Digital Care", "Leadership"
        else:
            fam, area = "Financial Services Care", "Leadership"
        rec = make(name, g, role, centre, fam, area, core, tl, id=sid, secondary=sec, mode=mode, town=town, contract=contract,
                   status=status, plwd=plwd, start=start, device=device, conn=conn, pip=pip, segment=seg or "",
                   comments="Screen reader and dual monitor" if plwd else ("Seconded to the Fraud Management team" if status == "Secondment" else ""))
        featured[sid] = rec
        staff.append(rec)

    # per centre: ops managers, team leaders (TL's Data), agents, support roles
    for centre in CENTRES:
        segs = CENTRE_SEGMENTS[centre]
        ops = []
        for i in range(2):
            g = R.choice("FM")
            name = {("ECC", 0): "Philip Kiprotich Sang", ("JCC", 0): "Wilson Kiprotich Bett"}.get((centre, i)) or person_name(g)
            USED_NAMES.add(name)
            fam = SEGMENT_INFO[segs[i * 4]][1]
            staff.append(make(name, "M" if name in ("Philip Kiprotich Sang", "Wilson Kiprotich Bett") else g, "Care Operations Lead",
                              centre, fam, "Leadership", "Care Operations", UNIT_LEADS[fam][0], secondary="Team Leader",
                              status="Available", plwd=False, mode="WFO", contract="FTE", comments="", pip="No",
                              start=rand_date(date(2013, 1, 1), date(2020, 1, 1))))
            ops.append(name)
        named = {("JCC", 0): "EK10217", ("ECC", 2): "EK10388"}
        fixed_tl = {("ECC", 4): "Kennedy Ouma Were", ("SCC", 6): "Hezron Odhiambo Ouma", ("SCC", 1): "Brenda Achieng Otieno"}
        fixed_g = {"Kennedy Ouma Were": "M", "Hezron Odhiambo Ouma": "M", "Brenda Achieng Otieno": "F"}
        centre_tls = []
        for i, seg in enumerate(segs):
            om = ops[0] if i < len(segs) / 2 else ops[1]
            if (centre, i) in named:
                rec = featured[named[(centre, i)]]
                rec["segment"] = seg
                rec["tl"] = rec["tlRank"] = om
            else:
                g = R.choice("FFM")
                name = fixed_tl.get((centre, i)) or person_name(g)
                USED_NAMES.add(name)
                fam, area = SEGMENT_INFO[seg][1], SEGMENT_INFO[seg][2]
                rec = make(name, fixed_g.get(name, g), "Team Leader", centre, fam, area, "Team Leader", om,
                           secondary=R.choice(SEGMENT_INFO[seg][0]), status="Available" if R.random() < 0.94 else "Annual Leave",
                           plwd=False, pip="No", start=rand_date(date(2013, 1, 1), date(2024, 6, 1)), contract="FTE", segment=seg)
                staff.append(rec)
            tls.append(dict(station=centre, name=rec["name"], segment=seg, opsManager=om, gender=rec["gender"], id=rec["id"]))
            centre_tls.append((rec["name"], seg))

        # agents
        target = AGENTS_PER_CENTRE[centre]
        have = sum(1 for s in staff if s["centre"] == centre and s["role"] == "Customer Experience Executive")
        weights = [R.uniform(0.8, 1.25) for _ in centre_tls]
        for k in range(target - have):
            tl, seg = R.choices(centre_tls, weights)[0]
            core = R.choice(SEGMENT_INFO[seg][0])
            g = "F" if R.random() < 0.56 else "M"
            new = R.random() < 0.09
            start = (TODAY if R.random() < 0.3 else rand_date(date(2026, 6, 2), date(2026, 11, 20))) if new else None   # intakes also start on the 1st
            rec = make(person_name(g), g, "Customer Experience Executive", centre, SEGMENT_INFO[seg][1], SEGMENT_INFO[seg][2], core, tl,
                       start=start, segment=seg, contract="FTC" if new else None, status="Available" if new else None)
            staff.append(rec)

        # support and enablement roles
        support = ["Analyst", "Experience Capability Specialist", "Service Recovery & Insights Specialist", "Departmental Admin",
                   "Digital Care Enablement", "Experience Enablement Specialist", "Experience Culture Specialist"]
        if centre in ("JCC", "TCC"):
            support += ["Business Manager", "Experience Excellence Lead", "Analyst"]
        for role in support:
            g = R.choice("FM")
            fam = "Workforce Intelligence" if role == "Analyst" else ("Digital Care" if role == "Digital Care Enablement" else "Experience Excellence")
            core = {"Analyst": "Workforce Intelligence", "Digital Care Enablement": "Digital Care Enablement",
                    "Service Recovery & Insights Specialist": "Complex Resolution"}.get(role, "Experience Assurance and Journey Redesign")
            staff.append(make(person_name(g), g, role, centre, fam, "Support & Enablement", core, UNIT_LEADS[fam][0], pip="No"))

    # previous team leader and ranking TL for agents
    by_centre_tl = {}
    for t in tls:
        by_centre_tl.setdefault(t["station"], []).append(t["name"])
    for s in staff:
        if s["role"] == "Customer Experience Executive" and s["id"] not in ("EK10408",) and R.random() < 0.55:
            s["prevTl"] = R.choice([n for n in by_centre_tl[s["centre"]] if n != s["tl"]])
        s["tlRank"] = s["tl"] if R.random() < 0.96 or not s["prevTl"] else s["prevTl"]
    featured["EK10408"]["prevTl"] = "Grace Wanjiku Kariuki"

    exits = make_exits(staff, tls)
    movements = make_history(staff, tls)
    staff += exits

    for t in tls:   # number of agents: current direct reports who are agents
        t["agents"] = sum(1 for s in staff if s["tl"] == t["name"] and s["role"] == "Customer Experience Executive" and not s["exit"])
    return staff, tls, movements


def make_exits(staff, tls):
    """People who left during the six months: they show in earlier snapshots only."""
    out = []
    for i in range(16):
        t = R.choice(tls)
        seg = t["segment"]
        g = R.choice("FM")
        start = rand_date(date(2016, 1, 1), date(2025, 12, 1))
        rec = make(person_name(g), g, "Customer Experience Executive", t["station"], SEGMENT_INFO[seg][1], SEGMENT_INFO[seg][2],
                   R.choice(SEGMENT_INFO[seg][0]), t["name"], start=start, segment=seg, status="Available", pip="No")
        rec["exit"] = iso(rand_date(date(2026, 6, 10), date(2026, 11, 25)))
        rec["status"] = "Exited"
        out.append(rec)
    return out


REASONS = {
    "tl": ["Team rebalancing", "Segment reshuffle", "Team leader capacity", "Business restructure", "Shift pattern change"],
    "status": ["Leave approved", "Returned to work", "Secondment agreed", "Medical recommendation"],
    "mode": ["Medically advised WFH", "Seat plan change", "Performance review outcome", "Personal request approved"],
    "secondary": ["Cross-skilling programme", "Peak support", "Skills refresh"],
    "core": ["Moved to a new segment", "Cross-skilled and moved"],
    "centre": ["Relocation request", "Centre rebalancing"],
    "contract": ["Converted to permanent"],
    "pip": ["Performance improvement plan started", "Performance improvement plan closed"],
    "role": ["Promoted to Team Leader"],
}
APPROVERS = ["Kevin Mutai", "Kevin Mutai", "Mary Wambui Kimani", "Rose Kipruto", "Samuel Kiptoo Rotich"]


def make_history(staff, tls):
    """Changes between 01 Jun and 01 Dec 2026. Each record keeps its current values; its history
    lists what changed, oldest first, so its value on any earlier date can be worked out."""
    movements, seq = [], [1500]
    # every status in the vocabulary has at least two people, so every status filter returns staff
    featured = {f[0] for f in FEATURED}
    for st in UNAVAILABLE:
        have = sum(1 for x in staff if x["status"] == st and not x["exit"])
        pool = [x for x in staff if x["status"] == "Available" and not x["exit"] and x["id"] not in featured
                and x["role"] == "Customer Experience Executive"
                and {"Maternity Leave": "F", "Paternity Leave": "M"}.get(st, x["gender"]) == x["gender"]]
        for x in R.sample(pool, max(0, 2 - have)):
            x["status"] = st
    tl_names = {}
    for t in tls:
        tl_names.setdefault(t["station"], []).append(t["name"])

    def add(s, field, frm, to, d, end="", reason=None):
        seq[0] += R.randint(1, 3)
        ev = dict(ref=f"MV-{seq[0]}", field=field, frm=frm, to=to, date=iso(d), end=end,
                  reason=reason or R.choice(REASONS.get(field, ["Update"])), by=R.choice(APPROVERS))
        s["history"].append(ev)
        movements.append(dict(ev, id=s["id"]))

    agents = [s for s in staff if s["role"] == "Customer Experience Executive"]
    windows = lambda: rand_date(HISTORY_START + timedelta(days=3), TODAY - timedelta(days=4))
    # joiners
    for s in staff:
        if s["start"] >= iso(HISTORY_START):
            add(s, "join", "", s["role"], date.fromisoformat(s["start"]), reason="New joiner onboarded")
    # reporting line changes: current tl is the "to" value
    for s in R.sample(agents, 70):
        if not s["prevTl"]:
            s["prevTl"] = R.choice([n for n in tl_names[s["centre"]] if n != s["tl"]])
        d = TODAY if R.random() < 0.12 else windows()   # some reshuffles take effect on 1 Dec
        if s["start"] < iso(d):
            add(s, "tl", s["prevTl"], s["tl"], d, reason="December reshuffle" if d == TODAY else None)
    # status: people now away started their leave in the window; some returned
    for s in staff:
        if s["status"] in UNAVAILABLE and R.random() < 0.75:
            d = windows()
            if s["start"] < iso(d):
                end = iso(d + timedelta(days={"Maternity Leave": 90, "Paternity Leave": 14, "Annual Leave": 21}.get(s["status"], 60)))
                add(s, "status", "Available", s["status"], d, end=end, reason="Leave approved" if "Leave" in s["status"] else "Secondment agreed" if s["status"] == "Secondment" else "Status update")
    for s in R.sample([a for a in agents if a["status"] == "Available"], 36):
        reason = R.choice(["Annual Leave", "Sick Leave", "Maternity Leave", "Study Leave", "Secondment"])
        if reason == "Maternity Leave" and s["gender"] == "M":
            reason = "Paternity Leave"
        a = windows()
        b = a + timedelta(days=R.randint(10, 75))
        if b < TODAY - timedelta(days=1) and s["start"] < iso(a):
            add(s, "status", "Available", reason, a, end=iso(b), reason="Leave approved")
            add(s, "status", reason, "Available", b, reason="Returned to work")
    # work mode
    for s in R.sample(agents, 28):
        d = windows()
        if s["start"] < iso(d):
            add(s, "mode", "WFO" if s["mode"] == "WFH" else "WFH", s["mode"], d)
    # skills
    for s in R.sample(agents, 40):
        d = windows()
        if s["start"] < iso(d) and s["secondary"]:
            add(s, "secondary", "", s["secondary"], d)
    # contract conversions (FTC -> FTE)
    for s in R.sample([a for a in staff if a["contract"] == "FTE" and a["start"] < "2025-09-01"], 14):
        add(s, "contract", "FTC", "FTE", windows())
    # PIPs
    for s in [a for a in agents if a["pip"] == "Yes"]:
        d = windows()
        if s["start"] < iso(d):
            add(s, "pip", "No", "Yes", d)
    for s in R.sample([a for a in agents if a["pip"] == "No" and a["start"] < "2026-01-01"], 9):
        a = windows()
        b = a + timedelta(days=60)
        if b < TODAY:
            add(s, "pip", "No", "Yes", a)
            add(s, "pip", "Yes", "No", b)
    # centre transfers
    for s in R.sample(agents, 6):
        d = windows()
        if s["start"] < iso(d):
            add(s, "centre", R.choice([c for c in CENTRES if c != s["centre"]]), s["centre"], d)
    for s in staff:
        s["history"].sort(key=lambda e: e["date"])
        # chain repeated changes of one field so each "from" matches the previous "to"
        by_field = {}
        for e in s["history"]:
            by_field.setdefault(e["field"], []).append(e)
        for field, evs in by_field.items():
            if field in ("join",):
                continue
            cur = s.get({"tl": "tl", "status": "status", "mode": "mode", "secondary": "secondary", "contract": "contract",
                         "pip": "pip", "centre": "centre", "core": "core", "role": "role"}[field], "")
            for e in reversed(evs):
                e["to"] = cur
                if e["frm"] == cur:
                    e["frm"] = "Available" if field == "status" and cur != "Available" else e["frm"]
                cur = e["frm"]
    for s in staff:
        if s["exit"]:
            add(s, "exit", s["role"], "Exited", date.fromisoformat(s["exit"]), reason=R.choice(["Resigned", "End of contract", "Relocated", "Retired"]))
    # keep the movements list in step with the chained values
    lookup = {(e["ref"]): e for s in staff for e in s["history"]}
    movements = [dict(lookup[m["ref"]], id=m["id"]) for m in movements]
    movements.sort(key=lambda m: m["date"], reverse=True)
    return movements


def main():
    staff, tls, movements = build()
    for s in staff:
        assert s["tl"], s["name"]
    by_centre = {c: sum(1 for s in staff if s["centre"] == c and not s["exit"]) for c in CENTRES}
    assert all(v >= 100 for v in by_centre.values()), by_centre
    # staffing plan: agents needed per core skill and call centre (WFM's requirement, used for skill gaps)
    RQ = random.Random(7)
    required = {}
    for s in staff:
        if s["role"] == "Customer Experience Executive" and not s["exit"]:
            required.setdefault(s["core"], {}).setdefault(s["centre"], 0)
            required[s["core"]][s["centre"]] += 1
    for k in sorted(required):
        for c in sorted(required[k]):
            n = required[k][c]
            required[k][c] = n + max(0, round(n * RQ.uniform(-0.04, 0.16)))
    data = dict(today=iso(TODAY), required=required, historyStart=iso(HISTORY_START), months=[iso(m) for m in MONTHS],
                centres=CENTRES, families=FAMILIES, roles=ROLES, skills=SKILLS, segments=SEGMENTS,
                connections=CONNECTIONS, devices=["Laptop", "VDI"], statuses=[s for s, _ in STATUS_WEIGHTS],
                head=HEAD, staff=staff, tls=tls, movements=movements)
    os.makedirs(os.path.join(ROOT, "data"), exist_ok=True)
    with open(os.path.join(ROOT, "data", "staff-segmentation.json"), "w") as f:
        json.dump(data, f, indent=1)
    with open(os.path.join(ROOT, "js", "data.js"), "w") as f:
        f.write("/* Generated by tools/gen_data.py. Test data shaped like the Staff Segmentation export. */\n")
        f.write("window.SEG = " + json.dumps(data, separators=(",", ":")) + ";\n")
    return data, by_centre


if __name__ == "__main__":
    d, bc = main()
    print(f"{len(d['staff'])} staff ({sum(1 for s in d['staff'] if s['exit'])} exited), by centre {bc}, "
          f"{len(d['tls'])} team leaders, {len(d['movements'])} movements")
