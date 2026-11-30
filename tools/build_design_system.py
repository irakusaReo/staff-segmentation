"""Generates /design-system.html and /assets/icons/*.svg.
Authoring aid only: the committed HTML is the deliverable and needs no build."""
import os
from icons import ICONS, icon, icon_file
import re
from shell import head, header, sidebar

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))

SWATCHES = [
    ("Primary Green (DIRA)", [("--green-25", "#F6FEF9", "25"), ("--green-50", "#EBF6EB", "50 · bg-brand-primary"), ("--green-100", "#CFEACF", "100"),
                              ("--green-200", "#A8DAAA", "200 · utility-brand-200"), ("--green-300", "#80C882", "300 · border-brand"),
                              ("--green-400", "#59B85D", "400"), ("--green-500", "#35A839", "500 Main_Green · bg-active, button-primary-bg"),
                              ("--green-600", "#2D8F30", "600 · bg-brand-solid, primary hover"), ("--green-700", "#267728", "700 · text-brand-secondary (links)"),
                              ("--green-800", "#1E6020", "800"), ("--green-900", "#184C1A", "900"), ("--green-950", "#053321", "950")]),
    ("Primary Red (DIRA)", [("--red-50", "#FFF0F3", "50"), ("--red-100", "#FFDDE3", "100"), ("--red-500", "#E4002B", "Main_Red · logo swoosh"),
                            ("--red-600", "#FC0634", "600"), ("--red-800", "#AF0525", "800")]),
    ("Gray (light mode)", [("--gray-25", "#FDFDFD", "bg-secondary_subtle"), ("--gray-50", "#FAFAFA", "bg-secondary, bg-primary_hover"),
                           ("--gray-100", "#F5F5F5", "bg-tertiary, avatar"), ("--gray-200", "#E9EAEB", "border-secondary"),
                           ("--gray-300", "#D5D7DA", "border-primary"), ("--gray-400", "#A4A7AE", "text-disabled, fg-quinary"),
                           ("--gray-500", "#717680", "text-quaternary, fg-quaternary"), ("--gray-600", "#535862", "text-tertiary"),
                           ("--gray-700", "#414651", "text-secondary"), ("--gray-900", "#181D27", "text-primary")]),
    ("Success", [("--success-50", "#ECFDF3", "utility-success-50"), ("--success-200", "#ABEFC6", "utility-success-200"),
                 ("--success-500", "#17B26A", "fg-success-secondary"), ("--success-700", "#067647", "utility-success-700")]),
    ("Warning", [("--warning-50", "#FFFAEB", "utility-warning-50"), ("--warning-200", "#FEDF89", "utility-warning-200"),
                 ("--warning-500", "#F79009", "fg-warning-secondary"), ("--warning-700", "#B54708", "utility-warning-700")]),
    ("Error", [("--error-50", "#FEF3F2", "utility-error-50"), ("--error-200", "#FECDCA", "utility-error-200"), ("--error-300", "#FDA29B", "border-error"),
               ("--error-500", "#F04438", "fg-error-secondary"), ("--error-600", "#D92D20", "bg-error-solid"), ("--error-700", "#B42318", "utility-error-700")]),
]

TYPE = [
    ("Display xl · 60/72 Semibold, −2% (landing)", "font-size:60px;line-height:72px;font-weight:600;letter-spacing:-1.2px;color:var(--text-primary)", "Staff Segmentation"),
    ("Display sm · 30/38 Semibold (metric values)", "font-size:30px;line-height:38px;font-weight:600;color:var(--text-primary)", "10"),
    ("Display xs · 24/32 Semibold (page title)", "font-size:24px;line-height:32px;font-weight:600;color:var(--text-primary)", "Workforce inventory"),
    ("Text xl · 20/30 Semibold", "font-size:20px;line-height:30px;font-weight:600;color:var(--text-primary)", "Jane Amina Mutua"),
    ("Text lg · 18/28 Semibold (card, modal title)", "font-size:18px;line-height:28px;font-weight:600;color:var(--text-primary)", "Skill gaps"),
    ("Text md · 16/24 Semibold (nav)", "font-size:16px;line-height:24px;font-weight:600;color:var(--text-secondary)", "Reshuffle planner"),
    ("Text md · 16/24 Regular (body, subtitle)", "font-size:16px;line-height:24px;font-weight:400;color:var(--text-tertiary)", "Required headcount against certified staff."),
    ("Text sm · 14/20 Semibold (buttons, labels)", "font-size:14px;line-height:20px;font-weight:600;color:var(--text-secondary)", "Functional area"),
    ("Text sm · 14/20 Regular (table cells, hints)", "font-size:14px;line-height:20px;font-weight:400;color:var(--text-tertiary)", "ST-2001 · Social Media · JCC"),
    ("Text xs · 12/18 Medium=600 (badges, table headers)", "font-size:12px;line-height:18px;font-weight:600;color:var(--text-tertiary)", "Rotation"),
]


def section(title, body, desc=""):
    d = f'<p class="ds__desc">{desc}</p>' if desc else ""
    return f'<section class="ds__section"><div class="ds__section-head"><h2 class="ds__h2">{title}</h2>{d}</div>{body}</section>\n'


def badge(kind, label, ico):
    i = icon(ico, "icon icon--xs") if ico else ""
    extra = "" if ico else " badge--no-icon"
    return f'<span class="badge badge--{kind}{extra}">{i}{label}</span>'


def fix_links(html):
    """Samples reuse the screen helpers, whose links are relative to pages/<role>/."""
    return re.sub(r'href="([a-z][a-z0-9-]*\.html)"', r'href="pages/admin/\1"', html)


def build():
    os.makedirs(os.path.join(ROOT, "assets", "icons"), exist_ok=True)
    for n in ICONS:
        with open(os.path.join(ROOT, "assets", "icons", f"{n}.svg"), "w") as f:
            f.write(icon_file(n))

    out = []
    # ---- Colours
    groups = ""
    for gname, sw in SWATCHES:
        cells = "".join(
            f'<div class="ds-swatch"><div class="ds-swatch__chip" style="background:{hexv}"></div>'
            f'<div class="ds-swatch__meta"><span class="ds-swatch__hex">{hexv}</span>'
            f'<code class="ds-swatch__token">{tok}</code><span class="ds-swatch__use">{use}</span></div></div>'
            for tok, hexv, use in sw)
        groups += f'<div class="stack stack--3"><h3 class="ds__h3">{gname}</h3><div class="ds-swatch-grid">{cells}</div></div>'
    out.append(section("Colour", f'<div class="stack stack--6">{groups}</div>',
                       "DIRA PRO primitives with their semantic roles (text-*, fg-*, bg-*, border-*, utility-*). Values come straight from the DIRA PRO Figma variables."))

    # ---- Type
    rows = "".join(f'<div class="ds-type-row"><span class="ds-type-row__meta">{m}</span><span style="{s}">{t}</span></div>' for m, s, t in TYPE)
    out.append(section("Typography", f'<div class="card"><div class="ds-type">{rows}</div></div>',
                       "DIRA PRO type scale: Proxima Nova for body and display. DIRA's 'Medium' styles use weight 600. Falls back to Inter until the licensed font files are added."))

    # ---- Spacing / radii / shadow
    spaces = "".join(f'<div class="ds-space"><div class="ds-space__bar" style="width:{v}px"></div><span>{v}px</span></div>' for v in [2, 4, 6, 8, 10, 12, 16, 20, 24, 32, 40, 48, 64])
    radii = "".join(f'<div class="ds-radius"><div class="ds-radius__box" style="border-radius:{v}"></div><span>{lbl}</span></div>'
                    for v, lbl in [("4px", "xs 4"), ("6px", "sm 6 · nav"), ("8px", "md 8 · inputs, buttons, cards"), ("12px", "lg 12 · modals"), ("9999px", "full · badges")])
    shadows = "".join(f'<div class="ds-radius"><div class="ds-radius__box ds-radius__box--white" style="box-shadow:var({v})"></div><span>{v}</span></div>'
                      for v in ["--shadow-xs", "--shadow-xs-skeuomorphic", "--shadow-lg", "--shadow-xl"])
    out.append(section("Spacing, radius & elevation",
                       f'<div class="grid-3"><div class="card ds-pad stack stack--3"><h3 class="ds__h3">Spacing (4px base)</h3>{spaces}</div>'
                       f'<div class="card ds-pad stack stack--4"><h3 class="ds__h3">Radius</h3><div class="row row--4 row--wrap">{radii}</div></div>'
                       f'<div class="card ds-pad stack stack--4"><h3 class="ds__h3">Shadow</h3><div class="row row--4 row--wrap">{shadows}</div></div></div>'))

    # ---- Icons
    ic = "".join(f'<div class="ds-icon">{icon(n, "icon icon--lg")}<span>{n}</span></div>' for n in ICONS)
    out.append(section("Icons", f'<div class="card ds-pad"><div class="ds-icon-grid">{ic}</div></div>',
                       "Outline, 24px grid, 1.5px stroke, currentColor. Inlined as SVG in every page; files in /assets/icons/."))

    # ---- App shell
    out.append(section("App shell: header + role-based sidebar",
                       f'<div class="stack stack--6"><div class="ds-shell">{header("wfm", ".")}<div class="ds-shell__body">{sidebar("wfm", "dashboard", ".")}'
                       f'<div class="ds-shell__content"><div class="page-header__titles"><h1 class="page-title">WFM Analyst</h1>'
                       f'<p class="page-subtitle">Changes go to approval</p></div></div></div></div>'
                       f'<div class="ds-shell">{header("admin", ".")}<div class="ds-shell__body">{sidebar("admin", "approvals", ".")}'
                       f'<div class="ds-shell__content"><div class="page-header__titles"><h1 class="page-title">Admin</h1>'
                       f'<p class="page-subtitle">Adds Approvals and Administration</p></div></div></div></div></div>',
                       "DIRA Header navigation: 72px white bar with the colour logo, the Staff Segmentation module name, staff search, the requests or approvals bell and the account. Navigation comes from ROLE_NAV in tools/shell.py, so HR, BP, Unit and Team Leads get their own list later. Sidebar 296px with a border; nav items are 40px with a 6px radius; the current item is bg-active (#35A839) with white text and icon, and hover is bg-primary_hover."))

    # ---- Buttons
    def btnrow(size_cls, size_lbl):
        s = f" {size_cls}" if size_cls else ""
        return (f'<div class="ds-row"><span class="ds-row__label">{size_lbl}</span>'
                f'<button class="btn btn--primary{s}">{icon("users-plus")}Register staff</button>'
                f'<button class="btn btn--primary{s}">Submit for approval</button>'
                f'<button class="btn btn--secondary{s}">Cancel</button>'
                f'<button class="btn btn--secondary{s}">{icon("filter-lines")}Filters</button>'
                f'<button class="btn btn--destructive{s}">Remove staff</button>'
                f'<button class="btn btn--destructive-outline{s}">{icon("trash")}Remove</button>'
                f'<button class="btn btn--ghost{s}">Clear all</button>'
                f'<button class="btn btn--primary{s}" disabled>Approve</button></div>')
    out.append(section("Buttons",
                       '<div class="card ds-pad stack stack--4">' + btnrow("btn--sm", "SM 36") + btnrow("", "MD 44") + btnrow("btn--lg", "LG 48") +
                       f'<div class="ds-row"><span class="ds-row__label">Link / icon</span><a class="btn btn--link btn--lg" href="#">View all movements</a>'
                       f'<a class="btn btn--link" href="#">Manage</a><button class="btn btn--secondary btn--icon-only" aria-label="Download">{icon("download")}</button>'
                       f'<button class="btn btn--ghost btn--icon-only" aria-label="More">{icon("dots")}</button>'
                       f'<button class="btn btn--ghost btn--icon-only" aria-label="Delete" style="color:var(--color-error-brand)">{icon("trash")}</button></div></div>',
                       "DIRA button hierarchy: Primary (button-primary-bg #35A839, hover #2D8F30), Secondary (white with a #D5D7DA border), Tertiary, Link (text-brand-secondary #267728) and Destructive. Sizes: sm 36, md 40 (default), lg 44, xl 48. Radius 8px, skeuomorphic xs shadow."))

    # ---- Inputs
    def fld(label, inner, hint="", req=True, err=False):
        r = '<span class="field__required">*</span>' if req else ""
        h = f'<span class="field__hint{" field__hint--error" if err else ""}">{hint}</span>' if hint else ""
        return f'<div class="field"><label class="field__label">{label}{r}</label>{inner}{h}</div>'
    inputs = (
        fld("Staff number", '<div class="input"><span class="input__placeholder">e.g. ST-2011</span></div>', "Placeholder", False) +
        fld("Full name", '<div class="input input--focus"><span class="input__value">Amina Hassan</span></div>', "Focus") +
        fld("Band", '<div class="input"><span class="input__value">Band 3</span></div>', "Filled") +
        fld("Team size", '<div class="input input--error"><span class="input__value">13</span>' + icon("alert-circle", "icon icon--sm").replace('class="icon icon--sm"', 'class="icon icon--sm" style="color:var(--color-error-icon)"') + '</div>',
            "A team leader can have up to 12 direct reports.", True, True) +
        fld("Tenure", f'<div class="input input--readonly">{icon("clock")}<span class="input__value">3 yrs 2 mos</span><span class="badge badge--neutral badge--no-icon">Auto</span></div>', "Read-only · calculated") +
        fld("Staff number", '<div class="input input--disabled"><span class="input__value" style="color:var(--color-text-disabled)">ST-2001</span></div>', "Disabled", False)
    )
    selects = (
        fld("Functional area", f'<div class="input select"><span class="input__value">Digital Care</span>{icon("chevron-down", "icon select__chevron")}</div>') +
        fld("Team leader", f'<div class="input select input--focus">{icon("users")}<span class="input__value">George Mwangi Ndungu</span>{icon("chevron-down", "icon select__chevron")}</div>', "Only team leaders with capacity are listed") +
        fld("Date", f'<div><div class="input datefield">{icon("calendar")}<span>01 Dec 2026</span></div></div>') +
        fld("Search staff", f'<div class="input search">{icon("search")}<span class="input__placeholder">Search by name or staff number</span></div>', "", False)
    )
    out.append(section("Inputs, selects, date & search",
                       f'<div class="card ds-pad stack stack--6"><div class="form-grid">{inputs}</div><div class="form-grid">{selects}</div></div>',
                       "DIRA inputs: 44px, padding 10px 14px, border-primary, radius 8px, shadow-xs. Focus: border-brand plus a 4px green-100 ring. Hints use text-tertiary; errors use border-error and text-error-primary."))

    # ---- Checks & toggles
    ck = icon("check", "icon icon--xs")
    checks = (
        f'<label class="check"><span class="check__box"></span><span class="check__text"><span class="check__label">Unchecked</span></span></label>'
        f'<label class="check"><span class="check__box check__box--checked">{ck}</span><span class="check__text"><span class="check__label">Notify the team leader</span><span class="check__desc">They get an email when the change is approved</span></span></label>'
        f'<label class="check"><span class="check__box check__box--radio"></span><span class="check__text"><span class="check__label">Radio</span></span></label>'
        f'<label class="check"><span class="check__box check__box--radio check__box--checked"><span class="check__dot"></span></span><span class="check__text"><span class="check__label">Radio selected</span></span></label>'
        f'<span class="toggle"><span class="toggle__track"><span class="toggle__thumb"></span></span><span class="check__text"><span class="check__label">Works from home</span><span class="check__desc">Off</span></span></span>'
        f'<span class="toggle toggle--on"><span class="toggle__track"><span class="toggle__thumb"></span></span><span class="check__text"><span class="check__label">PLWD</span><span class="check__desc">On</span></span></span>'
    )
    out.append(section("Checkbox, radio & toggle", f'<div class="card ds-pad"><div class="row row--8 row--wrap" style="gap:32px">{checks}</div></div>'))

    # ---- Badges & pills
    from ui import STATUS_BADGE, status
    badges = "".join(status(k) for k in STATUS_BADGE) + badge("brand", "Best match", "sparkle") + badge("neutral", "Draft", None)
    pills = "".join(f'<span class="pill">{s}</span>' for s in ["Social Media Sentiment Analysis", "Customer Empathy & Escalation", "Postpay Contract Onboarding"])
    out.append(section("Status badges & skill pills",
                       f'<div class="card ds-pad stack stack--4"><div class="row row--3 row--wrap">{badges}</div><div class="pill-list">{pills}</div></div>',
                       "Staff status (Active, Rotation, Maternity, Redeployment, Extended leave, PIP) and request status (Pending, Approved, Rejected, Applied, Invited). DIRA pill badges: utility colour 50 background, 200 border, 700 text, 12px text at weight 600. Brand uses utility-brand (green 50/200/700); neutral uses utility-gray."))

    # ---- KPI tiles
    import screens_dashboard as sd, screens_people as sp, screens_ops as so
    from parts import bars, stacked, cols, donut, who, who_name, diff
    from data import STAFF, BY_ID, MOVEMENTS, count
    out.append(section("KPI tiles", sd.kpis(),
                       "DIRA Metrics adapted to a 6-up row: label, display-sm value and a supporting line. Every tile links to the list behind the number."))

    # ---- Banners & alerts
    banners = (
        '<div class="banner banner--attention">3 change requests are waiting for approval. <a href="#">Review</a></div>'
        f'<div class="banner banner--info">{icon("info")}Showing the November 2026 snapshot</div>'
        f'<div class="alert alert--info">{icon("info")}<div class="alert__body"><span class="alert__title">Changes go to approval</span><span class="alert__text">As a WFM Analyst, your edits are sent to Admin. Nothing changes until they are approved.</span></div></div>'
        f'<div class="alert alert--success">{icon("check-circle")}<div class="alert__body"><span class="alert__title">Change approved</span><span class="alert__text">Jane Amina Mutua\'s record was updated from 1 Dec 2026.</span></div></div>'
        f'<div class="alert alert--warning">{icon("alert-triangle")}<div class="alert__body"><span class="alert__title">George is close to capacity</span><span class="alert__text">This move takes his team to 11 of 12 direct reports.</span></div></div>'
        f'<div class="alert alert--error">{icon("alert-circle")}<div class="alert__body"><span class="alert__title">Couldn\'t save the change</span><span class="alert__text">The team leader you chose already leads 12 people. Choose another team leader.</span></div></div>'
    )
    out.append(section("Banners & alerts", f'<div class="stack stack--4">{banners}</div>',
                       "DIRA alerts: radius 12px. Tones use the utility palettes; the info alert is white with border-primary and shadow-xs."))

    # ---- Note + tooltip
    out.append(section("Inline note & tooltip",
                       f'<div class="card ds-pad row row--8" style="gap:64px;align-items:flex-start"><span class="note">{icon("info", "icon icon--sm")}Every view of PLWD details is logged</span>'
                       f'<span class="tooltip-anchor" style="margin-top:44px"><span class="tooltip">Waiting for approval: CR-1186</span><button class="btn btn--sm btn--secondary" disabled>Edit profile</button></span></div>',
                       "Tooltips are rendered statically, already open, so html.to.design captures them."))

    # ---- Table
    out.append(section("Tables", f'<div class="stack stack--6"><section class="card">{sp.inv_toolbar()}<div class="card--table">{sp.inv_table(STAFF[:4])}</div></section>'
                       f'<section class="card card--table">{sd.movement_rows(MOVEMENTS[:3])}</section></div>',
                       "DIRA tables: 44px header row on bg-secondary, 12px semibold text-tertiary labels, 72px body rows, 14px text-tertiary cells, primary column in text-primary, border-secondary dividers."))

    # ---- Tabs
    tabs = (sd.tab_nav("overview") + '<div class="tabs"><a class="tabs__tab tabs__tab--active" href="#">Waiting<span class="tabs__count">3</span></a>'
            '<a class="tabs__tab" href="#">Approved<span class="tabs__count">1</span></a><a class="tabs__tab" href="#">Rejected<span class="tabs__count">1</span></a>'
            '<a class="tabs__tab" href="#">All<span class="tabs__count">5</span></a></div>'
            '<div class="segmented"><span class="segmented__item segmented__item--active">Monthly</span><span class="segmented__item">Quarterly</span><span class="segmented__item">Yearly</span></div>')
    out.append(section("Tabs & segmented control", f'<div class="card ds-pad stack stack--6">{tabs}</div>'))

    # ---- Modals
    m1 = (f'<div class="modal"><div class="modal__header"><span class="modal__icon modal__icon--warning">{icon("alert-triangle")}</span>'
          f'<div class="modal__titles"><h3 class="modal__title">Remove Arthur from the reshuffle?</h3><p class="modal__text">His suggestions are cleared. You can add him again from the inventory.</p></div>'
          f'<button class="btn btn--ghost btn--icon-only btn--sm modal__close" aria-label="Close">{icon("x")}</button></div>'
          f'<div class="modal__footer"><button class="btn btn--secondary">Keep</button><button class="btn btn--destructive">Remove</button></div></div>')
    m2 = (f'<div class="modal"><div class="modal__header"><span class="modal__icon modal__icon--success">{icon("check-circle")}</span>'
          f'<div class="modal__titles"><h3 class="modal__title">Sent for approval</h3><p class="modal__text">Admin will review it. You\'ll get an email when it\'s decided.</p></div></div>'
          f'<div class="modal__body"><div class="summary"><div class="summary__row"><span class="summary__key">Request</span><span class="summary__val">CR-1187 · Team leader change</span></div>'
          f'<div class="summary__row"><span class="summary__key">Staff</span><span class="summary__val">Jane Amina Mutua</span></div>'
          f'<div class="summary__row"><span class="summary__key">Effective</span><span class="summary__val">01 Dec 2026</span></div>'
          f'<div class="summary__row"><span class="summary__key">Status</span><span class="summary__val">{badge("warning", "Pending", "clock")}</span></div></div></div>'
          f'<div class="modal__footer"><button class="btn btn--secondary">View my requests</button><button class="btn btn--primary">Done</button></div></div>')
    out.append(section("Modals",
                       f'<div class="modal-overlay modal-overlay--static" style="gap:32px;align-items:flex-start">{m1}{m2}</div>',
                       "DIRA modals: 480px (640px wide), radius 16px, shadow-xl, featured icon (48px with an 8px ring) over the overlay."))

    # ---- Toasts
    t = lambda kind, ico, title, text: (f'<div class="toast toast--{kind}"><span class="toast__icon">{icon(ico)}</span><div class="toast__body">'
                                        f'<span class="toast__title">{title}</span><span class="toast__text">{text}</span></div>'
                                        f'<button class="btn btn--ghost btn--icon-only btn--sm toast__close" aria-label="Dismiss">{icon("x")}</button></div>')
    toasts = (t("success", "check-circle", "Sent for approval", "CR-1187 · Jane Amina Mutua · Team leader change.") +
              t("success", "check-circle", "3 records updated", "Applied directly by Admin and written to the audit log.") +
              t("warning", "alert-triangle", "Request returned", "CR-1172 needs a reason for the band change.") +
              t("error", "alert-circle", "Couldn't submit", "Check your connection and try again."))
    out.append(section("Toasts", f'<div class="toast-region toast-region--static row row--4 row--wrap" style="flex-direction:row">{toasts}</div>'))

    # ---- Empty / error / skeleton
    empty = (f'<div class="card"><div class="empty-state"><span class="empty-state__icon">{icon("search")}</span><div class="empty-state__text">'
             f'<span class="empty-state__title">No staff match these filters</span><span class="empty-state__desc">Try fewer filters, or search by staff number.</span></div>'
             f'<div class="empty-state__actions"><button class="btn btn--secondary">Clear filters</button><button class="btn btn--primary">Register staff</button></div></div></div>')
    error = (f'<div class="card"><div class="empty-state"><span class="empty-state__icon empty-state__icon--error">{icon("alert-circle")}</span><div class="empty-state__text">'
             f'<span class="empty-state__title">We couldn\'t load the inventory</span><span class="empty-state__desc">Something went wrong on our side. Try again, or raise a Help Desk ticket if it keeps happening.</span></div>'
             f'<div class="empty-state__actions"><button class="btn btn--primary">{icon("refresh")}Try again</button></div></div></div>')
    sk_row = ('<div class="row row--6" style="padding:24px;border-bottom:1px solid var(--color-border-subtle)"><span class="skeleton skeleton--text" style="width:140px"></span>'
              '<span class="skeleton skeleton--text" style="width:110px"></span><span class="skeleton skeleton--text" style="width:120px"></span>'
              '<span class="skeleton skeleton--pill" style="width:64px"></span><span class="grow"></span><span class="skeleton skeleton--btn" style="width:76px"></span></div>')
    skel = f'<div class="card">{sk_row * 3}</div>'
    out.append(section("Empty, error & loading", f'<div class="grid-2">{empty}{error}</div>{skel}',
                       "Skeletons are flat #F5F5F5 blocks with no animation, so the import stays clean."))

    # ---- Avatars and person cell
    avs = '<div class="row row--4"><span class="avatar avatar--sm">JM</span><span class="avatar">JM</span><span class="avatar avatar--lg">FA</span><span class="avatar avatar--xl">KM</span></div>'
    jane = BY_ID["ST-2001"]
    out.append(section("Avatar & person cell",
                       f'<div class="card ds-pad row row--8 row--wrap" style="gap:48px">{avs}{who(jane, "profile.html", "ST-2001 · Social Media")}'
                       f'{who(jane, None, None, "lg")}{who_name("George Mwangi Ndungu", "Mpesa Business · ECC")}</div>',
                       "Initials avatar plus name and a muted meta line. Used in every table and in drawers."))

    # ---- Charts
    areas = sorted(count("area").items(), key=lambda x: -x[1])
    def chart(title, body):
        return f'<section class="card span-6"><div class="card__body"><h3 class="ds__h3" style="margin-bottom:16px">{title}</h3>{body}</div></section>'
    out.append(section("Charts",
                       '<div class="grid-dash">'
                       + chart("Bars", bars(areas, total=len(STAFF)))
                       + chart("Stacked bars", stacked([("ECC", 2, 1), ("JCC", 3, 1), ("SCC", 1, 0), ("TCC", 1, 1)]))
                       + chart("Columns", cols([("Jul", 1), ("Aug", 0), ("Sep", 2), ("Oct", 1), ("Nov", 3)]))
                       + chart("Donut", donut(7, 3, "staff", "Office (WFO)", "Home (WFH)"))
                       + '</div>',
                       "One hue per chart. Single series use green-500; two series use green-600 (#2D8F30) and green-300 (#80C882). Values sit next to the marks, and each chart has a text alternative."))

    # ---- Filters
    out.append(section("Filter bar, filter panel & chips", f'<div class="stack stack--6">{sd.filter_card(open_=True)}{sd.filter_card(applied=True)}</div>',
                       "Three common filters stay visible. The rest open in a panel. Applied filters show as removable chips with Clear all."))

    # ---- Bulk bar
    bulk = (f'<div class="bulk-bar ds-static" role="region" aria-label="Bulk actions"><span class="bulk-bar__count">3 selected</span>'
            f'<a class="btn btn--ghost btn--sm" href="#">Clear</a><div class="bulk-bar__actions">'
            f'<a class="btn btn--secondary btn--sm" href="#">{icon("download", "icon icon--sm")}Export</a>'
            f'<a class="btn btn--primary btn--sm" href="#">{icon("edit", "icon icon--sm")}Move team</a></div></div>')
    out.append(section("Bulk action bar", bulk, "Shown when rows are selected. Docked to the bottom of the viewport in the app; static here."))

    # ---- Profile
    out.append(section("Profile header, facts & reporting line", f'<div class="stack stack--6">{sp.profile_head("wfm")}{sp.p_role("wfm")}</div>',
                       "The profile header carries identity, status, key facts and the two main actions. The reporting line runs from Head of Department to the person."))

    # ---- History
    out.append(section("Snapshot swimlanes & movement timeline", f'<div class="stack stack--6">{sp.p_history("wfm")}</div>',
                       "Monthly snapshots as swimlanes, with changed cells highlighted. The timeline shows each change as a before → after diff with who approved it."))

    # ---- Reshuffle
    rec = re.search(r'<div class="rec rec--best">.*?<div class="rec__reasons">.*?</div></div>', so.reshuffle_page("wfm"), re.S).group(0)
    steps = re.search(r'<ol class="steps">.*?</ol>', so.reshuffle_page("wfm"), re.S).group(0)
    out.append(section("Stepper, recommendation & capacity meter",
                       f'<div class="card ds-pad stack stack--6">{steps}<div style="max-width:720px">{rec}</div>'
                       f'<div class="row row--3"><span class="ds-row__label">Change diff</span>{diff("Peter Ndwiga Njeru", "George Mwangi Ndungu")}</div></div>',
                       "A recommendation shows the person, a capacity meter, and the reasons for and against. The planner suggests; the analyst decides."))

    # ---- Org + permission matrix
    out.append(section("Org structure", f'<div class="stack stack--6">{sd.org()}</div>',
                       "Head of Department, then functional areas with their lead and teams. Below it, headcount by location."))
    matrix = re.search(r'<section class="card">.*</section>', so.access_page("roles"), re.S).group(0)
    out.append(section("Permission matrix", matrix,
                       "Capabilities by role. Planned roles are muted and labelled Planned, so the access rules can be agreed before their screens exist."))

    # ---- Drawer
    dr = re.search(r'<aside class="drawer".*?</aside>', so.approvals_page("review"), re.S).group(0)
    out.append(section("Review drawer", f'<div class="ds-drawer">{dr}</div>',
                       "Right-hand drawer for reviewing a request without leaving the list. Static here; in the app it sits over a dimmed page."))

    page = head("Design System", ".") + f"""<body>
<style>
  /* design-system page chrome only */
  .ds {{ width: 100%; max-width: var(--canvas-width); margin: 0 auto; padding: 48px 64px 96px; display: flex; flex-direction: column; gap: 56px; }}
  .ds__intro {{ display: flex; flex-direction: column; gap: 8px; }}
  .ds__section {{ display: flex; flex-direction: column; gap: 20px; }}
  .ds__section-head {{ display: flex; flex-direction: column; gap: 4px; padding-bottom: 12px; border-bottom: 1px solid var(--color-border-subtle); }}
  .ds__h2 {{ font-size: 20px; line-height: 30px; font-weight: 600; color: var(--color-text-heading); }}
  .ds__h3 {{ font-size: 14px; line-height: 20px; font-weight: 600; color: var(--color-text-secondary); text-transform: uppercase; letter-spacing: .04em; }}
  .ds__desc {{ font-size: 14px; line-height: 20px; color: var(--color-text-muted); max-width: 900px; }}
  .ds-pad {{ padding: 24px; }}
  .ds-swatch-grid {{ display: grid; grid-template-columns: repeat(7, 1fr); gap: 16px; }}
  .ds-swatch {{ display: flex; flex-direction: column; border: 1px solid var(--color-border-subtle); border-radius: 8px; overflow: hidden; background: #fff; }}
  .ds-swatch__chip {{ height: 64px; border-bottom: 1px solid var(--color-border-subtle); }}
  .ds-swatch__meta {{ display: flex; flex-direction: column; gap: 2px; padding: 8px 10px 10px; }}
  .ds-swatch__hex {{ font-size: 14px; line-height: 20px; font-weight: 600; color: var(--color-text-heading); }}
  .ds-swatch__token {{ font-size: 11px; line-height: 16px; color: var(--color-text-secondary); font-variant-numeric: tabular-nums; }}
  .ds-swatch__use {{ font-size: 12px; line-height: 16px; color: var(--color-text-muted); }}
  .ds-type {{ display: flex; flex-direction: column; }}
  .ds-type-row {{ display: grid; grid-template-columns: 300px 1fr; align-items: center; gap: 24px; padding: 16px 24px; border-bottom: 1px solid var(--color-border-subtle); }}
  .ds-type-row:last-child {{ border-bottom: 0; }}
  .ds-type-row__meta {{ font-size: 13px; color: var(--color-text-muted); }}
  .ds-space {{ display: flex; align-items: center; gap: 12px; font-size: 12px; color: var(--color-text-muted); }}
  .ds-space__bar {{ height: 12px; background: var(--color-brand-200); border-radius: 2px; }}
  .ds-radius {{ display: flex; flex-direction: column; gap: 8px; font-size: 12px; color: var(--color-text-muted); width: 112px; }}
  .ds-radius__box {{ width: 72px; height: 56px; background: var(--color-brand-50); border: 1px solid var(--color-brand-200); }}
  .ds-radius__box--white {{ background: #fff; border-color: var(--color-border-subtle); border-radius: 8px; }}
  .ds-icon-grid {{ display: grid; grid-template-columns: repeat(10, 1fr); gap: 16px; }}
  .ds-icon {{ display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 12px 4px; font-size: 11px; color: var(--color-text-muted); color: var(--color-text-body); }}
  .ds-icon span {{ color: var(--color-text-muted); }}
  .ds-row {{ display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }}
  .ds-row__label {{ width: 88px; font-size: 12px; color: var(--color-text-muted); }}
  .ds-shell {{ border: 1px solid var(--color-border-subtle); border-radius: 8px; overflow: hidden; }}
  .ds-shell__body {{ display: flex; min-height: 640px; background: var(--color-bg-page); }}
  .ds-shell__content {{ flex: 1; padding: 32px 40px; }}
  .ds-row__label {{ flex: none; }}
  .ds-static {{ position: static !important; transform: none !important; }}
  .ds-drawer {{ display: flex; justify-content: flex-end; background: var(--color-bg-page); border: 1px solid var(--color-border-subtle); border-radius: 8px; padding: 24px; }}
  .ds-drawer .drawer {{ position: static; height: auto; max-height: none; box-shadow: var(--shadow-xl); }}
  .ds-drawer .drawer__foot {{ position: static; }}
  .ds-shell__body {{ min-height: 520px !important; }}
  @media (max-width: 1280px) {{ .ds-swatch-grid {{ grid-template-columns: repeat(4, 1fr); }} .ds-icon-grid {{ grid-template-columns: repeat(7, 1fr); }} }}
  @media (max-width: 1024px) {{ .ds-shell .sidenav {{ display: none; }} .ds-shell .app-header__menu {{ display: none; }} }}
  @media (max-width: 768px) {{
    .ds {{ padding: 32px 16px 64px; gap: 40px; }}
    .ds-swatch-grid {{ grid-template-columns: repeat(2, 1fr); }}
    .ds-icon-grid {{ grid-template-columns: repeat(4, 1fr); }}
    .ds-type-row {{ grid-template-columns: minmax(0, 1fr); gap: 8px; }}
    .ds-type-row span {{ overflow-wrap: anywhere; }}
    .modal-overlay--static {{ flex-direction: column; padding: 16px; }}
    .ds-shell__content {{ padding: 24px 16px; }}
  }}
</style>
<main class="ds">
  <div class="ds__intro">
    <img src="assets/safaricom-logo.png" alt="Safaricom" width="212" height="48" style="width:212px;height:48px">
    <h1 class="page-title">DIRA PRO · CX Intranet Staff Segmentation (WFM Analyst &amp; Admin)</h1>
    <p class="page-subtitle">Every token and component here follows DIRA PRO, Safaricom's design system. Tokens: <code>css/tokens.css</code>. Components: <code>css/components.css</code> and <code>css/segmentation.css</code>. Every example below is rendered by the same Python helpers that build the screens.</p>
  </div>
{fix_links(''.join(out))}
</main>
</body>
</html>
"""
    with open(os.path.join(ROOT, "design-system.html"), "w") as f:
        f.write(page)


if __name__ == "__main__":
    build()
