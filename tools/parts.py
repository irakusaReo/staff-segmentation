"""Small building blocks shared by the screens: charts, person cells, KPI tiles."""
from icons import icon
from data import STAFF, BY_ID


def card(title, body, sub="", actions="", ico=None, flush=False, cls="", rule=False):
    i = f'<span class="card__icon">{icon(ico)}</span>' if ico else ""
    s = f'<p class="card__subtitle">{sub}</p>' if sub else ""
    a = f'<div class="card__actions">{actions}</div>' if actions else ""
    b = "card__body card__body--flush" if flush else "card__body"
    r = " card__header--rule" if rule else ""
    return (f'<section class="card {cls}"><div class="card__header{r}"><div class="card__titles"><h2 class="card__title">{title}</h2>{s}</div>{a}</div>'
            f'<div class="{b}">{body}</div></section>')


def kpi(label, value, meta="", href=None):
    tag = f'a href="{href}"' if href else "div"
    end = "a" if href else "div"
    m = f'<span class="kpi__meta">{meta}</span>' if meta else ""
    return f'<{tag} class="kpi"><span class="kpi__label">{label}</span><span class="kpi__value">{value}</span>{m}</{end}>'


def bars(items, total=None, muted=False):
    """items: list of (label, value). Width is relative to the largest value."""
    mx = max([v for _, v in items] + [1])
    rows = ""
    for label, v in items:
        w = round(v / mx * 100)
        cls = "bars__fill" + (" bars__fill--muted" if muted else "") + (" bars__fill--zero" if v == 0 else "")
        share = f" ({round(v / total * 100)}%)" if total else ""
        rows += (f'<li class="bars__row" title="{label}: {v}{share}"><span class="bars__label">{label}</span>'
                 f'<span class="bars__track" aria-hidden="true"><span class="{cls}" style="width:{w}%"></span></span>'
                 f'<span class="bars__value">{v}</span></li>')
    return f'<ul class="bars">{rows}</ul>'


def stacked(rows, labels=("Available", "Unavailable")):
    """rows: list of (label, a, b). Scaled to the largest a+b."""
    mx = max([a + b for _, a, b in rows] + [1])
    out = ""
    for label, a, b in rows:
        segs = ""
        if a:
            segs += f'<span class="sbar__seg" style="width:{a / mx * 100}%"></span>'
        if b:
            segs += f'<span class="sbar__seg sbar__seg--2" style="width:{b / mx * 100}%"></span>'
        if not a and not b:
            segs = '<span class="sbar__seg sbar__seg--empty"></span>'
        out += (f'<li class="bars__row" title="{label}: {labels[0]} {a}, {labels[1]} {b}"><span class="bars__label">{label}</span>'
                f'<span class="sbar" aria-hidden="true">{segs}</span><span class="bars__value">{a + b}</span></li>')
    legend = (f'<div class="legend"><span class="legend__item"><span class="legend__swatch"></span>{labels[0]}</span>'
              f'<span class="legend__item"><span class="legend__swatch legend__swatch--2"></span>{labels[1]}</span></div>')
    return f'<div class="stack-chart">{legend}<ul class="bars" style="margin-top:16px">{out}</ul></div>'


def cols(items):
    mx = max([v for _, v in items] + [1])
    c = "".join(f'<div class="cols__col" title="{l}: {v}"><span class="cols__val">{v}</span>'
                f'<span class="cols__bar" style="height:{max(v / mx * 100, 1) if v else 0}%"></span></div>' for l, v in items)
    a = "".join(f'<span>{l}</span>' for l, _ in items)
    return f'<div class="cols" role="img" aria-label="{", ".join(f"{l}: {v}" for l, v in items)}">{c}</div><div class="cols__axis" aria-hidden="true">{a}</div>'


def donut(a, b, label, la, lb):
    pct = round(a / (a + b) * 100) if a + b else 0
    return (f'<div class="donut-wrap"><div class="donut" style="--pct:{pct}" role="img" aria-label="{la} {a}, {lb} {b}">'
            f'<div class="donut__center"><span class="donut__value">{a + b}</span><span class="donut__label">{label}</span></div></div>'
            f'<div class="legend" style="flex-direction:column">'
            f'<span class="legend__item"><span class="legend__swatch"></span>{la} <strong class="text-strong">{a}</strong> ({pct}%)</span>'
            f'<span class="legend__item"><span class="legend__swatch legend__swatch--2"></span>{lb} <strong class="text-strong">{b}</strong> ({100 - pct}%)</span></div></div>')


def who(s, href=None, meta=None, size="sm"):
    m = meta if meta is not None else f'{s["id"]}'
    n = f'<a class="who__name" href="{href}">{s["name"]}</a>' if href else f'<span class="who__name">{s["name"]}</span>'
    return (f'<div class="who"><span class="avatar avatar--{size}">{s["initials"]}</span>'
            f'<div class="who__text">{n}<span class="who__meta">{m}</span></div></div>')


def who_name(name, meta=""):
    ini = "".join(p[0] for p in (name.split()[0], name.split()[-1])).upper()
    m = f'<span class="who__meta">{meta}</span>' if meta else ""
    return (f'<div class="who"><span class="avatar avatar--sm">{ini}</span>'
            f'<div class="who__text"><span class="who__name">{name}</span>{m}</div></div>')


def diff(before, after):
    return (f'<span class="diff"><span class="diff__before">{before}</span>{icon("arrow-right")}'
            f'<span class="diff__after">{after}</span></span>')


def tabs(items, active, cls=""):
    """items: (key, label, href, count|None)"""
    out = ""
    for key, label, href, n in items:
        on = key == active
        c = f'<span class="tabs__count">{n}</span>' if n is not None else ""
        cur = ' aria-current="page"' if on else ""
        out += f'<a class="tabs__tab{" tabs__tab--active" if on else ""}" href="{href}"{cur}>{label}{c}</a>'
    return f'<nav class="tabs {cls}" aria-label="Sections">{out}</nav>'


def chip(label, on=True):
    return (f'<span class="chip{" chip--active" if on else ""}">{label}'
            f'<button class="btn btn--ghost btn--icon-only btn--sm" style="width:20px;height:20px" type="button" aria-label="Remove filter {label}">{icon("x", "icon icon--sm")}</button></span>')


def drawer(title, text, body, foot, ico=None):
    return (f'<div class="drawer-overlay"><aside class="drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title">'
            f'<div class="drawer__head"><div class="drawer__titles"><h2 class="drawer__title" id="drawer-title">{title}</h2>'
            f'<p class="drawer__text">{text}</p></div>'
            f'<button class="btn btn--ghost btn--icon-only btn--sm" type="button" aria-label="Close">{icon("x")}</button></div>'
            f'<div class="drawer__body">{body}</div><div class="drawer__foot">{foot}</div></aside></div>\n')


def dl(pairs, cols3=False):
    return (f'<dl class="dl{" dl--3" if cols3 else ""}">' +
            "".join(f'<div class="dl__item"><dt>{k}</dt><dd>{v}</dd></div>' for k, v in pairs) + '</dl>')
