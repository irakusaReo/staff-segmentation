"""Writes every page, the gallery (index.html) and the icon files.
Run from the repo root:  python3 tools/build.py"""
import os
import sys
sys.path.insert(0, os.path.dirname(__file__))

from icons import ICONS, icon, icon_file
from ui import ROOT, REGISTRY, write
from shell import head, FONT_LINK
import screens_dashboard, screens_people, screens_ops, screens_states
from ui import alert
import build_design_system

GROUPS = {"wfm": "WFM Analyst", "admin": "Admin"}


LOGIN_STATES = {
    "error": ("alert-circle", "error", "Sign-in didn't complete", "Safaricom SSO didn't respond. Try again in a minute. If it keeps failing, contact the IT Help Desk."),
    "no-access": ("lock", "warning", "Your account doesn't have access yet", "You signed in, but no role is assigned to you. Ask a Staff Segmentation Admin to invite you."),
    "expired": ("clock", "info", "You were signed out", "Your session ended after 30 minutes without activity. Sign in again to continue where you left off."),
}


def login(state=None):
    msg = ""
    if state:
        ico, kind, title, text = LOGIN_STATES[state]
        msg = alert(kind, ico, title, text)
    body = f"""<body>
<main class="auth" id="main">
  <div class="auth__card">
    <div class="auth__body">
      <img src="../assets/safaricom-logo.png" alt="Safaricom" width="141" height="32">
      <div class="stack stack--2"><h1 class="page-title">Staff Segmentation</h1>
      <p class="page-subtitle">CX Intranet. Sign in with your Safaricom account to manage workforce records.</p></div>
      {msg}
      <a class="btn btn--primary btn--xl btn--block" href="wfm/dashboard.html">{icon("lock")}Sign in with Safaricom SSO</a>
      <p class="note">{icon("info")}You see the screens and records your role allows.</p>
    </div>
    <div class="auth__footer">Trouble signing in? Contact the IT Help Desk.</div>
  </div>
</main>
</body>
</html>
"""
    return head("Sign in", "..") + body


def gallery():
    groups = {}
    for g, f, label, note in REGISTRY:
        groups.setdefault(g, []).append((f, label, note))
    out = ""
    for g, items in groups.items():
        lis = "".join(f'<li><a class="gallery__link" href="pages/{f}">{label}<span class="gallery__note">{note}</span></a></li>' for f, label, note in items)
        out += f'<section class="gallery__group"><h2 class="section-title">{g} <span class="text-muted text-sm">· {len(items)} pages</span></h2><ul class="gallery__list">{lis}</ul></section>'
    return (head("Gallery", ".").replace('href="./', 'href="') +
            f'<body><main class="gallery" id="main"><div class="stack stack--2"><img src="assets/safaricom-logo.png" alt="Safaricom" width="141" height="32">'
            f'<h1 class="page-title">Staff Segmentation · WFM Analyst and Admin</h1>'
            f'<p class="page-subtitle">CX Intranet, built on DIRA PRO. {len(REGISTRY)} pages. Open any page; the sidebar links between them.</p>'
            f'<p class="page-subtitle"><a class="btn btn--link" href="design-system.html">Design system</a> · '
            f'<a class="btn btn--link" href="docs/journey-map.html">Journey map</a> · '
            f'<a class="btn btn--link" href="docs/wfm-admin-customer-journeys.md">Journey breakdown for Figma</a></p></div>'
            f'{out}</main></body></html>\n')


def main():
    write("Shared", "login.html", "Sign in", "Safaricom SSO", login())
    write("Shared", "login--error.html", "Sign in · SSO error", "Error state", login("error"))
    write("Shared", "login--no-access.html", "Sign in · No access", "No role assigned", login("no-access"))
    write("Shared", "login--expired.html", "Sign in · Session expired", "Signed out after inactivity", login("expired"))
    for role, group in GROUPS.items():
        screens_dashboard.build(role, group)
        screens_people.build(role, group)
        screens_ops.build(role, group)
        screens_states.build(role, group)
    with open(os.path.join(ROOT, "index.html"), "w") as f:
        f.write(gallery())
    os.makedirs(os.path.join(ROOT, "assets", "icons"), exist_ok=True)
    for name in ICONS:
        with open(os.path.join(ROOT, "assets", "icons", f"{name}.svg"), "w") as f:
            f.write(icon_file(name))
    build_design_system.build()
    import json   # page list for the Figma export (figma/export.js)
    with open(os.path.join(ROOT, "figma", "registry.json"), "w") as f:
        json.dump([{"group": g, "file": fn, "label": l, "note": n} for g, fn, l, n in REGISTRY], f, indent=0)
        f.write("\n")
    print(f"{len(REGISTRY)} pages written, plus design-system.html")


if __name__ == "__main__":
    main()
