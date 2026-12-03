"""Shared page partials: <head>, DIRA header, role-based sidebar, app shell.

Navigation is defined per role (ROLE_NAV). WFM Analyst and Admin are designed
now; HR, BP Lead, Unit Lead and Team Lead get their own entries later, and the
same pages render for them with a narrower data scope (see data.PERMISSIONS)."""
from icons import icon

USERS = {
    "wfm":   {"name": "Fatma Omar Alwi", "role": "WFM Analyst", "initials": "FA"},
    "admin": {"name": "Kevin Mutai", "role": "Admin", "initials": "KM"},
}

PENDING = 3   # pending change requests (data.REQUESTS)

# (key, label, icon, href, count) ; a tuple of one string is a section heading
ROLE_NAV = {
    "wfm": [
        ("dashboard",  "Dashboard",           "grid",      "dashboard.html", 0),
        ("inventory",  "Workforce inventory", "users",     "inventory.html", 0),
        ("movements",  "Movements",           "swap",      "movements.html", 0),
        ("reports",    "Reports",             "reports",   "reports.html", 0),
        ("requests",   "My change requests",  "inbox",     "requests.html", PENDING),
    ],
    "admin": [
        ("dashboard",  "Dashboard",           "grid",      "dashboard.html", 0),
        ("inventory",  "Workforce inventory", "users",     "inventory.html", 0),
        ("movements",  "Movements",           "swap",      "movements.html", 0),
        ("reports",    "Reports",             "reports",   "reports.html", 0),
        ("approvals",  "Approvals",           "inbox",     "approvals.html", PENDING),
        ("Administration",),
        ("access",     "Users & access",      "lock",      "access.html", 0),
        ("reference",  "Reference data",      "database",  "reference-data.html", 0),
        ("audit",      "Audit log",           "file-text", "audit-log.html", 0),
    ],
}

FONT_LINK = ('<link rel="preconnect" href="https://fonts.googleapis.com">'
             '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>'
             '<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">')


def head(title, root="../.."):
    css = "".join(f'<link rel="stylesheet" href="{root}/css/{f}.css">\n'
                  for f in ("fonts", "tokens", "components", "layout", "segmentation", "responsive"))
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title} · Staff Segmentation · CX Intranet</title>
{FONT_LINK}
{css}<script src="{root}/js/data.js" defer></script>
<script src="{root}/js/icons.js" defer></script>
<script src="{root}/js/views.js" defer></script>
<script src="{root}/js/app.js" defer></script>
</head>
"""


def header(role, root="../.."):
    u = USERS[role]
    inbox = "approvals.html" if role == "admin" else "requests.html"
    inbox_label = "Approvals" if role == "admin" else "My change requests"
    return f"""<header class="app-header">
  <label class="app-header__menu"><input type="checkbox" id="nav-toggle" class="nav-toggle" aria-label="Main menu">{icon("menu")}</label>
  <a class="app-header__brand" href="dashboard.html" aria-label="Staff Segmentation home">
    <img class="app-header__logo" src="{root}/assets/safaricom-logo-white.png" alt="Safaricom" width="159" height="36">
    <span class="app-header__divider"></span>
    <span class="app-header__product">CX INTRANET</span>
    <span class="app-header__module">Staff Segmentation</span>
  </a>
  <form class="app-header__search" role="search" action="inventory.html">
    <label class="input input--sm">{icon("search")}<span class="u-sr-only">Search staff</span>
    <input class="input__control" type="search" name="q" placeholder="Search staff by name or staff ID"></label>
  </form>
  <div class="app-header__user">
    <a class="app-header__bell" href="{inbox}" aria-label="{inbox_label}, {PENDING} pending">{icon("bell")}<span class="app-header__bell-count">{PENDING}</span></a>
    <span class="avatar">{u["initials"]}</span>
    <div class="app-header__user-text">
      <span class="app-header__user-name">{u["name"]}</span>
      <span class="app-header__user-role">{u["role"]}</span>
    </div>
    <button class="app-header__icon-btn" type="button" aria-label="Account menu">{icon("chevron-down")}</button>
  </div>
</header>
"""


def sidebar(role, active, root="../.."):
    items = []
    for entry in ROLE_NAV[role]:
        if len(entry) == 1:
            items.append(f'    <li class="sidenav__section" role="presentation">{entry[0]}</li>')
            continue
        key, label, ico, href, n = entry
        cls = "sidenav__link" + (" sidenav__link--active" if key == active else "")
        cur = ' aria-current="page"' if key == active else ""
        count = f'<span class="sidenav__count" aria-label="{n} pending">{n}</span>' if n else ""
        items.append(f'    <li class="sidenav__item"><a class="{cls}" href="{href}"{cur} title="{label}">'
                     f'{icon(ico)}<span class="sidenav__label">{label}</span>{count}</a></li>')
    return ('<nav class="sidenav" aria-label="Main"><div class="sidenav__inner">\n'
            f'  <div class="sidenav__mobile-head"><img src="{root}/assets/safaricom-logo.png" alt="Safaricom" width="132" height="30">'
            f'<label class="btn btn--ghost btn--icon-only btn--sm" for="nav-toggle" aria-label="Close menu">{icon("x")}</label></div>\n'
            '  <ul class="sidenav__list">\n' + "\n".join(items) +
            f'\n  </ul>\n  <div class="sidenav__footer">'
            f'<label class="sidenav__collapse" title="Collapse or expand the sidebar">'
            f'<input type="checkbox" id="sidebar-collapse" class="sidebar-toggle" aria-label="Collapse sidebar">'
            f'<span class="sidenav__collapse-icon sidenav__collapse-icon--open">{icon("panel-left")}</span>'
            f'<span class="sidenav__collapse-icon sidenav__collapse-icon--closed">{icon("panel-right")}</span>'
            f'<span class="sidenav__label">Collapse sidebar</span></label>'
            f'<a class="sidenav__footer-inner" href="{root}/pages/login.html" title="Log out">'
            f'<span class="sidenav__label">Log out</span>{icon("logout")}</a></div>\n</div></nav>\n')


def app_page(role, title, active, main_html, overlay_html="", root="../.."):
    return (head(title, root) + '<body>\n<a class="skip-link" href="#main">Skip to content</a>\n<div class="app">\n'
            + header(role, root) +
            '<div class="app__body">\n<label class="nav-scrim" for="nav-toggle" aria-hidden="true"></label>\n'
            + sidebar(role, active, root) +
            f'<main class="app__main" id="main" tabindex="-1">\n{main_html}\n</main>\n</div>\n{overlay_html}</div>\n</body>\n</html>\n')
