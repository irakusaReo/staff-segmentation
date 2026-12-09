"""Sample data for the prototype. Taken from the MVP demo screenshots (10 staff,
EK10408 to EK12290) and made internally consistent: every count on every page
is derived from STAFF below, so the dashboard, inventory and reports agree.
Replace with the "Segmentation & Headcount DB" workbook once it is shared."""

TODAY = "30 Nov 2026"
SNAPSHOT = "Nov 2026"

# Role levels (L1 to L5) from the MVP's "Role Level Hierarchy" panel
LEVELS = ["L1 · CEE / Agent", "L2 · Analyst", "L3 · Team Leader", "L4 · Unit Lead", "L5 · BP Lead"]

# status keys follow the draft's Status History list
STATUSES = ["Active", "Rotation", "Maternity", "Redeployment", "Extended leave", "PIP"]

STAFF = [
    dict(id="EK10408", name="Jane Amina Mutua", gender="F", town="Nairobi", region="Nairobi",
         area="Digital Care", team="Social Media", role="Customer Experience Executive", level=0, band="G",
         contract="FTE", status="Active", centre="JCC", mode="WFH", device="Laptop", net="FTTH",
         skill="Social Media Sentiment Analysis", extra=["Customer Empathy & Escalation", "Postpay Contract Onboarding"],
         tl="Peter Ndwiga Njeru", ul="Mary Wambui Kimani", plwd=True, joined="15 Jan 2023", tenure="3 yrs 10 mos"),
    dict(id="EK11873", name="John Kiprono Koech", gender="M", town="Eldoret", region="Rift Valley",
         area="Financial Services", team="Reversal", role="Support Analyst", level=0, band="G",
         contract="FTC", status="Rotation", centre="ECC", mode="WFO", device="Laptop", net="Fixed LTE",
         skill="M-Pesa Ledger Reversals", extra=["B2B SLA Incident Management"],
         tl="George Mwangi Ndungu", ul="David Kiprop Limo", plwd=False, joined="02 May 2024", tenure="2 yrs 6 mos"),
    dict(id="EK10952", name="Fatma Omar Alwi", gender="F", town="Nairobi", region="Nairobi",
         area="Performance & Analytics COE", team="Workforce Planning", role="Workforce Planning Analyst", level=1, band="H",
         contract="FTE", status="Rotation", centre="Support", mode="WFH", device="Laptop", net="MiFi",
         skill="Erlang Workforce Forecasting", extra=["Coaching & Performance Evaluation"],
         tl="Mary Wambui Kimani", ul="Mary Wambui Kimani", plwd=False, joined="11 Sep 2021", tenure="5 yrs 2 mos"),
    dict(id="EK10217", name="Peter Ndwiga Njeru", gender="M", town="Nairobi", region="Nairobi",
         area="Digital Care", team="Social Media", role="Team Leader", level=2, band="H",
         contract="FTE", status="Active", centre="JCC", mode="WFO", device="Laptop", net="FTTH",
         skill="Coaching & Performance Evaluation", extra=["Social Media Sentiment Analysis"],
         tl="Mary Wambui Kimani", ul="Mary Wambui Kimani", plwd=False, joined="20 Feb 2019", tenure="7 yrs 9 mos"),
    dict(id="EK10066", name="Mary Wambui Kimani", gender="F", town="Nairobi", region="Nairobi",
         area="Digital Care", team="2nd Line Support", role="Unit Lead", level=3, band="I",
         contract="FTE", status="Active", centre="Support", mode="WFO", device="Laptop", net="FTTH",
         skill="Coaching & Performance Evaluation", extra=["2nd Line Router Troubleshooting"],
         tl="Hellen Omwamba", ul="Hellen Omwamba", plwd=False, joined="06 Jun 2016", tenure="10 yrs 5 mos"),
    dict(id="EK10031", name="David Kiprop Limo", gender="M", town="Nairobi", region="Nairobi",
         area="Financial Services", team="Mpesa Business", role="BP Lead", level=4, band="I",
         contract="FTE", status="Active", centre="Support", mode="WFO", device="Laptop", net="FTTH",
         skill="Coaching & Performance Evaluation", extra=[],
         tl="Hellen Omwamba", ul="Hellen Omwamba", plwd=False, joined="14 Mar 2015", tenure="11 yrs 8 mos"),
    dict(id="EK12644", name="Mercy Chepngetich Rono", gender="F", town="Eldoret", region="Rift Valley",
         area="CBU", team="Prepay", role="Customer Experience Executive", level=0, band="G",
         contract="FTC", status="Extended leave", centre="ECC", mode="WFO", device="Laptop", net="Tethering",
         skill="Customer Empathy & Escalation", extra=[],
         tl="George Mwangi Ndungu", ul="Rose Kipruto", plwd=False, joined="09 Aug 2024", tenure="2 yrs 3 mos"),
    dict(id="EK10388", name="George Mwangi Ndungu", gender="M", town="Eldoret", region="Rift Valley",
         area="Financial Services", team="Mpesa Business", role="Team Leader", level=2, band="H",
         contract="FTE", status="Active", centre="ECC", mode="WFO", device="VDI", net="Fixed LTE",
         skill="Coaching & Performance Evaluation", extra=["M-Pesa Ledger Reversals"],
         tl="David Kiprop Limo", ul="David Kiprop Limo", plwd=False, joined="30 Oct 2018", tenure="8 yrs 1 mo"),
    dict(id="EK13102", name="Vivian Nafula Simiyu", gender="F", town="Nairobi", region="Nairobi",
         area="Trade and Partners", team="Dealer Support", role="Dealer Team Analyst", level=0, band="H",
         contract="FTC", status="Active", centre="SCC", mode="WFO", device="Laptop", net="4G Router",
         skill="Dealer & Retail Channel Support", extra=[],
         tl="Peter Ndwiga Njeru", ul="Joseph Kimani", plwd=False, joined="17 Jan 2025", tenure="1 yr 10 mos"),
    dict(id="EK12290", name="Arthur Pendragon", gender="M", town="Nairobi", region="Nairobi",
         area="CBU", team="Postpay", role="Customer Experience Executive", level=0, band="G",
         contract="FTE", status="Active", centre="SCC", mode="WFO", device="Laptop", net="FTTH",
         skill="Postpay Contract Onboarding", extra=["Customer Empathy & Escalation"],
         tl="Peter Ndwiga Njeru", ul="Rose Kipruto", plwd=True, joined="03 Apr 2023", tenure="3 yrs 7 mos"),
]

def initials(name):
    p = name.split()
    return (p[0][0] + p[-1][0]).upper()

def email(name):
    p = name.lower().split()
    return f"{p[0][0]}{p[-1]}@safaricom.co.ke"

for s in STAFF:
    s["initials"] = initials(s["name"])
    s["email"] = email(s["name"])

BY_ID = {s["id"]: s for s in STAFF}

AREAS = ["Digital Care", "Financial Services", "CBU", "Trade and Partners", "Performance & Analytics COE", "EBU"]
CENTRES = ["ECC", "JCC", "SCC", "TCC", "Support"]
CONNECTIVITY = ["FTTH", "Fixed LTE", "MiFi", "4G Router", "Tethering"]


def count(key, value=None, rows=None):
    rows = STAFF if rows is None else rows
    if value is None:
        out = {}
        for s in rows:
            out[s[key]] = out.get(s[key], 0) + 1
        return out
    return sum(1 for s in rows if s[key] == value)


# Skills gap matrix (MVP "Skill Gap Analysis Matrix"): required vs certified headcount
SKILLS = [
    ("Customer Empathy & Escalation", "Customer Service", 8, 5),
    ("Erlang Workforce Forecasting", "Analytics", 4, 1),
    ("M-Pesa Ledger Reversals", "Technical", 6, 3),
    ("Social Media Sentiment Analysis", "Analytics", 5, 1),
    ("B2B SLA Incident Management", "Technical", 4, 0),
    ("Coaching & Performance Evaluation", "Leadership", 6, 3),
    ("Dealer & Retail Channel Support", "Customer Service", 4, 1),
    ("2nd Line Router Troubleshooting", "Technical", 3, 1),
    ("Postpay Contract Onboarding", "Process", 5, 3),
]

# Movements (MVP "Internal Talent Rotation & Mobility Pipeline"), newest first
MOVEMENTS = [
    dict(ref="MV-0412", who="EK11873", type="Rotation", frm="Mpesa Business", to="Reversal", date="01 Nov 2026",
         end="31 Jan 2027", reason="Reversal queue backlog support", status="Approved", by="Hellen Omwamba"),
    dict(ref="MV-0409", who="EK10952", type="Rotation", frm="Experience Analytics", to="Workforce Planning", date="01 Oct 2026",
         end="31 Dec 2026", reason="Q4 forecasting project", status="Approved", by="Hellen Omwamba"),
    dict(ref="MV-0398", who="EK12644", type="Extended leave", frm="Prepay", to="Prepay", date="15 Sep 2026",
         end="15 Dec 2026", reason="Medical leave", status="Approved", by="Rose Kipruto"),
    dict(ref="MV-0371", who="EK10408", type="Team leader change", frm="Grace Wanjiku", to="Peter Ndwiga Njeru", date="01 Jul 2025",
         end="", reason="Business restructure and SLA realignment", status="Approved", by="Mary Wambui Kimani"),
    dict(ref="MV-0344", who="EK10408", type="Cross-skilling", frm="SMS", to="Social Media", date="01 Mar 2024",
         end="", reason="Cross-skilling programme for surge periods", status="Approved", by="Mary Wambui Kimani"),
    dict(ref="MV-0301", who="EK10408", type="Initial assignment", frm="Onboarding", to="SMS", date="15 Jan 2023",
         end="", reason="Completed Customer Care Foundation Academy", status="Approved", by="Mary Wambui Kimani"),
]

# Change requests (governance: Stage 9 / Journey 9). Analyst submits, Admin approves.
REQUESTS = [
    dict(ref="CR-1186", kind="Rotation", who="EK13102", summary="Rotate to Prepay for 3 months",
         field="Team", before="Dealer Support", after="Prepay", effective="01 Dec 2026",
         by="Fatma Omar Alwi", submitted="Today, 10:42", status="Pending"),
    dict(ref="CR-1185", kind="Reporting line", who="EK12290", summary="Move to George Mwangi Ndungu",
         field="Team Leader", before="Peter Ndwiga Njeru", after="George Mwangi Ndungu", effective="01 Dec 2026",
         by="Fatma Omar Alwi", submitted="Today, 09:15", status="Pending"),
    dict(ref="CR-1184", kind="Skill", who="EK10408", summary="Certify in Customer Empathy & Escalation",
         field="Additional skill", before="Advanced", after="Expert · Certified", effective="28 Nov 2026",
         by="Fatma Omar Alwi", submitted="Yesterday, 16:30", status="Pending"),
    dict(ref="CR-1179", kind="Status", who="EK12644", summary="Extended leave until 15 Dec",
         field="Status", before="Active", after="Extended leave", effective="15 Sep 2026",
         by="Fatma Omar Alwi", submitted="14 Sep 2026", status="Approved"),
    dict(ref="CR-1172", kind="Work mode", who="EK11873", summary="Switch to WFH",
         field="Work mode", before="WFO", after="WFH", effective="01 Sep 2026",
         by="Fatma Omar Alwi", submitted="28 Aug 2026", status="Rejected", note="ECC seat plan needs WFO for reversals until Q1."),
]

# Audit log (Admin)
AUDIT = [
    ("Today, 10:42", "Fatma Omar Alwi", "WFM Analyst", "Submitted CR-1186", "EK13102 · Team: Dealer Support → Prepay"),
    ("Today, 09:15", "Fatma Omar Alwi", "WFM Analyst", "Submitted CR-1185", "EK12290 · Team Leader: Peter Ndwiga Njeru → George Mwangi Ndungu"),
    ("Today, 08:02", "Kevin Mutai", "Admin", "Changed access", "Joseph Kimani · Unit Lead scope: + Dealer Support"),
    ("Yesterday, 16:30", "Fatma Omar Alwi", "WFM Analyst", "Submitted CR-1184", "EK10408 · Skill certification"),
    ("Yesterday, 11:20", "Kevin Mutai", "Admin", "Registered staff", "EK12290 · Arthur Pendragon"),
    ("27 Nov 2026, 14:05", "Fatma Omar Alwi", "WFM Analyst", "Exported report", "Headcount by team · CSV"),
    ("14 Sep 2026, 12:11", "Kevin Mutai", "Admin", "Approved CR-1179", "EK12644 · Status: Active → Extended leave"),
    ("28 Aug 2026, 17:40", "Kevin Mutai", "Admin", "Rejected CR-1172", "EK11873 · Work mode: WFO → WFH"),
]

# Portal users and roles (RBAC).
ROLES = [
    ("Admin", "WFM Admin: users, access, reference data, approvals, audit", "All staff", True),
    ("WFM Analyst", "Full workforce management; changes go to approval", "All staff", True),
    ("HRBP", "People data, history and reports; proposes contract, band, reporting and status changes", "Customer Operations", True),
    ("Tribe Lead", "Their tribe's chapters and teams; proposes updates", "Own tribe", True),
    ("Chapter Lead", "Their chapter's teams; proposes updates", "Own chapter", True),
    ("Team Lead", "Their team; proposes skill, queue, work mode and team corrections", "Own team", True),
]

USERS = [
    ("Kevin Mutai", "kmutai@safaricom.co.ke", "Admin", "All staff", "Active", "Today, 08:02"),
    ("Fatma Omar Alwi", "falwi@safaricom.co.ke", "WFM Analyst", "All staff", "Active", "Today, 10:42"),
    ("Brian Otieno", "botieno@safaricom.co.ke", "WFM Analyst", "All staff", "Active", "Yesterday"),
    ("Imani Chepkoech Baraka", "ibaraka@safaricom.co.ke", "HRBP", "Customer Operations", "Active", "Today, 09:20"),
    ("Patrick Mwenda Muriithi", "pmuriithi@safaricom.co.ke", "Tribe Lead", "Digital Touchpoints", "Active", "Yesterday"),
    ("Mary Wambui Kimani", "mkimani@safaricom.co.ke", "Chapter Lead", "Social Media Care", "Active", "Today, 07:55"),
    ("Peter Ndwiga Njeru", "pnjeru@safaricom.co.ke", "Team Lead", "Own team (18)", "Active", "Today, 08:10"),
]

# Permission matrix: (capability, Admin, WFM Analyst, HRBP, Tribe Lead, Chapter Lead, Team Lead)
# values: "full", "approve", "submit", "propose", "read", "scoped", ""
PERMISSIONS = [
    ("View dashboard", "full", "full", "read", "scoped", "scoped", "scoped"),
    ("Search workforce inventory", "full", "full", "read", "scoped", "scoped", "scoped"),
    ("View profile", "full", "full", "read", "scoped", "scoped", "scoped"),
    ("View history and movements", "full", "full", "read", "", "", ""),
    ("Register staff", "full", "submit", "", "", "", ""),
    ("Edit skills, queue and work mode", "full", "submit", "", "propose", "propose", "propose"),
    ("Edit team leader and reporting line", "full", "submit", "propose", "propose", "propose", "propose"),
    ("Edit contract, band and status", "full", "submit", "propose", "", "", ""),
    ("Bulk updates and reshuffles", "full", "submit", "", "", "", ""),
    ("Approve changes", "approve", "", "", "", "", ""),
    ("Export reports", "full", "full", "full", "", "", ""),
    ("Manage users and access", "full", "", "", "", "", ""),
    ("Manage reference data", "full", "", "", "", "", ""),
    ("View audit log", "full", "read", "", "", "", ""),
]

# Monthly snapshots for Jane's history (Draft: Journey 6, "Susan Kabura" requirement)
HISTORY = [
    dict(month="Jan 2023", kind="Initial assignment", role="Customer Experience Executive", team="SMS", tl="Grace Wanjiku",
         skill="SMS Support", status="Active", area="Digital Care", reason="Completed Customer Care Foundation Academy",
         by="Mary Wambui Kimani (Unit Lead)", req="Workforce Recruitment", changes=[]),
    dict(month="Mar 2024", kind="Cross-skilling", role="Customer Experience Executive", team="Social Media", tl="Grace Wanjiku",
         skill="Social Media Sentiment Analysis", status="Active", area="Digital Care",
         reason="Upskilled to handle Social Media queues during surge periods",
         by="Mary Wambui Kimani (Unit Lead)", req="Grace Wanjiku", changes=["Team", "Core skill"]),
    dict(month="Jun 2024", kind="Rotation", role="Customer Experience Executive", team="Social Media", tl="Grace Wanjiku",
         skill="Social Media Sentiment Analysis", status="Rotation", area="Digital Care", reason="Email channel launch support, 3 months",
         by="Mary Wambui Kimani (Unit Lead)", req="Fatma Omar Alwi", changes=["Status"]),
    dict(month="Sep 2024", kind="Return from rotation", role="Customer Experience Executive", team="Social Media", tl="Grace Wanjiku",
         skill="Social Media Sentiment Analysis", status="Active", area="Digital Care", reason="Rotation ended",
         by="System", req="System", changes=["Status"]),
    dict(month="Jul 2025", kind="Business restructure", role="Customer Experience Executive", team="Social Media", tl="Peter Ndwiga Njeru",
         skill="Social Media Sentiment Analysis", status="Active", area="Digital Care", reason="Business restructure and SLA realignment",
         by="Mary Wambui Kimani (Unit Lead)", req="Fatma Omar Alwi", changes=["Team Leader"]),
]
