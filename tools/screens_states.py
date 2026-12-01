"""Error, empty, validation and access states for the WFM Analyst and Admin screens.

Most states are built from the default page that the other screen modules have
just written: the page keeps its header and navigation, and only the part that
failed changes. Form errors reuse the same field helpers, so the error version
of a field sits exactly where the valid one was."""
import os
from icons import icon
from ui import PAGES, write, field, select, text_input, datefield, alert, toast, empty_state, error_state
from shell import app_page

MARK = "<!--/page-header-->"
END_MAIN = "\n</main>\n</div>\n"


def read(fname):
    with open(os.path.join(PAGES, fname)) as f:
        return f.read()


def sub(html, old, new):
    assert old in html, f"not found: {old[:90]}"
    return html.replace(old, new, 1)


def after_header(html, new):
    """Keep the page header, replace everything after it in <main>."""
    a = html.index(MARK) + len(MARK)
    b = html.index(END_MAIN)
    return html[:a] + new + html[b:]


def replace_table(html, new):
    """Replace the first table container inside a card (toolbar and tabs stay)."""
    a = html.index('<div class="card--table')
    b = html.index("</section>", a)
    return html[:a] + new + html[b:]


def add_overlay(html, overlay):
    return sub(html, END_MAIN, END_MAIN + overlay)


def err_card(what):
    return f'<section class="card">{error_state(what)}</section>'


def bad(inner):
    """Mark the first .input in a field's control as invalid."""
    return inner.replace('class="input', 'class="input input--error', 1)


def bad_field(label, inner, msg, req=True):
    return field(label, bad(inner), req=req, hint=f'{icon("alert-circle", "icon icon--xs")}{msg}', hint_error=True)


def form_alert(n):
    return alert("error", "alert-circle", f"Fix {n} {'field' if n == 1 else 'fields'} to continue", "Nothing has been saved yet.")


def in_body(html, cls, extra):
    """Put extra content at the top of a drawer or modal body."""
    tag = f'<div class="{cls}">'
    return sub(html, tag, tag + extra)


# ---------------------------------------------------------------- shared (both roles)
LOAD_ERRORS = [
    ("dashboard", "Dashboard · Couldn't load", "the dashboard"),
    ("inventory", "Inventory · Couldn't load", "staff records"),
    ("movements", "Movements · Couldn't load", "movements"),
    ("reshuffle", "Reshuffle planner · Couldn't load", "team leader suggestions"),
    ("reports", "Reports · Couldn't load", "reports"),
]


def shared(role, group):
    for key, label, what in LOAD_ERRORS:
        write(group, f"{role}/{key}--error.html", label, "Error state", after_header(read(f"{role}/{key}.html"), err_card(what)))

    # profile could not load / staff number not found
    crumb = (f'<nav class="breadcrumb" aria-label="Breadcrumb"><a href="inventory.html">Workforce inventory</a>{icon("chevron-right")}'
             f'<span aria-current="page">{{}}</span></nav>')
    write(group, f"{role}/profile--error.html", "Profile · Couldn't load", "Error state",
          app_page(role, "Staff profile", "inventory", crumb.format("Jane Amina Mutua") + err_card("Jane's profile")))
    nf = empty_state("search", "We can't find staff number ST-2099",
                     "The record may have been removed or the link is wrong. Search the inventory by name or staff number.",
                     '<a class="btn btn--primary" href="inventory.html">Go to workforce inventory</a>', pad="96px 24px")
    write(group, f"{role}/profile--not-found.html", "Profile · Not found", "Staff number doesn't exist",
          app_page(role, "Staff not found", "inventory", crumb.format("ST-2099") + f'<section class="card">{nf}</section>'))

    # profile edit: validation errors, then a failed submit
    edit = read(f"{role}/profile--edit.html")
    h = sub(edit, field("New team leader", select("George Mwangi Ndungu"), req=True,
                        hint="Recommended: has capacity (2 of 12) and has not led Jane before."),
            bad_field("New team leader", select("Select team leader", placeholder=True), "Choose who Jane will report to."))
    h = sub(h, field("Effective date", datefield("01 Dec 2026"), req=True),
            bad_field("Effective date", datefield("15 Nov 2026"), "Use today or a later date. Backdated changes need an Admin."))
    h = sub(h, field("Reason", select("Team balancing"), req=True),
            bad_field("Reason", select("Select reason", placeholder=True), "Choose a reason."))
    write(group, f"{role}/profile--edit-invalid.html", "Profile · Edit · Fix errors", "Required fields and a backdated date",
          in_body(h, "drawer__body", form_alert(3)))
    fail = alert("error", "alert-circle", "We couldn't send the change",
                 "Your edits are kept. Try again, or contact the Help Desk if it keeps failing.")
    write(group, f"{role}/profile--submit-failed.html", "Profile · Edit · Save failed", "Server error, edits kept",
          in_body(edit, "drawer__body", fail))

    # register staff: duplicate staff number, non-Safaricom email, missing gender
    reg = read(f"{role}/inventory--register.html")
    h = sub(reg, field("Full name", text_input("e.g. Samuel Kipchoge", True), req=True),
            field("Full name", text_input("Samuel Kipchoge"), req=True))
    h = sub(h, field("Staff number", text_input("e.g. ST-2011", True), req=True),
            bad_field("Staff number", text_input("ST-2001"), "ST-2001 already belongs to Jane Amina Mutua."))
    h = sub(h, field("Email", text_input("name@safaricom.co.ke", True), req=True),
            bad_field("Email", text_input("samuel.kipchoge@gmail.com"), "Use a Safaricom email address."))
    h = sub(h, field("Gender", select("Select", placeholder=True), req=True),
            bad_field("Gender", select("Select", placeholder=True), "Choose an option."))
    write(group, f"{role}/inventory--register-invalid.html", "Inventory · Register staff · Fix errors", "Duplicate staff number",
          in_body(h, "drawer__body", form_alert(3)))

    # bulk update where one person already has a change waiting
    partial = (toast("warning", "alert-triangle", "2 of 3 moves saved", "Arthur already has a change waiting (CR-1186). Decide that one first.")
               if role == "admin" else
               toast("warning", "alert-triangle", "2 of 3 changes sent for approval", "Arthur already has a change waiting (CR-1186), so he was skipped."))
    write(group, f"{role}/inventory--bulk-partial.html", "Inventory · Bulk update · Partly done", "One person skipped",
          add_overlay(read(f"{role}/inventory.html"), partial))

    # log movement: end date before start date
    log = read(f"{role}/movements--log.html")
    h = sub(log, field("Ends", datefield("28 Feb 2027"), hint="Leave empty for a permanent move."),
            bad_field("Ends", datefield("15 Nov 2026"), "The end date must be after the start date, 01 Dec 2026.", req=False))
    write(group, f"{role}/movements--log-invalid.html", "Movements · Log movement · Fix errors", "End date before start date",
          in_body(h, "modal__body", form_alert(1)))

    # movements: nothing matches the filters
    mv = sub(read(f"{role}/movements.html"), select("Last 12 months", "calendar"), select("Last 30 days", "calendar"))
    write(group, f"{role}/movements--empty.html", "Movements · No results", "Filters match nothing",
          replace_table(mv, empty_state("swap", "No movements in the last 30 days",
                                        "Nothing was logged in this period. Choose a longer date range, or log a movement.",
                                        '<a class="btn btn--secondary" href="movements.html">Last 12 months</a>'
                                        '<a class="btn btn--primary" href="movements--log.html">Log movement</a>', pad="64px 24px")))

    # reshuffle: no team leader has room
    nocap = (f'<section class="card">' + empty_state(
        "users", "No team leader has room for Arthur",
        "Every Prepay team leader is at 12 of 12. Choose another team, or ask an Admin to raise the team size limit in Reference data.",
        '<a class="btn btn--secondary" href="reshuffle.html">Choose another team</a>'
        '<a class="btn btn--primary" href="inventory--selected.html">Change selection</a>', pad="96px 24px") + '</section>')
    write(group, f"{role}/reshuffle--no-capacity.html", "Reshuffle planner · No capacity", "Every team leader is full",
          after_header(read(f"{role}/reshuffle.html"), nocap))

    # reports: export failed
    write(group, f"{role}/reports--export-failed.html", "Reports · Export failed", "Toast",
          add_overlay(read(f"{role}/reports.html"),
                      toast("error", "alert-circle", "Export failed", "The file wasn't created. Try again; your filters are kept.")))


# ---------------------------------------------------------------- WFM Analyst only
def wfm(group):
    write(group, "wfm/requests--error.html", "My change requests · Couldn't load", "Error state",
          after_header(read("wfm/requests.html"), err_card("your change requests")))
    write(group, "wfm/requests--empty.html", "My change requests · Empty", "Nothing waiting",
          replace_table(read("wfm/requests.html"), empty_state(
              "inbox", "You have no changes waiting",
              "Changes you submit appear here until an Admin approves or returns them.",
              '<a class="btn btn--primary" href="inventory.html">Go to workforce inventory</a>', pad="64px 24px")))
    denied = empty_state("lock", "You don't have access to Approvals",
                         "Only Admins approve workforce changes. You can follow the changes you submitted in My change requests.",
                         '<a class="btn btn--secondary" href="dashboard.html">Go to dashboard</a>'
                         '<a class="btn btn--primary" href="requests.html">My change requests</a>', pad="120px 24px")
    write(group, "wfm/access-denied.html", "Access denied", "Opened an Admin-only page",
          app_page("wfm", "Access denied", "", f'<section class="card">{denied}</section>'))


# ---------------------------------------------------------------- Admin only
def admin(group):
    for key, label, what in [("approvals", "Approvals · Couldn't load", "the approval queue"),
                             ("access", "Users & access · Couldn't load", "users"),
                             ("reference-data", "Reference data · Couldn't load", "reference data"),
                             ("audit-log", "Audit log · Couldn't load", "the audit log")]:
        write(group, f"admin/{key}--error.html", label, "Error state", after_header(read(f"admin/{key}.html"), err_card(what)))

    ap = read("admin/approvals.html")
    ap = sub(ap, '<span class="kpi__label">Waiting</span><span class="kpi__value">3</span><span class="kpi__meta">Oldest: yesterday 16:30</span>',
             '<span class="kpi__label">Waiting</span><span class="kpi__value">0</span><span class="kpi__meta">Nothing to decide</span>')
    ap = sub(ap, 'Waiting<span class="tabs__count">3</span>', 'Waiting<span class="tabs__count">0</span>')
    ap = sub(ap, '<span class="sidenav__count" aria-label="3 pending">3</span>', '')
    write(group, "admin/approvals--empty.html", "Approvals · All caught up", "Empty queue",
          replace_table(ap, empty_state("check-circle", "You're all caught up",
                                        "No changes are waiting for approval. New requests from WFM Analysts appear here and in your notifications.",
                                        '<a class="btn btn--secondary" href="audit-log.html">View audit log</a>', pad="64px 24px")))

    rv = read("admin/approvals--review.html")
    h = sub(rv, field("Comment to the analyst", '<div class="input textarea"><span class="input__placeholder">Required if you return the request</span></div>'),
            bad_field("Comment to the analyst", '<div class="input textarea"><span class="input__placeholder">Required if you return the request</span></div>',
                      "Add a comment so Fatma knows what to change."))
    write(group, "admin/approvals--return-invalid.html", "Approvals · Return · Comment missing", "Return needs a reason",
          in_body(h, "drawer__body", form_alert(1)))

    inv = read("admin/access--invite.html")
    h = sub(inv, field("Safaricom email", text_input("name@safaricom.co.ke", True), req=True),
            bad_field("Safaricom email", text_input("botieno@safaricom.co.ke"), "Brian Otieno already has access as a WFM Analyst. Edit the existing user instead."))
    write(group, "admin/access--invite-invalid.html", "Users & access · Invite · Already a user", "Duplicate user",
          in_body(h, "drawer__body", form_alert(1)))

    au = read("admin/audit-log.html")
    au = sub(au, 'placeholder="Search by staff, user or request number">',
             'placeholder="Search by staff, user or request number" value="CR-2001">')
    write(group, "admin/audit-log--no-results.html", "Audit log · No results", "Search finds nothing",
          replace_table(au, empty_state("search", "No entries match “CR-2001”",
                                        "Check the request number, or widen the date range. The log keeps entries for 7 years.",
                                        '<a class="btn btn--secondary" href="audit-log.html">Clear search</a>', pad="64px 24px")))


def build(role, group):
    shared(role, group)
    (wfm if role == "wfm" else admin)(group)
