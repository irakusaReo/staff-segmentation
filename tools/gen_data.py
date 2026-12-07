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

# Every role in the Customer Care Department (Andre, 7 Dec 2026)
ROLES = ["Care Operations Lead",
         "Care Operations & Business Partner Lead – CBU, S&D & TCC", "Care Operations & Business Partner Lead – EBPS & Fixed",
         "Care Operations & Business Partner Lead – FS, BPO & SCC", "Care Operations & Business Partner Lead - ECC",
         "Workforce Intelligence, Resolution & Business Partner Lead – Corporate Risk",
         "Digital Touchpoints & Business Partner Lead - Technology", "Experience Excellence Lead",
         "Business Manager - Digital Care and Experience",
         "Care Operations Unit Lead - Frontline", "Unit Lead", "Complex Resolution - Unit Lead",
         "Experience Assurance and Governance - Unit Lead CBO", "Experience Assurance and Governance - Unit Lead EBPS & FTTx",
         "Experience Assurance and Governance - Unit Lead FS", "Experience Assurance and Governance - Unit Lead DC&E",
         "Experience Assurance and Governance - Unit Lead S&D", "Experience Assurance and Governance - Unit Lead Tech & Risk",
         "Experience Excellence - Unit Lead", "Digital Care Case Management - Unit Lead", "Workforce Intelligence - Unit Lead",
         "Social Media Care - Unit Lead",
         "Team Leader - Care Operations", "Team Leader - Social Media Care", "Team Leader - Digital Care Case Management",
         "Team Leader - Virtual Agent and IVR",
         "Customer Experience Executive", "Analyst - Complex Resolution", "Analyst - Workforce Intelligence Planning",
         "Analyst - Workforce Intelligence Real Time", "Service Recovery & Insights Specialist",
         "Experience Assurance & Journey Redesign Specialist", "Experience Capability Specialist",
         "Experience Enablement Specialist", "Experience Culture Specialist", "Digital Care Enablement",
         "Departmental Administrator"]
SKILLS = ["Care Operations", "Social Media", "Prepay", "Postpay", "Mpesa Corporate", "FTTH", "FTTX", "Data Reversals",
          "Email", "Reversals", "Workforce Intelligence", "Partner Support", "SMS", "Digital Care Enablement",
          "Complex Resolution", "Digital Touchpoints", "Experience Assurance and Journey Redesign", "Diaspora", "CBU",
          "Unit Lead", "Team Leader"]
SEGMENTS = ["FTTX", "Digital Care Case Management", "Reversals", "Prepay", "Mpesa Corporate", "Postpay", "Partner Support",
            "BPO-CBK", "Social Media", "Reversals-Merchants", "Virtual Agent and IVR"]
# segment -> (core skills its agents hold, family, functional area)
SEGMENT_INFO = {
    "FTTX":                         (["FTTX", "FTTH"], "Care Operations", "Voice"),
    "Digital Care Case Management": (["Email", "Digital Touchpoints"], "Digital Care Case Management", "Digital"),
    "Reversals":                    (["Reversals", "Data Reversals"], "Care Operations", "Back Office"),
    "Prepay":                       (["Prepay"], "Care Operations", "Voice"),
    "Mpesa Corporate":              (["Mpesa Corporate"], "Care Operations", "Voice"),
    "Postpay":                      (["Postpay", "Diaspora"], "Care Operations", "Voice"),
    "Partner Support":              (["Partner Support"], "Care Operations", "Voice"),
    "BPO-CBK":                      (["CBU", "Complex Resolution"], "Complex Resolution", "Back Office"),
    "Social Media":                 (["Social Media"], "Social Media Care", "Digital"),
    "Reversals-Merchants":          (["Reversals"], "Complex Resolution", "Back Office"),
    "Virtual Agent and IVR":        (["SMS", "Digital Touchpoints"], "Digital Care Enablement", "Digital"),
}
CENTRE_SEGMENTS = {
    "TCC": ["Prepay", "Prepay", "Postpay", "FTTX", "Partner Support", "BPO-CBK", "Social Media", "Reversals"],
    "JCC": ["Social Media", "Social Media", "Digital Care Case Management", "Virtual Agent and IVR", "Prepay", "Postpay", "Mpesa Corporate", "FTTX", "Partner Support"],
    "ECC": ["Mpesa Corporate", "Mpesa Corporate", "Reversals", "Reversals-Merchants", "Prepay", "Postpay", "FTTX", "Partner Support"],
    "SCC": ["Prepay", "Postpay", "Postpay", "Digital Care Case Management", "Reversals", "BPO-CBK", "Partner Support", "FTTX"],
}
# Family = unit. Each unit has one or more Unit Leads; Care Operations has one per call centre.
FAMILIES = ["Care Operations", "Complex Resolution", "Experience Assurance and Governance", "Experience Excellence",
            "Digital Care Case Management", "Workforce Intelligence", "Digital Care Enablement", "Social Media Care"]
UNIT_LEADS = [   # unit, name, gender, role, scope (call centre for Care Operations, stream for EA&G), BP lead
    ("Care Operations", "Rose Kipruto", "F", "Care Operations Unit Lead - Frontline", "TCC", "Esther Muthoni Kamau"),
    ("Care Operations", "Dominic Ng'eno", "M", "Care Operations Unit Lead - Frontline", "JCC", "Collins Oduor"),
    ("Care Operations", "Samuel Kiptoo Rotich", "M", "Unit Lead", "ECC", "David Kiprop Limo"),
    ("Care Operations", "Joseph Kimani", "M", "Unit Lead", "SCC", "Beatrice Wanjala Okello"),
    ("Complex Resolution", "Grace Ochieng", "F", "Complex Resolution - Unit Lead", "", "Martin Kiprotich Langat"),
    ("Experience Assurance and Governance", "Naomi Chebet Kirui", "F", "Experience Assurance and Governance - Unit Lead CBO", "CBO", "Martin Kiprotich Langat"),
    ("Experience Assurance and Governance", "Vincent Otieno Oduya", "M", "Experience Assurance and Governance - Unit Lead EBPS & FTTx", "EBPS & FTTx", "Martin Kiprotich Langat"),
    ("Experience Assurance and Governance", "Judith Moraa Nyakundi", "F", "Experience Assurance and Governance - Unit Lead FS", "FS", "Martin Kiprotich Langat"),
    ("Experience Assurance and Governance", "Ian Kiprono Sigei", "M", "Experience Assurance and Governance - Unit Lead DC&E", "DC&E", "Martin Kiprotich Langat"),
    ("Experience Assurance and Governance", "Zipporah Wambui Gathoni", "F", "Experience Assurance and Governance - Unit Lead S&D", "S&D", "Martin Kiprotich Langat"),
    ("Experience Assurance and Governance", "Nelson Ouma Ogola", "M", "Experience Assurance and Governance - Unit Lead Tech & Risk", "Tech & Risk", "Martin Kiprotich Langat"),
    ("Experience Excellence", "Linda Akinyi Odera", "F", "Experience Excellence - Unit Lead", "", "Agnes Njambi Karanja"),
    ("Digital Care Case Management", "Kevin Kiprop Bii", "M", "Digital Care Case Management - Unit Lead", "", "Patrick Mwenda Muriithi"),
    ("Workforce Intelligence", "Lucy Wanjala", "F", "Workforce Intelligence - Unit Lead", "", "Martin Kiprotich Langat"),
    ("Digital Care Enablement", "Purity Nyokabi Wainaina", "F", "Unit Lead", "", "Patrick Mwenda Muriithi"),
    ("Social Media Care", "Mary Wambui Kimani", "F", "Social Media Care - Unit Lead", "", "Patrick Mwenda Muriithi"),
]
BP_LEAD_INFO = {   # name -> (gender, role)
    "Esther Muthoni Kamau": ("F", "Care Operations & Business Partner Lead – CBU, S&D & TCC"),
    "Collins Oduor": ("M", "Care Operations & Business Partner Lead – EBPS & Fixed"),
    "Beatrice Wanjala Okello": ("F", "Care Operations & Business Partner Lead – FS, BPO & SCC"),
    "David Kiprop Limo": ("M", "Care Operations & Business Partner Lead - ECC"),
    "Martin Kiprotich Langat": ("M", "Workforce Intelligence, Resolution & Business Partner Lead – Corporate Risk"),
    "Patrick Mwenda Muriithi": ("M", "Digital Touchpoints & Business Partner Lead - Technology"),
    "Agnes Njambi Karanja": ("F", "Experience Excellence Lead"),
}
BP_LEAD_GENDER = {k: v[0] for k, v in BP_LEAD_INFO.items()}


_EAG = [0]


def unit_lead(unit, centre):
    """The Unit Lead a person in this unit reports to (Care Operations: their call centre's lead)."""
    leads = [u for u in UNIT_LEADS if u[0] == unit]
    if unit == "Care Operations":
        return next(u for u in leads if u[4] == centre)
    if unit == "Experience Assurance and Governance":   # spread specialists across the six stream leads
        _EAG[0] += 1
        return leads[_EAG[0] % len(leads)]
    return leads[0]


HEAD = "Hellen Omwamba"   # Care Operations Lead, top of the hierarchy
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
    if role.startswith("Team Leader"):
        return "Team Leader"
    if "Lead" in role or role.startswith("Business Manager"):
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
    if "unitLead" not in kw:
        ul = unit_lead(family, centre)
        kw["unitLead"], kw["bpLead"] = ul[1], ul[5]
    rec = dict(
        id=kw.get("id") or staff_id(start >= date(2026, 1, 1)), name=name, tl=tl, tlRank=kw.get("tlRank", tl),
        prevTl=kw.get("prevTl", ""), gender=gender, role=role, core=core, secondary=secondary, start=iso(start),
        contract=contract, centre=centre, mode=mode, device=device, conn=conn, comments=comments, status=status,
        plwd="PLWD" if plwd else "", username=username(name), family=family, unitLead=kw["unitLead"], bpLead=kw["bpLead"], area=area, pip=kw.get("pip") or ("Yes" if R.random() < 0.04 and role == "Customer Experience Executive" else "No"),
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
    ("EK10952", "Fatma Omar Alwi", "F", "Analyst - Workforce Intelligence Planning", "JCC", None, "Workforce Intelligence", "Care Operations",
     "Lucy Wanjala", "WFH", "Nairobi", "FTE", "Available", False, date(2021, 9, 11), "Laptop", "MiFi", "No"),
    ("EK10217", "Peter Ndwiga Njeru", "M", "Team Leader - Social Media Care", "JCC", "Social Media", "Team Leader", "Social Media",
     "Wilson Kiprotich Bett", "WFO", "Nairobi", "FTE", "Available", False, date(2019, 2, 20), "Laptop", "", "No"),
    ("EK10066", "Mary Wambui Kimani", "F", "Social Media Care - Unit Lead", "JCC", None, "Unit Lead", "Social Media",
     "Patrick Mwenda Muriithi", "WFO", "Nairobi", "FTE", "Available", False, date(2016, 6, 6), "Laptop", "", "No"),
    ("EK10031", "David Kiprop Limo", "M", "Care Operations & Business Partner Lead - ECC", "ECC", None, "Care Operations", "",
     HEAD, "WFO", "Eldoret", "FTE", "Available", False, date(2015, 3, 14), "Laptop", "", "No"),
    ("EK12644", "Mercy Chepngetich Rono", "F", "Customer Experience Executive", "ECC", "Prepay", "Prepay", "",
     "Kennedy Ouma Were", "WFO", "Eldoret", "FTC", "Extended Leave", False, date(2024, 8, 9), "Laptop", "", "No"),
    ("EK10388", "George Mwangi Ndungu", "M", "Team Leader - Care Operations", "ECC", "Reversals", "Team Leader", "Mpesa Corporate",
     "Philip Kiprotich Sang", "WFO", "Eldoret", "FTE", "Available", False, date(2018, 10, 30), "VDI", "", "No"),
    ("EK13102", "Vivian Nafula Simiyu", "F", "Customer Experience Executive", "SCC", "Partner Support", "Partner Support", "",
     "Hezron Odhiambo Ouma", "WFO", "Kisumu", "FTC", "Available", False, date(2025, 1, 17), "Laptop", "", "No"),
    ("EK12290", "Arthur Pendragon", "M", "Customer Experience Executive", "SCC", "Postpay", "Postpay", "Prepay",
     "Brenda Achieng Otieno", "WFO", "Kisumu", "FTE", "Available", True, date(2023, 4, 3), "Laptop", "", "No"),
]


TL_ROLE = {"Social Media Care": "Team Leader - Social Media Care", "Digital Care Case Management": "Team Leader - Digital Care Case Management",
           "Digital Care Enablement": "Team Leader - Virtual Agent and IVR"}


def build():
    staff, tls = [], []
    for n in ["Jane Amina Mutua", "Peter Ndwiga Njeru", "George Mwangi Ndungu", HEAD] + [u[1] for u in UNIT_LEADS] + list(BP_LEAD_INFO):
        USED_NAMES.add(n)
    for f in FEATURED:
        USED_IDS.add(f[0])
    lead_start = lambda: rand_date(date(2012, 1, 9), date(2019, 1, 1))
    lead = dict(secondary="", status="Available", plwd=False, mode="WFO", contract="FTE", comments="", pip="No")

    # Care Operations Lead, BP leads, Unit Leads
    staff.append(make(HEAD, "F", "Care Operations Lead", "JCC", "Care Operations", "Leadership", "Care Operations", "",
                      start=date(2011, 3, 1), unitLead="", bpLead="", **lead))
    bp_unit = {}
    for u in UNIT_LEADS:
        bp_unit.setdefault(u[5], (u[0], u[4] if u[0] == "Care Operations" else R.choice(["JCC", "TCC"])))
    for name, (g, role) in BP_LEAD_INFO.items():
        if name == "David Kiprop Limo":
            continue
        unit, centre = bp_unit[name]
        staff.append(make(name, g, role, centre, unit, "Leadership", "Care Operations", HEAD, start=lead_start(),
                          unitLead="", bpLead=HEAD, **lead))
    for unit, name, g, role, scope, bp in UNIT_LEADS:
        if name == "Mary Wambui Kimani":
            continue
        centre = scope if scope in CENTRES else R.choice(["JCC", "TCC", "JCC"])
        core = {"Workforce Intelligence": "Workforce Intelligence", "Complex Resolution": "Complex Resolution",
                "Experience Assurance and Governance": "Experience Assurance and Journey Redesign",
                "Digital Care Enablement": "Digital Care Enablement"}.get(unit, "Unit Lead")
        staff.append(make(name, g, role, centre, unit, "Leadership", core, bp, start=lead_start(), unitLead=name, bpLead=bp,
                          **dict(lead, secondary="Care Operations")))

    featured = {}
    for (sid, name, g, role, centre, seg, core, sec, tl, mode, town, contract, status, plwd, start, device, conn, pip) in FEATURED:
        extra = {}
        if seg:
            fam, area = SEGMENT_INFO[seg][1], SEGMENT_INFO[seg][2]
        elif role.startswith("Analyst"):
            fam, area = "Workforce Intelligence", "Support & Enablement"
        elif "Unit Lead" in role:
            fam, area = "Social Media Care", "Leadership"
            extra = dict(unitLead=name, bpLead=tl)
        else:
            fam, area = "Care Operations", "Leadership"
            extra = dict(unitLead="", bpLead=HEAD)
        rec = make(name, g, role, centre, fam, area, core, tl, id=sid, **extra, secondary=sec, mode=mode, town=town, contract=contract,
                   status=status, plwd=plwd, start=start, device=device, conn=conn, pip=pip, segment=seg or "",
                   comments="Screen reader and dual monitor" if plwd else ("Seconded to the Fraud Management team" if status == "Secondment" else ""))
        featured[sid] = rec
        staff.append(rec)

    # per centre: team leaders (TL's Data). "Ops manager" is the team leader's Unit Lead.
    for centre in CENTRES:
        segs = CENTRE_SEGMENTS[centre]
        named = {("JCC", 0): "EK10217", ("ECC", 2): "EK10388"}
        fixed_tl = {("ECC", 4): "Kennedy Ouma Were", ("SCC", 6): "Hezron Odhiambo Ouma", ("SCC", 1): "Brenda Achieng Otieno"}
        fixed_g = {"Kennedy Ouma Were": "M", "Hezron Odhiambo Ouma": "M", "Brenda Achieng Otieno": "F"}
        centre_tls = []
        for i, seg in enumerate(segs):
            fam, area = SEGMENT_INFO[seg][1], SEGMENT_INFO[seg][2]
            ul = unit_lead(fam, centre)
            if (centre, i) in named:
                rec = featured[named[(centre, i)]]
                rec["segment"] = seg
                rec["tl"] = rec["tlRank"] = ul[1]
                rec["unitLead"], rec["bpLead"] = ul[1], ul[5]
            else:
                g = R.choice("FFM")
                name = fixed_tl.get((centre, i)) or person_name(g)
                USED_NAMES.add(name)
                rec = make(name, fixed_g.get(name, g), TL_ROLE.get(fam, "Team Leader - Care Operations"), centre, fam, area, "Team Leader", ul[1],
                           secondary=R.choice(SEGMENT_INFO[seg][0]), status="Available" if R.random() < 0.94 else "Annual Leave",
                           plwd=False, pip="No", start=rand_date(date(2013, 1, 1), date(2024, 6, 1)), contract="FTE", segment=seg,
                           unitLead=ul[1], bpLead=ul[5])
                staff.append(rec)
            tls.append(dict(station=centre, name=rec["name"], segment=seg, opsManager=ul[1], unit=fam, gender=rec["gender"], id=rec["id"]))
            centre_tls.append((rec["name"], seg))

        # agents
        target = AGENTS_PER_CENTRE[centre]
        have = sum(1 for s in staff if s["centre"] == centre and s["role"] == "Customer Experience Executive")
        weights = [R.uniform(0.8, 1.25) for _ in centre_tls]
        TL_LEAD = {t["name"]: (t["opsManager"], unit_lead(t["unit"], centre)[5]) for t in tls}
        for k in range(target - have):
            tl, seg = R.choices(centre_tls, weights)[0]
            core = R.choice(SEGMENT_INFO[seg][0])
            g = "F" if R.random() < 0.56 else "M"
            new = R.random() < 0.09
            start = (TODAY if R.random() < 0.3 else rand_date(date(2026, 6, 2), date(2026, 11, 20))) if new else None   # intakes also start on the 1st
            rec = make(person_name(g), g, "Customer Experience Executive", centre, SEGMENT_INFO[seg][1], SEGMENT_INFO[seg][2], core, tl,
                       start=start, segment=seg, contract="FTC" if new else None, status="Available" if new else None,
                       unitLead=TL_LEAD[tl][0], bpLead=TL_LEAD[tl][1])
            staff.append(rec)

        # support and specialist roles, spread across the centres
        support = [("Analyst - Complex Resolution", "Complex Resolution", "Complex Resolution"),
                   ("Service Recovery & Insights Specialist", "Complex Resolution", "Complex Resolution"),
                   ("Experience Assurance & Journey Redesign Specialist", "Experience Assurance and Governance", "Experience Assurance and Journey Redesign"),
                   ("Experience Assurance & Journey Redesign Specialist", "Experience Assurance and Governance", "Experience Assurance and Journey Redesign"),
                   ("Experience Capability Specialist", "Experience Excellence", "Experience Assurance and Journey Redesign"),
                   ("Experience Enablement Specialist", "Experience Excellence", "Experience Assurance and Journey Redesign"),
                   ("Experience Culture Specialist", "Experience Excellence", "Experience Assurance and Journey Redesign"),
                   ("Analyst - Workforce Intelligence Real Time", "Workforce Intelligence", "Workforce Intelligence"),
                   ("Digital Care Enablement", "Digital Care Enablement", "Digital Care Enablement"),
                   ("Departmental Administrator", "Care Operations", "Care Operations")]
        if centre in ("JCC", "TCC"):
            support += [("Analyst - Workforce Intelligence Planning", "Workforce Intelligence", "Workforce Intelligence")]
        if centre == "JCC":
            support += [("Business Manager - Digital Care and Experience", "Digital Care Enablement", "Digital Care Enablement")]
        for role, fam, core in support:
            g = R.choice("FM")
            ul = unit_lead(fam, centre)
            area = "Leadership" if role.startswith("Business Manager") else "Support & Enablement"
            staff.append(make(person_name(g), g, role, centre, fam, area, core, ul[1], pip="No", unitLead=ul[1], bpLead=ul[5]))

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
                   R.choice(SEGMENT_INFO[seg][0]), t["name"], start=start, segment=seg, status="Available", pip="No",
                   unitLead=t["opsManager"], bpLead=unit_lead(t["unit"], t["station"])[5])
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


# ------------------------------------------------------------------ bulk registration (template + sample upload)
BULK_COLS = ["Full Name", "Staff Number", "Email", "Gender", "PLWD", "RSO/CCD", "Region", "Town", "Location", "Role",
             "Call Centre", "Team Leader", "Device", "Band", "Contract", "Work Mode", "Join Date", "Initial Status"]


def bulk_sample(staff, tls):
    """12 new joiners for the bulk upload demo: 7 clean rows and 5 with the errors batch validation must catch."""
    rb = random.Random(77)
    by = {c: [t["name"] for t in tls if t["station"] == c] for c in CENTRES}
    taken = {s["id"] for s in staff}
    names = [("Brian Kiplagat Too", "M"), ("Faith Nduta Mwangi", "F"), ("Hassan Abdi Noor", "M"), ("Irene Atieno Ouma", "F"),
             ("Moses Kibet Chirchir", "M"), ("Sharon Chepkoech Bett", "F"), ("Allan Mutua Kioko", "M"), ("Diana Moraa Onsongo", "F"),
             ("Tom Odhiambo Otieno", "M"), ("Ruth Nekesa Wekesa", "F"), ("Felix Kamau Ndungu", "M"), ("Cynthia Awuor Okoth", "F")]
    places = {"JCC": ("Nairobi", "Nairobi", "Kasarani"), "TCC": ("Central", "Ruiru", "Kahawa"), "ECC": ("Rift Valley", "Eldoret", "Kapseret"),
              "SCC": ("Nyanza", "Kisumu", "Milimani")}
    rows, n = [], 15420
    for i, (name, g) in enumerate(names):
        c = CENTRES[i % 4]
        n += rb.randint(3, 40)
        rso = "Yes" if i % 3 == 0 else "No"
        reg, town, loc = places[c] if rso == "Yes" else ("", "", "")
        first, last = name.split()[0].lower(), name.split()[-1].lower()
        rows.append([name, f"EK{n}", f"{first}.{last}@safaricom.co.ke", "Male" if g == "M" else "Female", "No", rso, reg, town, loc,
                     "Customer Experience Executive", c, rb.choice(by[c]), "Laptop" if i % 2 else "VDI", "G", "FTC" if i % 3 else "FTE",
                     "WFO" if i % 4 else "WFH", "2026-12-08", "Available"])
    rows[2][1] = rows[1][1]                                  # duplicate staff number inside the file
    rows[5][1] = sorted(taken)[40]                           # staff number already in the portal
    rows[7][2] = ""                                          # missing email
    rows[9][3] = "F"                                         # not a dropdown value
    rows[11][11] = by["JCC"][0]                              # team leader from another call centre (row is SCC)
    rows[11][10] = "SCC"
    return {"cols": BULK_COLS, "rows": rows}


def main():
    staff, tls, movements = build()
    for s in staff:
        assert s["tl"] or s["name"] == HEAD, s["name"]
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
    by_name = {s["name"]: s for s in staff if not s["exit"]}
    unit_leads = []
    for unit, name, g, role, scope, bp in UNIT_LEADS:
        rec = by_name[name]
        unit_leads.append(dict(unit=unit, name=name, id=rec["id"], role=role, scope=scope, bp=bp, gender=g, centre=rec["centre"]))
    bps = [dict(name=n, role=r, gender=g, id=by_name[n]["id"]) for n, (g, r) in BP_LEAD_INFO.items()]
    data = dict(today=iso(TODAY), required=required, unitLeads=unit_leads, bpLeads=bps, units=FAMILIES, historyStart=iso(HISTORY_START), months=[iso(m) for m in MONTHS],
                centres=CENTRES, families=FAMILIES, roles=ROLES, skills=SKILLS, segments=SEGMENTS,
                connections=CONNECTIONS, devices=["Laptop", "VDI"], statuses=[s for s, _ in STATUS_WEIGHTS],
                head=HEAD, staff=staff, tls=tls, movements=movements, bulkSample=bulk_sample(staff, tls))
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
