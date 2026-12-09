/* Staff Segmentation: data-driven views.
   Pages built from window.SEG (js/data.js): Workforce inventory, Dashboard (7 tabs incl. Team leaders),
   Reports (ready-made report library) and Movements. A page opts in with
   <div data-view="inventory|dashboard|reports|movements|findstaff|profile|register" data-tab="…" data-preset='{…}'>.
   Filters live in the URL query, so a filtered view can be shared, survives a reload and
   (on the dashboard) follows you from tab to tab. Inventory and dashboard filters are separate. */
(function () {
  'use strict';
  var D = window.SEG, ICONS = window.SEG_ICONS || {};
  if (!D) return;

  // ------------------------------------------------------------------ helpers
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var ic = function (n, cls) { return '<svg class="' + (cls || 'icon') + '" data-icon="' + n + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[n] || '') + '</svg>'; };
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var fmtDate = function (iso) { if (!iso) return ''; var p = iso.split('-'); return p[2] + ' ' + MON[+p[1] - 1] + ' ' + p[0]; };
  var monthLabel = function (ym) { var p = ym.split('-'); return MON[+p[1] - 1] + ' ' + p[0]; };
  var pct = function (a, b) { return b ? Math.round(a / b * 100) : 0; };
  var uniq = function (a) { return a.filter(function (v, i) { return v !== '' && v != null && a.indexOf(v) === i; }); };
  var sortStr = function (a) { return a.slice().sort(function (x, y) { return String(x).localeCompare(String(y)); }); };
  var countBy = function (rows, f) { var o = {}; rows.forEach(function (r) { var k = typeof f === 'function' ? f(r) : r[f]; o[k] = (o[k] || 0) + 1; }); return o; };
  var initials = function (n) { var p = n.split(' '); return (p[0][0] + p[p.length - 1][0]).toUpperCase(); };
  var BYID = {}; D.staff.forEach(function (s) { BYID[s.id] = s; });
  // Scoped roles (team, chapter and tribe leads, HRBP): <body data-scope='{"key":"tl","value":"…","pages":[…],"pending":2}'>.
  // Every view then sees only the people in scope, and links to pages the role doesn't have are dropped.
  var SCOPE = null; try { SCOPE = JSON.parse(document.body.getAttribute('data-scope') || 'null'); } catch (e) { SCOPE = null; }
  function inScope(s) { return !SCOPE || !SCOPE.key || s[SCOPE.key] === SCOPE.value; }
  var REQ_PAGE = SCOPE ? 'proposals.html' : /\/admin\//.test(location.pathname) ? 'approvals.html' : 'requests.html';
  // Bands: I is the lowest (CEEs and support), then H (team leaders), then G (management).
  var BAND = { Agent: 'I', Support: 'I', 'Team Leader': 'H' };
  // Leads see their own scope only: call centres, team leaders and movements outside it are dropped,
  // and names of people outside it are replaced with "Another team".
  var OTHER = 'Another team';
  if (SCOPE && SCOPE.key) (function () {
    var IN = D.staff.filter(inScope), cs = {}, ok = {}, i;
    IN.forEach(function (s) { cs[s.centre] = 1; ok[s.name] = 1; ok[s.tl] = 1; ok[s.unitLead] = 1; ok[s.bpLead] = 1; });
    ok[SCOPE.value] = 1;
    var mask = function (v) { return v && !ok[v] ? OTHER : v; };
    D.centres = D.centres.filter(function (c) { return cs[c]; });
    D.tls = D.tls.filter(function (t) { return ok[t.name] && IN.some(function (s) { return s.tl === t.name; }); });
    D.movements = D.movements.filter(function (m) { return BYID[m.id] && inScope(BYID[m.id]); }).map(function (m) {
      if (m.field !== 'tl') return m; var o = {}, k; for (k in m) o[k] = m[k]; o.frm = mask(m.frm); o.to = mask(m.to); return o; });
    IN.forEach(function (s) {
      s.prevTl = mask(s.prevTl); s.tlRank = mask(s.tlRank);
      for (i = 0; i < s.history.length; i++) if (s.history[i].field === 'tl') { s.history[i].frm = mask(s.history[i].frm); s.history[i].to = mask(s.history[i].to); }
    });
  })();
  var HIDE_PLWD = !!(SCOPE && SCOPE.hidePlwd);
  var noPlwd = function (keys) { return HIDE_PLWD ? keys.filter(function (k) { return k !== 'plwd'; }) : keys; };
  function bandOf(s) { return s.band || BAND[s.generalRole] || 'G'; }
  var TLS = {}; D.tls.forEach(function (t) { TLS[t.name] = t; });
  var GENDER = { F: 'Female', M: 'Male' };
  var UNAV = D.statuses.filter(function (s) { return s !== 'Available'; });

  // ------------------------------------------------------------------ snapshots
  // Month keys: "2026-12" is today; earlier months are their last day.
  var MONTHS = D.months.map(function (m) { return m.slice(0, 7); }).reverse();
  var monthEnd = function (ym) {
    if (ym === D.today.slice(0, 7)) return D.today;
    var p = ym.split('-'), d = new Date(Date.UTC(+p[0], +p[1], 0));
    return d.toISOString().slice(0, 10);
  };
  var monthStart = function (ym) { return ym + '-01'; };
  var FIELD_KEYS = { tl: 'tl', status: 'status', mode: 'mode', secondary: 'secondary', contract: 'contract', pip: 'pip', centre: 'centre', core: 'core', role: 'role' };
  function asOf(s, day) {
    if (s.start > day) return null;
    if (s.exit && s.exit <= day) return null;
    var o = {}, k; for (k in s) o[k] = s[k];
    if (s.exit) o.status = 'Available';
    for (var i = s.history.length - 1; i >= 0; i--) {
      var e = s.history[i];
      if (e.date > day && FIELD_KEYS[e.field]) o[FIELD_KEYS[e.field]] = e.frm;
    }
    if (o.centre !== s.centre) o.location = o.mode === 'WFO' ? o.centre : 'Home (WFH)';
    return o;
  }
  var CACHE = {};
  function population(ym) {
    if (!CACHE[ym]) { var day = monthEnd(ym); CACHE[ym] = D.staff.filter(inScope).map(function (s) { return asOf(s, day); }).filter(Boolean); }
    return CACHE[ym];
  }

  // ------------------------------------------------------------------ filters
  var FILTERS = {
    centre: { label: 'Call centre', all: 'All call centres' },
    family: { label: 'Family', all: 'All families' },
    area: { label: 'Functional area', all: 'All functional areas' },
    role: { label: 'Role', all: 'All roles' },
    generalRole: { label: 'General role', all: 'All general roles' },
    core: { label: 'Core skill', all: 'All core skills' },
    secondary: { label: 'Secondary skill', all: 'All secondary skills' },
    tl: { label: 'Team leader', all: 'All team leaders' },
    unitLead: { label: 'Unit lead', all: 'All unit leads' },
    bpLead: { label: 'BP lead', all: 'All BP leads' },
    status: { label: 'Status', all: 'All statuses' },
    contract: { label: 'Contract', all: 'FTE and FTC' },
    mode: { label: 'Work mode', all: 'WFO and WFH' },
    device: { label: 'Device', all: 'All devices' },
    conn: { label: 'Connection', all: 'All connections' },
    gender: { label: 'Gender', all: 'All genders' },
    plwd: { label: 'Special / PLWD', all: 'All staff' },
    pip: { label: 'PIP', all: 'All staff' },
    rso: { label: 'RSO / CCD', all: 'RSO and CCD' },
    region: { label: 'Region', all: 'All regions' }
  };
  function optionsFor(key, rows) {
    if (key === 'gender') return [['F', 'Female'], ['M', 'Male']];
    if (key === 'plwd') return [['PLWD', 'PLWD'], ['none', 'Not PLWD']];
    if (key === 'pip') return [['Yes', 'On PIP'], ['No', 'Not on PIP']];
    if (key === 'status') return [['Available', 'Available'], ['unavailable', 'Unavailable (any reason)']].concat(UNAV.filter(function (s) { return s !== 'Exited'; }).map(function (s) { return [s, s]; }));
    if (key === 'centre') return D.centres.map(function (c) { return [c, c]; });
    if (key === 'contract') return [['FTE', 'FTE'], ['FTC', 'FTC']];
    if (key === 'mode') return [['WFO', 'WFO'], ['WFH', 'WFH']];
    if (key === 'conn') return D.connections.map(function (c) { return [c, c]; }).concat([['none', 'None recorded (WFO)']]);
    if (key === 'secondary') return sortStr(uniq(rows.map(function (r) { return r.secondary; }))).map(function (v) { return [v, v]; }).concat([['none', 'No secondary skill']]);
    return sortStr(uniq(rows.map(function (r) { return r[key]; }))).map(function (v) { return [v, v]; });
  }
  function valueLabel(key, v) {
    var o = optionsFor(key, D.staff).filter(function (p) { return p[0] === v; })[0];
    return o ? o[1] : v;
  }
  function matches(s, f) {
    for (var k in f) {
      if (!FILTERS[k] || !f[k]) continue;
      var v = f[k];
      if (k === 'status' && v === 'unavailable') { if (s.status === 'Available') return false; continue; }
      if ((k === 'plwd' || k === 'conn' || k === 'secondary') && v === 'none') { if (s[k]) return false; continue; }
      if (s[k] !== v) return false;
    }
    return true;
  }
  function search(s, q) {
    if (!q) return true;
    q = q.toLowerCase();
    return [s.name, s.id, s.username, s.town, s.tl, s.role, s.core].some(function (v) { return String(v || '').toLowerCase().indexOf(q) >= 0; });
  }
  function readQuery() {
    var o = {}; new URLSearchParams(location.search).forEach(function (v, k) { o[k] = v; }); return o;
  }
  function writeQuery(state, keys) {
    var p = new URLSearchParams();
    keys.forEach(function (k) { if (state[k]) p.set(k, state[k]); });
    var q = p.toString();
    try { history.replaceState(null, '', location.pathname + (q ? '?' + q : '')); } catch (e) { /* file:// in some browsers */ }
    return q;
  }
  function selectHtml(key, value, opts, extra) {
    var o = '<option value="">' + esc(FILTERS[key] ? FILTERS[key].all : 'All') + '</option>' +
      opts.map(function (p) { return '<option value="' + esc(p[0]) + '"' + (p[0] === value ? ' selected' : '') + '>' + esc(p[1]) + '</option>'; }).join('');
    return '<label class="input select select--native' + (value ? ' select--set' : '') + '"' + (extra || '') + '>' +
      '<span class="u-sr-only">' + esc(FILTERS[key] ? FILTERS[key].label : key) + '</span>' +
      '<select class="select__control" data-filter="' + key + '">' + o + '</select>' + ic('chevron-down', 'icon select__chevron') + '</label>';
  }
  function field(label, inner) { return '<div class="field"><span class="field__label">' + esc(label) + '</span>' + inner + '</div>'; }
  function chips(f, keys) {
    var on = keys.filter(function (k) { return f[k]; });
    if (!on.length) return '';
    return '<div class="row row--2 row--wrap"><span class="chip-row__label">Filtered by</span>' + on.map(function (k) {
      var l = FILTERS[k].label + ': ' + valueLabel(k, f[k]);
      return '<span class="chip chip--active">' + esc(l) + '<button class="btn btn--ghost btn--icon-only btn--sm" style="width:20px;height:20px" type="button" data-clear="' + k + '" aria-label="Remove filter ' + esc(l) + '">' + ic('x', 'icon icon--sm') + '</button></span>';
    }).join('') + '<button class="btn btn--link btn--sm" type="button" data-clear="*">Clear all</button></div>';
  }

  // ------------------------------------------------------------------ UI parts (same markup as tools/parts.py)
  function card(title, body, o) {
    o = o || {};
    return '<section class="card ' + (o.cls || '') + '"><div class="card__header' + (o.rule ? ' card__header--rule' : '') + '"><div class="card__titles"><h2 class="card__title">' + title + '</h2>' +
      (o.sub ? '<p class="card__subtitle">' + o.sub + '</p>' : '') + '</div>' + (o.actions ? '<div class="card__actions">' + o.actions + '</div>' : '') + '</div>' +
      '<div class="card__body' + (o.flush ? ' card__body--flush' : '') + '">' + body + '</div></section>';
  }
  function kpi(label, value, meta, href) {
    var t = href ? 'a href="' + href + '"' : 'div', e = href ? 'a' : 'div';
    return '<' + t + ' class="kpi"><span class="kpi__label">' + label + '</span><span class="kpi__value">' + value + '</span>' + (meta ? '<span class="kpi__meta">' + meta + '</span>' : '') + '</' + e + '>';
  }
  function bars(items, total) {
    var mx = Math.max.apply(null, items.map(function (i) { return i[1]; }).concat([1]));
    return '<ul class="bars">' + items.map(function (i) {
      var w = Math.round(i[1] / mx * 100), share = total ? ' (' + pct(i[1], total) + '%)' : '';
      return '<li class="bars__row" title="' + esc(i[0]) + ': ' + i[1] + share + '"><span class="bars__label">' + esc(i[0]) + '</span>' +
        '<span class="bars__track" aria-hidden="true"><span class="bars__fill' + (i[1] ? '' : ' bars__fill--zero') + '" style="width:' + w + '%"></span></span><span class="bars__value">' + i[1] + '</span></li>';
    }).join('') + '</ul>';
  }
  function stacked(rows, labels) {
    var mx = Math.max.apply(null, rows.map(function (r) { return r[1] + r[2]; }).concat([1]));
    var out = rows.map(function (r) {
      var segs = (r[1] ? '<span class="sbar__seg" style="width:' + (r[1] / mx * 100) + '%"></span>' : '') + (r[2] ? '<span class="sbar__seg sbar__seg--2" style="width:' + (r[2] / mx * 100) + '%"></span>' : '');
      if (!segs) segs = '<span class="sbar__seg sbar__seg--empty"></span>';
      return '<li class="bars__row" title="' + esc(r[0]) + ': ' + labels[0] + ' ' + r[1] + ', ' + labels[1] + ' ' + r[2] + '"><span class="bars__label">' + esc(r[0]) + '</span><span class="sbar" aria-hidden="true">' + segs + '</span><span class="bars__value">' + (r[1] + r[2]) + '</span></li>';
    }).join('');
    return '<div class="stack-chart"><div class="legend"><span class="legend__item"><span class="legend__swatch"></span>' + labels[0] + '</span><span class="legend__item"><span class="legend__swatch legend__swatch--2"></span>' + labels[1] + '</span></div><ul class="bars" style="margin-top:16px">' + out + '</ul></div>';
  }
  function cols(items) {
    var mx = Math.max.apply(null, items.map(function (i) { return i[1]; }).concat([1]));
    return '<div class="cols" role="img" aria-label="' + esc(items.map(function (i) { return i[0] + ': ' + i[1]; }).join(', ')) + '">' + items.map(function (i) {
      return '<div class="cols__col" title="' + esc(i[0]) + ': ' + i[1] + '"><span class="cols__val">' + i[1] + '</span><span class="cols__bar" style="height:' + (i[1] ? Math.max(i[1] / mx * 100, 1) : 0) + '%"></span></div>';
    }).join('') + '</div><div class="cols__axis" aria-hidden="true">' + items.map(function (i) { return '<span>' + esc(i[0]) + '</span>'; }).join('') + '</div>';
  }
  function donut(a, b, label, la, lb) {
    var p = pct(a, a + b);
    return '<div class="donut-wrap"><div class="donut" style="--pct:' + p + '" role="img" aria-label="' + la + ' ' + a + ', ' + lb + ' ' + b + '"><div class="donut__center"><span class="donut__value">' + (a + b) + '</span><span class="donut__label">' + label + '</span></div></div>' +
      '<div class="legend" style="flex-direction:column"><span class="legend__item"><span class="legend__swatch"></span>' + la + ' <strong class="text-strong">' + a + '</strong> (' + p + '%)</span>' +
      '<span class="legend__item"><span class="legend__swatch legend__swatch--2"></span>' + lb + ' <strong class="text-strong">' + b + '</strong> (' + (a + b ? 100 - p : 0) + '%)</span></div></div>';
  }
  function badge(kind, label, icon) { return '<span class="badge badge--' + kind + (icon ? '' : ' badge--no-icon') + '">' + (icon ? ic(icon, 'icon icon--xs') : '') + esc(label) + '</span>'; }
  var STATUS = { Available: ['success', 'check'], Secondment: ['brand', 'swap'], 'Annual Leave': ['neutral', 'clock'], 'Maternity Leave': ['neutral', 'clock'],
    'Paternity Leave': ['neutral', 'clock'], 'Sick Leave': ['warning', 'alert-circle'], 'Study Leave': ['neutral', 'clock'], 'Unpaid Leave': ['neutral', 'clock'],
    'Extended Leave': ['warning', 'clock'], Suspended: ['error', 'alert-circle'], Exited: ['neutral', 'x'] };
  function status(s) { var b = STATUS[s] || ['neutral', null]; return badge(b[0], s, b[1]); }
  function who(s, meta, href) {
    var n = href !== false ? '<a class="who__name" href="' + (href || 'profile.html?id=' + s.id) + '">' + esc(s.name) + '</a>' : '<span class="who__name">' + esc(s.name) + '</span>';
    return '<div class="who"><span class="avatar avatar--sm">' + initials(s.name) + '</span><div class="who__text">' + n + '<span class="who__meta">' + (meta == null ? esc(s.id) : meta) + '</span></div></div>';
  }
  function table(head, rows, o) {
    o = o || {};
    var num = o.num || {};
    var th = head.map(function (h, i) { return '<th scope="col" class="table__th' + (num[i] ? ' table__th--num' : '') + (o.thCls && o.thCls[i] ? ' ' + o.thCls[i] : '') + '">' + h + '</th>'; }).join('');
    var plain = function (h) { return String(h).replace(/<[^>]+>/g, '').trim(); };
    var body = rows.map(function (r) {
      return '<tr class="table__row' + (r.cls ? ' ' + r.cls : '') + '">' + (r.cells || r).map(function (c, i) {
        var cls = (num[i] ? ' table__td--num' : '') + (o.tdCls && o.tdCls[i] ? ' ' + o.tdCls[i] : '');
        return '<td class="table__td' + cls + '" data-label="' + esc(plain(head[i])) + '">' + c + '</td>';
      }).join('') + '</tr>';
    }).join('');
    var foot = o.foot ? '<tfoot class="table__foot"><tr class="table__row">' + o.foot.map(function (c, i) { return '<td class="table__td' + (num[i] ? ' table__td--num' : '') + '" data-label="' + esc(plain(head[i])) + '">' + c + '</td>'; }).join('') + '</tr></tfoot>' : '';
    return '<table class="table table--stack' + (o.fit ? ' table--fit' : '') + '"><thead><tr>' + th + '</tr></thead><tbody>' + body + '</tbody>' + foot + '</table>';
  }
  function pager(page, per, total, attr) {
    var pages = Math.max(1, Math.ceil(total / per)), a = total ? (page - 1) * per + 1 : 0, b = Math.min(total, page * per);
    return '<div class="pagination"><span>Showing ' + a + ' to ' + b + ' of ' + total + '</span><div class="row row--3"><span class="pagination__page">Page ' + page + ' of ' + pages + '</span>' +
      '<button class="btn btn--secondary btn--sm" type="button" ' + attr + '="' + (page - 1) + '"' + (page <= 1 ? ' disabled' : '') + '>Previous</button>' +
      '<button class="btn btn--secondary btn--sm" type="button" ' + attr + '="' + (page + 1) + '"' + (page >= pages ? ' disabled' : '') + '>Next</button></div></div>';
  }
  function empty(icon, title, desc, actions) {
    return '<div class="empty-state" style="padding:64px 24px"><span class="empty-state__icon">' + ic(icon) + '</span><div class="empty-state__text"><span class="empty-state__title">' + esc(title) + '</span><span class="empty-state__desc">' + esc(desc) + '</span></div>' +
      (actions ? '<div class="empty-state__actions">' + actions + '</div>' : '') + '</div>';
  }
  function meter(v, max, warnBelow) {
    var p = pct(v, max);
    return '<div class="meter"><div class="meter__row"><span>' + v + ' of ' + max + '</span><strong>' + p + '%</strong></div><div class="meter__track"><div class="meter__fill' + (p < (warnBelow || 0) ? ' meter__fill--warn' : '') + '" style="width:' + Math.min(p, 100) + '%"></div></div></div>';
  }
  function download(name, text, type) {
    var blob = new Blob([text], { type: type || 'text/csv;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  var csvCell = function (v) { v = String(v == null ? '' : v).replace(/<[^>]+>/g, ''); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; };
  function toCsv(head, rows) { return [head].concat(rows).map(function (r) { return r.map(csvCell).join(','); }).join('\r\n') + '\r\n'; }
  function toXls(title, head, rows) {
    var cell = function (t, v) { return '<' + t + '>' + esc(String(v == null ? '' : v).replace(/<[^>]+>/g, '')) + '</' + t + '>'; };
    return '<html><head><meta charset="utf-8"><title>' + esc(title) + '</title></head><body><table border="1"><tr>' + head.map(function (h) { return cell('th', h); }).join('') + '</tr>' +
      rows.map(function (r) { return '<tr>' + r.map(function (v) { return cell('td', v); }).join('') + '</tr>'; }).join('') + '</table></body></html>';
  }
  function toast(title, text) {
    var old = document.querySelector('.toast-region--live'); if (old) old.remove();
    var t = document.createElement('div'); t.className = 'toast-region toast-region--live';
    t.innerHTML = '<div class="toast toast--success" role="status"><span class="toast__icon">' + ic('check-circle') + '</span><div class="toast__body"><span class="toast__title">' + esc(title) + '</span><span class="toast__text">' + esc(text) + '</span></div></div>';
    document.body.appendChild(t); setTimeout(function () { t.remove(); }, 3500);
  }
  var EXPORT_COLS = [['Staff ID', 'id'], ['Full Name', 'name'], ['Current Team Lead', 'tl'], ['Team Lead for Ranking', 'tlRank'], ['Previous Lead', 'prevTl'],
    ['Gender', 'gender'], ['Role', 'role'], ['Core Skill', 'core'], ['Secondary Skill', 'secondary'], ['Start Date', 'start'], ['Type of Contract', 'contract'],
    ['Call Center', 'centre'], ['Work Mode', 'mode'], ['Device', 'device'], ['Connection', 'conn'], ['Comments', 'comments'], ['Status', 'status'],
    ['Special/PLWD', 'plwd'], ['Username', 'username'], ['Family', 'family'], ['Unit Lead', 'unitLead'], ['BP Lead', 'bpLead'], ['Functional Area', 'area'],
    ['PIP', 'pip'], ['RSO/CCD', 'rso'], ['General Role', 'generalRole'], ['Location', 'location'], ['Town', 'town'], ['Region', 'region']];
  function exportRow(s) { return EXPORT_COLS.map(function (c) { return c[1] === 'gender' ? GENDER[s.gender] : c[1] === 'start' ? fmtDate(s.start) : s[c[1]]; }); }

  // ================================================================== Workforce inventory
  var INV_KEYS = noPlwd(['centre', 'family', 'area', 'role', 'core', 'secondary', 'tl', 'unitLead', 'bpLead', 'status', 'contract', 'mode', 'device', 'conn', 'gender', 'plwd', 'pip', 'rso', 'region']);
  function inventory(el, preset) {
    var q = readQuery(), st = { page: 1, open: !!preset.open, sel: {} }, RO = !!preset.readonly;
    INV_KEYS.concat(['q']).forEach(function (k) { st[k] = q[k] != null ? q[k] : (preset[k] || ''); });
    (preset.selected || []).forEach(function (id) { st.sel[id] = 1; });
    var PER = 10, rowsAll = population(MONTHS[0]);
    var bar = document.querySelector('.bulk-bar');

    function filtered() { return rowsAll.filter(function (s) { return matches(s, st) && search(s, st.q); }); }
    function render() {
      var rows = filtered(), n = INV_KEYS.filter(function (k) { return st[k]; }).length;
      var pages = Math.max(1, Math.ceil(rows.length / PER)); if (st.page > pages) st.page = pages;
      var shown = rows.slice((st.page - 1) * PER, st.page * PER);
      var html = '<div class="card__bar"><div class="toolbar">' +
        '<label class="input toolbar__search">' + ic('search') + '<span class="u-sr-only">Search staff</span><input class="input__control" type="search" data-q value="' + esc(st.q) + '" placeholder="Search by name, staff ID, username or town"></label>' +
        '<button class="btn btn--secondary btn--lg" type="button" data-toggle aria-expanded="' + st.open + '">' + ic('filter-lines') + (st.open ? 'Hide filters' : 'Filters') + (n ? '<span class="btn__count">' + n + '</span>' : '') + '</button>' +
        '<span class="toolbar__count"><strong>' + rows.length + '</strong> of ' + rowsAll.length + ' staff</span></div>' + chips(st, INV_KEYS) + '</div>';
      if (st.open) {
        html += '<div class="filter-panel">' + INV_KEYS.map(function (k) { return field(FILTERS[k].label, selectHtml(k, st[k], optionsFor(k, rowsAll))); }).join('') +
          '<div class="filter-panel__foot"><button class="btn btn--ghost" type="button" data-clear="*">Reset</button><button class="btn btn--primary" type="button" data-toggle>Done</button></div></div>';
      }
      if (!rows.length) {
        html += empty('search', st.q ? 'No staff match “' + st.q + '”' : 'No staff match these filters',
          st.q ? 'Check the spelling or search by staff ID.' : 'Remove a filter to see more.',
          '<button class="btn btn--secondary" type="button" data-clear="*">Clear search and filters</button>' + (RO ? '' : '<a class="btn btn--primary" href="register.html">Register staff</a>'));
      } else {
        var allOn = shown.every(function (s) { return st.sel[s.id]; });
        var head = ['<input class="cb" type="checkbox" data-all aria-label="Select all on this page"' + (allOn ? ' checked' : '') + '>', 'Staff', 'Role and team', 'Core skill', 'Location', 'Status', '<span class="u-sr-only">Open</span>'];
        var body = shown.map(function (s) {
          var on = !!st.sel[s.id];
          var tags = (s.plwd && !HIDE_PLWD ? ' <span class="badge badge--neutral" title="Person living with disability">' + ic('accessibility', 'icon icon--xs') + 'PLWD</span>' : '') +
            (s.pip === 'Yes' ? ' <span class="badge badge--warning badge--no-icon" title="On a performance improvement plan">PIP</span>' : '');
          var person = '<div class="who"><span class="avatar avatar--sm">' + initials(s.name) + '</span><div class="who__text"><span class="row row--2"><a class="who__name" href="profile.html?id=' + s.id + '">' + esc(s.name) + '</a>' + tags + '</span><span class="who__meta mono">' + s.id + '</span></div></div>';
          return { cls: on ? 'table__row--selected' : '', cells: [
            '<input class="cb" type="checkbox" data-id="' + s.id + '" aria-label="Select ' + esc(s.name) + '"' + (on ? ' checked' : '') + '>', person,
            '<span class="who__name">' + esc(s.role) + '</span><span class="table__sub">' + esc(s.family) + ' · ' + esc(s.tl) + '</span>',
            '<span class="who__name">' + esc(s.core) + '</span><span class="table__sub">' + (s.secondary ? esc(s.secondary) : 'No secondary skill') + '</span>',
            '<span class="who__name">' + s.centre + '</span><span class="table__sub">' + s.mode + ' · ' + esc(s.town) + '</span>', status(s.status),
            '<a class="btn btn--ghost btn--icon-only btn--sm" href="profile.html?id=' + s.id + '" aria-label="Open ' + esc(s.name) + '">' + ic('chevron-right') + '</a>'] };
        });
        if (RO) {
          head = head.slice(1); body = body.map(function (r) { return { cls: '', cells: r.cells.slice(1) }; });
          html += '<div class="card--table">' + table(head, body, { fit: true, thCls: { 5: 'table__th--action' }, tdCls: { 1: 'table__td--wrap table__td--role', 2: 'table__td--wrap', 5: 'table__td--action' } }) + '</div>' + pager(st.page, PER, rows.length, 'data-page');
        } else
        html += '<div class="card--table">' + table(head, body, { fit: true, thCls: { 0: 'table__th--check', 6: 'table__th--action' }, tdCls: { 0: 'table__td--check', 2: 'table__td--wrap table__td--role', 3: 'table__td--wrap', 6: 'table__td--action' } }) + '</div>' + pager(st.page, PER, rows.length, 'data-page');
      }
      el.innerHTML = html;
      writeQuery(st, INV_KEYS.concat(['q']));
      syncBar();
    }
    function syncBar() {
      if (!bar) return;
      var n = Object.keys(st.sel).length;
      bar.querySelectorAll('[data-bulk-count]').forEach(function (e) { e.textContent = n; });
      bar.hidden = n === 0;
    }
    el.addEventListener('change', function (e) {
      var t = e.target;
      if (t.dataset.filter) { st[t.dataset.filter] = t.value; st.page = 1; render(); }
      else if (t.dataset.id) { if (t.checked) st.sel[t.dataset.id] = 1; else delete st.sel[t.dataset.id]; t.closest('tr').classList.toggle('table__row--selected', t.checked); syncBar(); }
      else if (t.hasAttribute('data-all')) { el.querySelectorAll('[data-id]').forEach(function (c) { c.checked = t.checked; if (t.checked) st.sel[c.dataset.id] = 1; else delete st.sel[c.dataset.id]; c.closest('tr').classList.toggle('table__row--selected', t.checked); }); syncBar(); }
    });
    var timer;
    el.addEventListener('input', function (e) {
      if (!e.target.hasAttribute('data-q')) return;
      clearTimeout(timer);
      timer = setTimeout(function () { st.q = e.target.value; st.page = 1; render(); var i = el.querySelector('[data-q]'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 200);
    });
    el.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-toggle')) { st.open = !st.open; render(); }
      else if (b.dataset.page) { st.page = +b.dataset.page; render(); }
      else if (b.dataset.clear) { if (b.dataset.clear === '*') { INV_KEYS.forEach(function (k) { st[k] = ''; }); st.q = ''; } else st[b.dataset.clear] = ''; st.page = 1; render(); }
    });
    if (bar) {
      var clear = bar.querySelector('[data-bulk-clear]');
      if (clear) clear.addEventListener('click', function (e) { e.preventDefault(); st.sel = {}; render(); });
    }
    document.querySelectorAll('[data-export="inventory"]').forEach(function (b) {
      b.addEventListener('click', function (e) {
        e.preventDefault();
        var rows = filtered();
        download('workforce-inventory-' + D.today + '.csv', toCsv(EXPORT_COLS.map(function (c) { return c[0]; }), rows.map(exportRow)));
        toast('Export ready', rows.length + ' staff exported to CSV with every column.');
      });
    });
    render();
  }

  // ================================================================== Dashboard
  var DASH_QUICK = ['family', 'centre'];
  var DASH_MORE = noPlwd(['area', 'role', 'generalRole', 'core', 'status', 'contract', 'mode', 'device', 'tl', 'unitLead', 'gender', 'plwd', 'pip', 'region']);
  var DASH_KEYS = DASH_QUICK.concat(DASH_MORE);
  var DASH_TABS = [['overview', 'Overview', 'dashboard.html'], ['segmentation', 'Segmentation', 'dashboard--segmentation.html'],
    ['skills', 'Skills & gaps', 'dashboard--skills.html'], ['movements', 'Movements', 'dashboard--movements.html'],
    ['org', 'Org & locations', 'dashboard--org.html'], ['devices', 'Devices & connectivity', 'dashboard--devices.html'],
    ['tls', 'Team leaders', 'dashboard--team-leaders.html'], ['uls', 'Unit leads', 'dashboard--unit-leads.html']];
  var MV_TYPE = function (m) {
    return { tl: 'Team leader change', mode: 'Work mode change', secondary: 'Secondary skill added', core: 'Core skill change', centre: 'Call centre transfer',
      contract: 'Contract conversion', join: 'New joiner', exit: 'Exit' }[m.field] || (m.field === 'pip' ? (m.to === 'Yes' ? 'PIP started' : 'PIP closed') : m.field === 'status' ? (m.to === 'Available' ? 'Returned to work' : m.to) : m.field);
  };
  var MV_GROUP = function (m) { return { tl: 'line', centre: 'line', status: 'leave', mode: 'skills', secondary: 'skills', core: 'skills', join: 'joiners', exit: 'joiners' }[m.field] || 'other'; };

  function dashboard(el, preset, tab) {
    var q = readQuery(), st = { open: !!preset.open, month: MONTHS[0], tlPage: 1 };
    var TABS = preset.tabs ? DASH_TABS.filter(function (t) { return preset.tabs.indexOf(t[0]) >= 0; }).map(function (t) { return [t[0], (preset.labels || {})[t[0]] || t[1], t[2]]; }) : DASH_TABS;
    DASH_KEYS.forEach(function (k) { st[k] = q[k] != null ? q[k] : (preset[k] || ''); });

    function render() {
      var all = population(st.month), P = all.filter(function (s) { return matches(s, st); });
      var n = DASH_MORE.filter(function (k) { return st[k]; }).length;
      var qs = writeQuery(st, DASH_KEYS);
      var keep = qs ? '?' + qs : '';
      var bar = '<div class="card__bar"><div class="toolbar">' +
        '<div style="width:240px">' + selectHtml('family', st.family, optionsFor('family', all)) + '</div>' +
        '<div style="width:200px">' + selectHtml('centre', st.centre, optionsFor('centre', all)) + '</div>' +
        '<button class="btn btn--secondary" type="button" data-toggle aria-expanded="' + st.open + '">' + ic('filter-lines') + (st.open ? 'Hide filters' : 'More filters') + (n ? '<span class="btn__count">' + n + '</span>' : '') + '</button>' +
        '<span class="grow"></span><span class="toolbar__count"><strong>' + P.length + '</strong> of ' + all.length + ' staff</span></div>' + chips(st, DASH_KEYS) + '</div>';
      if (st.open) bar += '<div class="filter-panel">' + DASH_MORE.map(function (k) { return field(FILTERS[k].label, selectHtml(k, st[k], optionsFor(k, all))); }).join('') +
        '<div class="filter-panel__foot"><button class="btn btn--ghost" type="button" data-clear="*">Reset</button><button class="btn btn--primary" type="button" data-toggle>Done</button></div></div>';
      var tabs = '<nav class="tabs" aria-label="Sections">' + TABS.map(function (t) {
        return '<a class="tabs__tab' + (t[0] === tab ? ' tabs__tab--active' : '') + '" href="' + t[2] + keep + '"' + (t[0] === tab ? ' aria-current="page"' : '') + '>' + t[1] + '</a>';
      }).join('') + '</nav>';
      el.innerHTML = '<section class="card" aria-label="Filters">' + bar + '</section>' + kpis(P, st, keep) + tabs + (P.length ? TAB[tab](P, st, all) : card('No staff in this selection', empty('filter-lines', 'No staff match these filters', 'Remove a filter to see more.', '<button class="btn btn--secondary" type="button" data-clear="*">Clear filters</button>'), { flush: true }));
      document.querySelectorAll('.page-header [data-keep-filters]').forEach(function (a) { a.href = a.getAttribute('data-keep-filters') + keep; });
    }
    el.addEventListener('change', function (e) {
      var t = e.target;
      if (!t.dataset.filter) return;
      st[t.dataset.filter] = t.value;
      st.tlPage = 1; render();
    });
    el.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-toggle')) { st.open = !st.open; render(); }
      else if (b.dataset.clear) { if (b.dataset.clear === '*') DASH_KEYS.forEach(function (k) { st[k] = ''; }); else st[b.dataset.clear] = ''; render(); }
      else if (b.dataset.tlpage) { st.tlPage = +b.dataset.tlpage; render(); }
    });
    render();
  }
  function inPeriod(m, ym) { var a = monthStart(ym), b = monthEnd(ym); return m.date >= a && m.date <= b; }
  var since30 = new Date(Date.parse(D.today) - 30 * 864e5).toISOString().slice(0, 10);
  function kpis(P, st, keep) {
    var f = P.filter(function (s) { return s.gender === 'F'; }).length, avail = P.filter(function (s) { return s.status === 'Available'; }).length;
    var ids = {}; P.forEach(function (s) { ids[s.id] = 1; });
    var mv = D.movements.filter(function (m) { return m.date > since30 && m.date <= D.today; });
    var joins = mv.filter(function (m) { return m.field === 'join' && ids[m.id]; }).length;
    var exits = mv.filter(function (m) { return m.field === 'exit' && matches(BYID[m.id], st); }).length;
    var pip = P.filter(function (s) { return s.pip === 'Yes'; }).length;
    var pipNew = mv.filter(function (m) { return m.field === 'pip' && m.to === 'Yes' && ids[m.id]; }).length;
    var pipEnd = mv.filter(function (m) { return m.field === 'pip' && m.to === 'No' && ids[m.id]; }).length;
    var tls = P.filter(function (s) { return s.generalRole === 'Team Leader'; }).length, agents = P.filter(function (s) { return s.generalRole === 'Agent'; }).length;
    var reasons = countBy(P.filter(function (s) { return s.status !== 'Available'; }), 'status'), top = Object.keys(reasons).sort(function (a, b) { return reasons[b] - reasons[a]; })[0];
    var inv = function (extra) { var p = new URLSearchParams(keep.slice(1)); for (var k in extra) p.set(k, extra[k]); var s = p.toString(); return 'inventory.html' + (s ? '?' + s : ''); };
    return '<div class="kpi-grid">' +
      kpi('Headcount', P.length, '<strong>' + f + '</strong> female · <strong>' + (P.length - f) + '</strong> male', inv({})) +
      kpi('Available', avail, pct(avail, P.length) + '%', inv({ status: 'Available' })) +
      kpi('Unavailable', P.length - avail, top ? esc(top) + ': ' + reasons[top] : 'None', inv({ status: 'unavailable' })) +
      kpi('New joiners', joins, 'Last 30 days · ' + exits + ' left', 'dashboard--movements.html' + keep) +
      kpi('On PIP', pip, pipNew + ' new · ' + pipEnd + ' closed in 30 days', inv({ pip: 'Yes' })) +
      kpi('Team leaders', tls, tls ? Math.round(agents / tls) + ' agents each on average' : '', 'dashboard--team-leaders.html' + keep) +
      '</div>';
  }
  var TAB = {};
  TAB.overview = function (P, st) {
    var byC = D.centres.map(function (c) { var r = P.filter(function (s) { return s.centre === c; }), a = r.filter(function (s) { return s.status === 'Available'; }).length; return [c, a, r.length - a]; });
    var stc = countBy(P, 'status'), statusItems = ['Available'].concat(UNAV).filter(function (s) { return stc[s]; }).map(function (s) { return [s, stc[s]]; });
    var day = monthEnd(st.month), soon = new Date(day); soon.setUTCDate(soon.getUTCDate() + 14); soon = soon.toISOString().slice(0, 10);
    var ids = {}; P.forEach(function (s) { ids[s.id] = s; });
    var returning = D.movements.filter(function (m) { return ids[m.id] && m.field === 'status' && m.end && m.end > day && m.end <= soon && ids[m.id].status !== 'Available'; });
    var tlLoad = countBy(P.filter(function (s) { return s.generalRole === 'Agent'; }), 'tl'), over = Object.keys(tlLoad).filter(function (t) { return tlLoad[t] > 15; });
    var pip = P.filter(function (s) { return s.pip === 'Yes'; }).length;
    var newNoSec = P.filter(function (s) { return s.start >= D.historyStart && !s.secondary; }).length;
    var gaps = gapRows(P, st).filter(function (g) { return g.gap > 0; });
    var att = [
      SCOPE ? ['inbox', SCOPE.pending + ' proposals waiting for WFM Admin', 'Nothing changes until WFM Admin approves', REQ_PAGE, 'View']
        : ['inbox', '3 changes waiting for approval', 'Oldest from yesterday, 16:30', REQ_PAGE, 'View'],
      ['award', gaps.length + ' skills short of staff', gaps.slice(0, 3).map(function (g) { return g.skill + ' (' + g.gap + ')'; }).join(', ') || 'Every skill is covered', 'dashboard--skills.html', 'Review'],
      ['clock', returning.length + ' staff back within 14 days', returning.slice(0, 2).map(function (m) { return ids[m.id].name + ' (' + fmtDate(m.end) + ')'; }).join(', ') || 'Nobody due back', 'movements.html?tab=leave', 'View'],
      ['users', over.length + ' team leaders over 15 agents', over.slice(0, 2).join(', ') || 'Every team is within 15', 'dashboard--team-leaders.html', 'Review'],
      ['alert-triangle', pip + ' staff on PIP', 'Check progress with team leaders', 'inventory.html?pip=Yes', 'Review'],
      ['user', newNoSec + ' new joiners without a secondary skill', 'Joined since June', 'inventory.html?secondary=none', 'Review']];
    var list = '<ul class="list">' + att.map(function (a) {
      return '<li class="list-item"><div class="who"><span class="notif__icon notif__icon--slot" style="width:36px;height:36px">' + ic(a[0], 'icon icon--sm') + '</span><div class="list-item__main"><span class="list-item__title">' + esc(a[1]) + '</span><span class="list-item__meta">' + esc(a[2]) + '</span></div></div><span></span><a class="btn btn--secondary btn--sm list-item__action" href="' + a[3] + '">' + a[4] + '</a></li>';
    }).join('') + '</ul>';
    var mode = D.centres.map(function (c) { var r = P.filter(function (s) { return s.centre === c; }); return [c, r.filter(function (s) { return s.mode === 'WFO'; }).length, r.filter(function (s) { return s.mode === 'WFH'; }).length]; });
    return '<div class="grid-dash">' + card('Availability by call centre', stacked(byC, ['Available', 'Unavailable']), { cls: 'span-7' }) +
      card('Workforce status', bars(statusItems, P.length), { cls: 'span-5' }) +
      card('Needs your attention', list, { flush: true, cls: 'span-7' }) +
      card('Work mode by call centre', stacked(mode, ['Office (WFO)', 'Home (WFH)']), { cls: 'span-5' }) + '</div>';
  };
  function matrix(P, rowKey, rowVals, colKey, colVals, opts) {
    opts = opts || {};
    var rows = rowVals.map(function (r) {
      var sub = P.filter(function (s) { return (typeof rowKey === 'function' ? rowKey(s) : s[rowKey]) === r; });
      var cells = colVals.map(function (c) { return sub.filter(function (s) { return (typeof colKey === 'function' ? colKey(s) : s[colKey]) === c; }).length; });
      return [r].concat(cells).concat([sub.length]);
    }).filter(function (r) { return !opts.hideZero || r[r.length - 1]; });
    var tot = colVals.map(function (c, i) { return rows.reduce(function (a, r) { return a + r[i + 1]; }, 0); });
    return { rows: rows, foot: ['Total'].concat(tot).concat([tot.reduce(function (a, b) { return a + b; }, 0)]) };
  }
  function matrixTable(head, m) {
    var num = {}; for (var i = 1; i < head.length; i++) num[i] = 1;
    return table(head, m.rows.map(function (r) { return r.map(function (v, i) { return i ? String(v) : '<span class="who__name">' + esc(v) + '</span>'; }); }), { num: num, foot: m.foot.map(String), fit: true });
  }
  TAB.segmentation = function (P) {
    var fam = countBy(P, 'family'), area = countBy(P, 'area'), gr = countBy(P, 'generalRole');
    var f = P.filter(function (s) { return s.gender === 'F'; }).length, ftc = P.filter(function (s) { return s.contract === 'FTC'; }).length;
    var roles = sortStr(uniq(P.map(function (s) { return s.role; })));
    var famT = D.families.filter(function (x) { return fam[x]; }).map(function (x) {
      var r = P.filter(function (s) { return s.family === x; });
      var c = function (fn) { return r.filter(fn).length; };
      return ['<span class="who__name">' + esc(x) + '</span>', c(function (s) { return s.gender === 'F' && s.contract === 'FTE'; }), c(function (s) { return s.gender === 'F' && s.contract === 'FTC'; }),
        c(function (s) { return s.gender === 'M' && s.contract === 'FTE'; }), c(function (s) { return s.gender === 'M' && s.contract === 'FTC'; }), r.length].map(String);
    });
    var sum = function (i) { return famT.reduce(function (a, r) { return a + +r[i]; }, 0); };
    return '<div class="grid-dash">' +
      card('Headcount by family', bars(Object.keys(fam).sort(function (a, b) { return fam[b] - fam[a]; }).map(function (k) { return [k, fam[k]]; }), P.length), { cls: 'span-6' }) +
      card('Headcount by functional area', bars(Object.keys(area).sort(function (a, b) { return area[b] - area[a]; }).map(function (k) { return [k, area[k]]; }), P.length), { cls: 'span-6' }) +
      card('Staff in every role per call centre', '<div class="card--table">' + matrixTable(['Role'].concat(D.centres).concat(['Total']), matrix(P, 'role', roles, 'centre', D.centres)) + '</div>', { flush: true, cls: 'span-12' }) +
      card('Headcount by general role', cols(['Agent', 'Team Leader', 'Support', 'Management'].map(function (k) { return [k, gr[k] || 0]; })), { cls: 'span-4' }) +
      card('Gender', donut(f, P.length - f, 'staff', 'Female', 'Male'), { cls: 'span-4' }) +
      card('Contract type', donut(P.length - ftc, ftc, 'staff', 'FTE (full term)', 'FTC (fixed term)'), { cls: 'span-4' }) +
      card('Family by gender and contract', '<div class="card--table">' + table(['Family', 'Female FTE', 'Female FTC', 'Male FTE', 'Male FTC', 'Total'], famT, { num: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 }, fit: true, foot: ['Total', sum(1), sum(2), sum(3), sum(4), sum(5)].map(String) }) + '</div>', { flush: true, cls: 'span-12' }) +
      '</div>';
  };
  function skillRows(P) {
    var skills = sortStr(uniq(P.map(function (s) { return s.core; })));
    return skills.map(function (k) {
      var r = P.filter(function (s) { return s.core === k; }), a = r.filter(function (s) { return s.status === 'Available'; }).length;
      return { skill: k, total: r.length, avail: a, rows: r };
    }).sort(function (x, y) { return y.total - x.total; });
  }
  // Agents needed per core skill (D.required, per call centre) against agents available today.
  // Other filters scale the requirement by the share of that skill's agents still in the selection.
  function gapRows(P, st) {
    var today = population(MONTHS[0]), out = [];
    Object.keys(D.required).forEach(function (k) {
      var need = 0;
      D.centres.forEach(function (c) { if (!st.centre || st.centre === c) need += D.required[k][c] || 0; });
      var scope = today.filter(function (s) { return s.core === k && s.role === 'Customer Experience Executive' && (!st.centre || s.centre === st.centre); });
      var mine = P.filter(function (s) { return s.core === k && s.role === 'Customer Experience Executive'; });
      if (!mine.length || !need) return;
      if (mine.length < scope.length) need = Math.round(need * mine.length / scope.length);
      var av = mine.filter(function (s) { return s.status === 'Available'; }).length;
      out.push({ skill: k, need: need, total: mine.length, avail: av, gap: Math.max(0, need - av), family: uniq(mine.map(function (s) { return s.family; })).join(', ') });
    });
    return out.sort(function (a, b) { return b.gap - a.gap || b.need - a.need; });
  }
  function gapBadge(g) { return g.gap >= 3 ? badge('error', g.gap + ' short', 'alert-triangle') : g.gap ? badge('warning', g.gap + ' short', 'alert-circle') : badge('success', 'Covered', 'check'); }
  TAB.skills = function (P, st) {
    var gaps = gapRows(P, st), sk = skillRows(P);
    var gapT = table(['Core skill', 'Required', 'Available', 'Coverage', 'Gap', '<span class="u-sr-only">Action</span>'], gaps.map(function (g) {
      var href = 'dashboard--skills-find.html?skill=' + encodeURIComponent(g.skill) + (st.centre ? '&centre=' + st.centre : '');
      return ['<span class="who__name">' + esc(g.skill) + '</span><span class="table__sub">' + esc(g.family) + '</span>', String(g.need), String(g.avail), meter(g.avail, g.need, 90), gapBadge(g),
        g.gap ? '<a class="btn btn--link btn--sm" href="' + href + '">Find staff</a>' : ''];
    }), { num: { 1: 1, 2: 1 }, fit: true, thCls: { 5: 'table__th--action' }, tdCls: { 3: 'table__td--meter', 5: 'table__td--action' } });
    var short = gaps.filter(function (g) { return g.gap; });
    var avT = table(['Core skill', 'Headcount', 'Available', 'Unavailable', 'Availability'], sk.map(function (k) {
      return ['<span class="who__name">' + esc(k.skill) + '</span>', String(k.total), String(k.avail), String(k.total - k.avail), meter(k.avail, k.total, 85)];
    }), { num: { 1: 1, 2: 1, 3: 1 }, fit: true, tdCls: { 4: 'table__td--meter' } });
    var reasons = UNAV.filter(function (r) { return P.some(function (s) { return s.status === r; }); });
    var un = matrix(P.filter(function (s) { return s.status !== 'Available'; }), 'core', sk.map(function (k) { return k.skill; }), 'status', reasons, { hideZero: true });
    var sec = countBy(P.filter(function (s) { return s.secondary; }), 'secondary');
    var withSec = P.filter(function (s) { return s.secondary; }).length;
    return '<div class="grid-dash">' +
      card('Skill gaps', gaps.length ? '<div class="card--table">' + gapT + '</div>' : empty('award', 'No agent skills in this selection', 'Change the filters.'),
        { sub: short.length ? short.length + ' skills short · ' + short.reduce(function (a, g) { return a + g.gap; }, 0) + ' agents needed' : 'Every skill is covered', flush: true, cls: 'span-12',
          actions: '<a class="btn btn--secondary btn--sm" href="reports.html?r=availability">' + ic('download') + 'Export</a>' }) +
      card('Availability per core skill', '<div class="card--table">' + avT + '</div>', { sub: 'Below 85% is highlighted', flush: true, cls: 'span-12' }) +
      card('Unavailable by reason', un.rows.length ? '<div class="card--table">' + matrixTable(['Core skill'].concat(reasons).concat(['Total']), un) + '</div>' : empty('check-circle', 'Everyone is available', ''), { flush: true, cls: 'span-12' }) +
      card('Staff by core skill', bars(sk.map(function (k) { return [k.skill, k.total]; }), P.length), { cls: 'span-6' }) +
      '<div class="span-6 stack stack--6">' + card('Skill depth', donut(withSec, P.length - withSec, 'staff', 'Core and secondary skill', 'Core skill only')) +
      card('Top secondary skills', bars(Object.keys(sec).sort(function (a, b) { return sec[b] - sec[a]; }).slice(0, 8).map(function (k) { return [k, sec[k]]; }), withSec)) + '</div>' +
      '</div>';
  };
  function mvTable(list, link) {
    return table(['Staff', 'Change', 'From → to', 'Effective', 'Ends', 'Approved by'], list.map(function (m) {
      var s = BYID[m.id];
      var to = m.field === 'pip' ? (m.to === 'Yes' ? 'On PIP' : 'Off PIP') : m.to, frm = m.field === 'pip' ? (m.frm === 'Yes' ? 'On PIP' : 'Off PIP') : m.frm;
      var change = m.field === 'join' ? '<span class="who__meta">Joined as ' + esc(m.to) + '</span>' : m.field === 'exit' ? '<span class="who__meta">' + esc(m.reason) + '</span>' :
        '<span class="diff"><span class="diff__before">' + esc(frm || 'None') + '</span>' + ic('arrow-right') + '<span class="diff__after">' + esc(to || 'None') + '</span></span>';
      var kind = m.field === 'status' && m.to !== 'Available' ? badge('warning', MV_TYPE(m), 'clock') : m.field === 'exit' ? badge('neutral', 'Exit', 'x') : m.field === 'join' ? badge('success', 'New joiner', 'users-plus') : badge('neutral', MV_TYPE(m));
      return [who(s, s.id + ' · ' + s.centre, link === false ? false : null), kind, change, fmtDate(m.date), m.end ? fmtDate(m.end) : '—', esc(m.by)];
    }), { fit: true, tdCls: { 2: 'table__td--wrap' } });
  }
  function mvState(m) {
    if (m.field === 'status' && m.to !== 'Available' && m.end) return m.end >= D.today ? (m.end <= daysAhead(30) ? 'Ending soon' : 'Active') : 'Ended';
    return 'Applied';
  }
  function daysAhead(n) { return new Date(Date.parse(D.today) + n * 864e5).toISOString().slice(0, 10); }
  TAB.movements = function (P, st) {
    var ids = {}; P.forEach(function (s) { ids[s.id] = 1; });
    var mv = D.movements.filter(function (m) { return ids[m.id] || (m.field === 'exit' && matches(BYID[m.id], st)); });
    var away = mv.filter(function (m) { return m.field === 'status' && m.to !== 'Available' && m.end && m.end >= D.today && BYID[m.id].status === m.to; });
    var ending = away.filter(function (m) { return m.end <= daysAhead(30); }).sort(function (a, b) { return a.end < b.end ? -1 : 1; });
    var year = mv.filter(function (m) { return m.date >= '2026-01-01'; });
    var rows = mv.slice(0, 10).map(function (m) {
      var s = BYID[m.id], stt = mvState(m);
      var to = m.field === 'pip' ? (m.to === 'Yes' ? 'On PIP' : 'Off PIP') : m.to, frm = m.field === 'pip' ? (m.frm === 'Yes' ? 'On PIP' : 'Off PIP') : m.frm;
      var change = m.field === 'join' ? '<span class="who__meta">Joined as ' + esc(m.to) + '</span>' : m.field === 'exit' ? '<span class="who__meta">' + esc(m.reason) + '</span>' :
        '<span class="diff"><span class="diff__before">' + esc(frm || 'None') + '</span>' + ic('arrow-right') + '<span class="diff__after">' + esc(to || 'None') + '</span></span>';
      var kind = m.field === 'status' && m.to !== 'Available' ? badge('brand', MV_TYPE(m), 'swap') : badge('neutral', MV_TYPE(m));
      return [who(s, s.id + ' · ' + esc(s.family)), kind, change, fmtDate(m.date), m.end ? fmtDate(m.end) : 'Permanent',
        stt === 'Ending soon' ? badge('warning', stt, 'clock') : stt === 'Active' ? badge('brand', stt, 'swap') : stt === 'Ended' ? badge('neutral', stt) : badge('success', stt, 'check')];
    });
    return '<div class="kpi-grid kpi-grid--4">' +
      kpi('Away now', away.length, 'On leave or secondment', 'movements.html?tab=leave') +
      kpi('Ending in 30 days', ending.length, ending.length ? esc(BYID[ending[0].id].name.split(' ')[0]) + ' returns ' + fmtDate(ending[0].end).slice(0, 6) : 'Nobody due back', 'movements.html?tab=leave') +
      kpi('Movements this year', year.length, 'Leave, team and skill changes', 'movements.html') +
      (SCOPE ? kpi('Your proposals waiting', SCOPE.pending, 'With WFM Admin', REQ_PAGE) : kpi('Waiting for approval', 3, 'Submitted by WFM', REQ_PAGE)) + '</div>' +
      card('Recent movements', rows.length ? '<div class="card--table">' + table(['Staff', 'Type', 'Change', 'Effective', 'Ends', 'Status'], rows, { fit: true, tdCls: { 2: 'table__td--wrap' } }) + '</div>' : empty('swap', 'No movements', 'Change the filters.'),
        { sub: 'Newest first', flush: true, actions: '<a class="btn btn--secondary btn--sm" href="movements.html">View all</a>' });
  };
  TAB.org = function (P) {
    var bps = D.bpLeads.map(function (b) { return b.name; });
    var tlBy = {}; D.tls.forEach(function (t) { tlBy[t.name] = t; });
    var branch = bps.map(function (bp) {
      var fams = D.families.filter(function (f) { return P.some(function (s) { return s.family === f && s.bpLead === bp; }); });
      if (!fams.length) return '';
      var nodes = fams.map(function (f) {
        var r = P.filter(function (s) { return s.family === f && s.bpLead === bp; }), tl = r.filter(function (s) { return s.generalRole === 'Team Leader'; }).length;
        var ag = r.filter(function (s) { return s.generalRole === 'Agent'; }).length;
        return '<div class="org__node"><div class="org__node-head"><span class="org__area">' + esc(f) + '</span>' + badge('neutral', r.length + ' staff') + '</div>' +
          '<span class="who__meta">' + (function (L) { return (L.length > 1 ? 'Unit leads: ' : 'Unit lead: ') + esc(L.join(', ')); })(uniq(D.unitLeads.filter(function (u) { return u.unit === f && u.bp === bp; }).map(function (u) { return u.name; }))) + '</span><span class="who__meta">' + (tl ? tl + (tl === 1 ? ' team leader · ' : ' team leaders · ') + ag + ' agents' : r.length + ' specialists, no agent teams') + '</span></div>';
      }).join('');
      var bpS = P.filter(function (s) { return s.bpLead === bp; }).length, bpR = D.bpLeads.filter(function (b) { return b.name === bp; })[0].role;
      return '<div class="org__branch"><div class="org__bp"><span class="avatar avatar--sm">' + initials(bp) + '</span><div class="who__text"><span class="who__name">' + esc(bp) + '</span><span class="who__meta">' + esc(bpR) + ' · ' + bpS + ' staff</span></div></div><div class="org__grid">' + nodes + '</div></div>';
    }).join('');
    var tree = '<div class="org"><div class="org__root"><span class="avatar">' + initials(D.head) + '</span><div class="who__text"><span class="who__name">' + esc(D.head) + '</span><span class="who__meta">Care Operations Lead · ' + P.length + ' staff</span></div></div>' + branch + '</div>';
    var centres = D.centres.filter(function (c) { return P.some(function (s) { return s.centre === c; }); }).map(function (c) {
      var r = P.filter(function (s) { return s.centre === c; }), tls = D.tls.filter(function (t) { return t.station === c; });
      var ops = uniq(tls.map(function (t) { return t.opsManager; }));
      var wfh = r.filter(function (s) { return s.mode === 'WFH'; }).length;
      return [c, String(r.length), String(r.filter(function (s) { return s.generalRole === 'Agent'; }).length), String(tls.length), esc(ops.join(', ')), String(r.length - wfh), String(wfh)];
    });
    var cT = table(['Call centre', 'Headcount', 'Agents', 'Team leaders', 'Unit leads', 'WFO', 'WFH'], centres.map(function (r) { r[0] = '<span class="who__name">' + r[0] + '</span>'; return r; }),
      { num: { 1: 1, 2: 1, 3: 1, 5: 1, 6: 1 }, fit: true, tdCls: { 4: 'table__td--wrap' } });
    var loc = matrix(P, 'generalRole', ['Agent', 'Team Leader', 'Support', 'Management'], 'centre', D.centres);
    var reg = countBy(P, 'region'), town = countBy(P, 'town');
    return card('Reporting structure', tree, { sub: 'Care Operations Lead → BP lead → Unit lead → Team leader → Staff' }) +
      card('Call centres', '<div class="card--table">' + cT + '</div>', { flush: true }) +
      card('Staff by role group', '<div class="card--table">' + matrixTable(['Role group'].concat(D.centres).concat(['Total']), loc) + '</div>', { flush: true }) +
      '<div class="grid-dash">' + card('Headcount by region', bars(Object.keys(reg).sort(function (a, b) { return reg[b] - reg[a]; }).map(function (k) { return [k, reg[k]]; }), P.length), { cls: 'span-6' }) +
      card('Top towns', bars(Object.keys(town).sort(function (a, b) { return town[b] - town[a]; }).slice(0, 8).map(function (k) { return [k, town[k]]; }), P.length), { cls: 'span-6' }) + '</div>';
  };
  TAB.devices = function (P) {
    var H = P.filter(function (s) { return s.mode === 'WFH'; });
    var lap = H.filter(function (s) { return s.device === 'Laptop'; }).length;
    var net = D.connections.map(function (c) { return [c, H.filter(function (s) { return s.conn === c; }).length]; });
    var dev = matrix(H, 'device', D.devices, 'centre', D.centres), con = matrix(H, 'conn', D.connections, 'centre', D.centres);
    var pl = P.filter(function (s) { return s.plwd; });
    var plT = table(['Staff', 'Call centre', 'Work mode', 'Accommodation and equipment'], pl.map(function (s) {
      return [who(s, s.id + ' · ' + esc(s.role)), s.centre, s.mode, esc(s.comments || 'None recorded')];
    }), { fit: true, tdCls: { 3: 'table__td--wrap' } });
    return '<div class="grid-dash">' + card('Devices for WFH staff', donut(lap, H.length - lap, 'WFH staff', 'Laptop', 'VDI (virtual desktop)'), { sub: H.length + ' of ' + P.length + ' staff', cls: 'span-5' }) +
      card('Internet connections for WFH staff', bars(net, H.length) + '', { cls: 'span-7' }) +
      card('WFH devices by call centre', '<div class="card--table">' + matrixTable(['Device'].concat(D.centres).concat(['Total']), dev) + '</div>', { flush: true, cls: 'span-6' }) +
      card('WFH connections by call centre', '<div class="card--table">' + matrixTable(['Connection'].concat(D.centres).concat(['Total']), con) + '</div>', { flush: true, cls: 'span-6' }) +
      card('Accessibility and special equipment', pl.length ? '<div class="card--table">' + plT + '</div>' : empty('accessibility', 'No PLWD staff in this selection', 'Change the filters to see accommodation records.'), { sub: pl.length + ' staff · WFM and Admin only', flush: true, cls: 'span-12' }) + '</div>';
  };
  function tlRows(P, st) {
    var agents = P.filter(function (s) { return s.generalRole === 'Agent'; });
    var load = countBy(agents, 'tl');
    var inPop = {}; P.forEach(function (s) { inPop[s.name] = 1; });
    return D.tls.filter(function (t) {
      if (SCOPE && !load[t.name]) return false;
      if (st.centre && t.station !== st.centre) return false;
      if (st.family && BYID[t.id] && BYID[t.id].family !== st.family) return false;
      if (st.tl && t.name !== st.tl) return false;
      if (st.gender && t.gender !== st.gender) return false;
      return true;
    }).map(function (t) { return { t: t, agents: load[t.name] || 0 }; });
  }
  TAB.tls = function (P, st) {
    var rows = tlRows(P, st), PER = 12, pages = Math.max(1, Math.ceil(rows.length / PER));
    if (st.tlPage > pages) st.tlPage = pages;
    var total = rows.reduce(function (a, r) { return a + r.agents; }, 0), over = rows.filter(function (r) { return r.agents > 15; }).length;
    var f = rows.filter(function (r) { return r.t.gender === 'F'; }).length;
    var seg = countBy(rows, function (r) { return r.t.segment; }), sta = D.centres.map(function (c) { return [c, rows.filter(function (r) { return r.t.station === c; }).length]; });
    var t = table(['Station', 'Name', 'Segment', 'Number of agents', 'Unit lead', 'Gender'], rows.slice((st.tlPage - 1) * PER, st.tlPage * PER).map(function (r) {
      var s = BYID[r.t.id] || { name: r.t.name, id: '' };
      return [r.t.station, who(s, s.id + ' · ' + r.t.station), esc(r.t.segment), meter(r.agents, 15) + (r.agents > 15 ? ' ' + badge('warning', 'Over 15', 'alert-triangle') : ''), esc(r.t.opsManager), GENDER[r.t.gender]];
    }), { fit: true, tdCls: { 3: 'table__td--meter' } });
    return '<div class="kpi-grid kpi-grid--4">' + kpi('Team leaders', rows.length, f + ' female · ' + (rows.length - f) + ' male') +
      kpi('Agents', total, 'In these teams') + kpi('Average team size', rows.length ? Math.round(total / rows.length) : 0, 'Agents per team') +
      kpi('Above 15 agents', over, over ? 'Consider a reshuffle' : 'Every team is within 15', 'inventory.html') + '</div>' +
      card('Team leaders', rows.length ? '<div class="card--table">' + t + '</div>' + pager(st.tlPage, PER, rows.length, 'data-tlpage') : empty('users', 'No team leaders in this selection', 'Change the call centre or family filter.'),
        { flush: true, actions: '<a class="btn btn--secondary btn--sm" href="reports.html?r=tls">' + ic('download') + 'Export</a>' }) +
      '<div class="grid-dash">' + card('Team leaders by segment', bars(Object.keys(seg).sort(function (a, b) { return seg[b] - seg[a]; }).map(function (k) { return [k, seg[k]]; }), rows.length), { cls: 'span-6' }) +
      card('Agents per team leader', bars(rows.slice().sort(function (a, b) { return b.agents - a.agents; }).slice(0, 10).map(function (r) { return [r.t.name, r.agents]; })), { sub: 'Ten largest', cls: 'span-6' }) +
      card('Team leaders by station', cols(sta), { cls: 'span-6' }) + card('Team leader gender', donut(f, rows.length - f, 'team leaders', 'Female', 'Male'), { cls: 'span-6' }) + '</div>';
  };

  TAB.uls = function (P, st) {
    var html = ulsTab(P, st);
    // Leads call units chapters and unit leads chapter leads
    return SCOPE ? html.replace(/Unit leads/g, 'Chapter leads').replace(/Unit lead/g, 'Chapter lead').replace(/unit leads/g, 'chapter leads').replace(/unit lead/g, 'chapter lead')
      .replace(/Units covered/g, 'Chapters covered').replace(/Every unit has a lead/g, 'Every chapter has a lead').replace(/Some units have no lead/g, 'Chapters in this tribe').replace(/>Unit</g, '>Chapter<').replace(/Staff by unit/g, 'Staff by chapter') : html;
  };
  function ulsTab(P, st) {
    var rows = D.unitLeads.map(function (u) {
      var r = P.filter(function (s) { return s.unitLead === u.name && s.name !== u.name; });
      return { u: u, staff: r.length, tls: r.filter(function (s) { return s.generalRole === 'Team Leader'; }).length,
        agents: r.filter(function (s) { return s.generalRole === 'Agent'; }).length, centres: uniq(r.map(function (s) { return s.centre; })) };
    }).filter(function (x) {
      if (st.family && x.u.unit !== st.family) return false;
      if (st.unitLead && x.u.name !== st.unitLead) return false;
      if (st.gender && x.u.gender !== st.gender) return false;
      if (SCOPE) return x.staff > 0;
      return x.staff > 0 || (!st.centre || x.u.centre === st.centre);
    });
    var units = uniq(rows.map(function (x) { return x.u.unit; }));
    var total = rows.reduce(function (a, x) { return a + x.staff; }, 0), f = rows.filter(function (x) { return x.u.gender === 'F'; }).length;
    var t = table(['Unit', 'Unit lead', 'BP lead', 'Team leaders', 'Agents', 'Staff', 'Call centres'], rows.map(function (x) {
      var s = BYID[x.u.id];
      return ['<span class="who__name">' + esc(x.u.unit) + '</span>' + (x.u.scope ? '<span class="table__sub">' + esc(x.u.scope) + '</span>' : ''),
        who(s, esc(x.u.role)), esc(x.u.bp), String(x.tls), String(x.agents), String(x.staff), x.centres.join(', ') || '—'];
    }), { num: { 3: 1, 4: 1, 5: 1 }, fit: true, tdCls: { 1: 'table__td--wrap' } });
    var byUnit = D.units.map(function (n) { return [n, P.filter(function (s) { return s.family === n; }).length]; }).filter(function (x) { return x[1]; });
    var byBp = countBy(rows, function (x) { return x.u.bp; });
    return '<div class="kpi-grid kpi-grid--4">' + kpi('Unit leads', rows.length, f + ' female · ' + (rows.length - f) + ' male') +
      kpi('Units covered', units.length + ' of ' + D.units.length, units.length === D.units.length ? 'Every unit has a lead' : 'Some units have no lead') +
      kpi('Staff', total, 'Reporting to these unit leads') + kpi('Average per lead', rows.length ? Math.round(total / rows.length) : 0, 'Staff per unit lead') + '</div>' +
      card('Unit leads', rows.length ? '<div class="card--table">' + t + '</div>' : empty('users', 'No unit leads in this selection', 'Change the filters.'),
        { flush: true, actions: '<a class="btn btn--secondary btn--sm" href="reports.html?r=org">' + ic('download') + 'Export</a>' }) +
      '<div class="grid-dash">' + card('Staff by unit', bars(byUnit.sort(function (a, b) { return b[1] - a[1]; }), P.length), { cls: 'span-6' }) +
      card('Unit leads per BP lead', bars(Object.keys(byBp).sort(function (a, b) { return byBp[b] - byBp[a]; }).map(function (k) { return [k, byBp[k]]; })), { cls: 'span-6' }) +
      card('Unit leads by call centre', cols(D.centres.map(function (c) { return [c, rows.filter(function (x) { return x.u.centre === c; }).length]; })), { cls: 'span-6' }) +
      card('Unit lead gender', donut(f, rows.length - f, 'unit leads', 'Female', 'Male'), { cls: 'span-6' }) + '</div>';
  }

  // ================================================================== Reports
  var REPORTS = [
    ['roles', 'Staff by role and call centre', 'Every role, per call centre (Summaries)', 'users'],
    ['availability', 'Availability by core skill', 'Available and unavailable staff per core skill', 'check-circle'],
    ['unavailable', 'Unavailable staff by reason', 'Per core skill: maternity, annual leave, secondment and more', 'clock'],
    ['devices', 'WFH devices and connections', 'Laptop, VDI and internet connections for WFH staff', 'laptop'],
    ['family', 'Family by gender and contract', 'FTE and FTC split by gender for each family', 'layers'],
    ['tls', "Team leader roster (TL's Data)", 'Station, segment, agents, ops manager, gender', 'org'],
    ['org', 'Organisation summary', 'Unit leads, BP leads, families and call centres', 'map-pin'],
    ['movements', 'Movement history', 'Every change in the period, with approver', 'history'],
    ['joiners', 'New joiners and exits', 'Who joined and who left, per month', 'users-plus'],
    ['pip', 'PIP and PLWD register', 'Staff on a PIP and staff with accommodations', 'shield'],
    ['tenure', 'Tenure distribution', 'Length of service per call centre', 'chart'],
    ['full', 'Customer Experience (full staff list)', 'Every column of the Customer Experience sheet', 'file-text']
  ];
  function reportData(key, P, st) {
    var sum = function (rows, i) { return rows.reduce(function (a, r) { return a + (+r[i] || 0); }, 0); };
    var withTotal = function (head, rows) { var f = head.map(function (h, i) { return i === 0 ? 'Total' : sum(rows, i); }); return { head: head, rows: rows, foot: f, num: head.map(function (h, i) { return i > 0; }) }; };
    var M = function (rowKey, rowVals, colKey, colVals, first) { var m = matrix(P, rowKey, rowVals, colKey, colVals, { hideZero: true }); return { head: [first].concat(colVals).concat(['Total']), rows: m.rows, foot: m.foot, num: [false].concat(colVals.map(function () { return true; })).concat([true]) }; };
    if (key === 'roles') return M('role', D.roles, 'centre', D.centres, 'Role');
    if (key === 'availability') return withTotal(['Core skill', 'Headcount', 'Available', 'Unavailable', '% available'], skillRows(P).map(function (k) { return [k.skill, k.total, k.avail, k.total - k.avail]; })).rows ? (function () {
      var r = withTotal(['Core skill', 'Headcount', 'Available', 'Unavailable', '% available'], skillRows(P).map(function (k) { return [k.skill, k.total, k.avail, k.total - k.avail, pct(k.avail, k.total) + '%']; }));
      r.foot[4] = pct(r.foot[2], r.foot[1]) + '%'; return r; })() : null;
    if (key === 'unavailable') { var U = P.filter(function (s) { return s.status !== 'Available'; }); var reasons = UNAV.filter(function (x) { return U.some(function (s) { return s.status === x; }); });
      var m = matrix(U, 'core', D.skills, 'status', reasons, { hideZero: true }); return { head: ['Core skill'].concat(reasons).concat(['Total']), rows: m.rows, foot: m.foot, num: [false].concat(reasons.map(function () { return true; })).concat([true]) }; }
    if (key === 'devices') { var H = P.filter(function (s) { return s.mode === 'WFH'; });
      var rows = D.devices.map(function (d) { return ['Device: ' + d].concat(D.centres.map(function (c) { return H.filter(function (s) { return s.device === d && s.centre === c; }).length; })).concat([H.filter(function (s) { return s.device === d; }).length]); })
        .concat(D.connections.map(function (d) { return ['Connection: ' + d].concat(D.centres.map(function (c) { return H.filter(function (s) { return s.conn === d && s.centre === c; }).length; })).concat([H.filter(function (s) { return s.conn === d; }).length]); }));
      return { head: ['WFH staff'].concat(D.centres).concat(['Total']), rows: rows, foot: ['WFH staff'].concat(D.centres.map(function (c) { return H.filter(function (s) { return s.centre === c; }).length; })).concat([H.length]), num: [false, true, true, true, true, true] }; }
    if (key === 'family') return withTotal(['Family', 'Female FTE', 'Female FTC', 'Male FTE', 'Male FTC', 'Total'], D.families.map(function (f) {
      var r = P.filter(function (s) { return s.family === f; }); var c = function (g, k) { return r.filter(function (s) { return s.gender === g && s.contract === k; }).length; };
      return [f, c('F', 'FTE'), c('F', 'FTC'), c('M', 'FTE'), c('M', 'FTC'), r.length]; }).filter(function (r) { return r[5]; }));
    if (key === 'tls') { var t = tlRows(P, st); return { head: ['Station', 'Name', 'Segment', 'Number of agents', 'Unit lead', 'Gender'], rows: t.map(function (r) { return [r.t.station, r.t.name, r.t.segment, r.agents, r.t.opsManager, GENDER[r.t.gender]]; }),
      foot: ['Total', t.length + ' team leaders', '', sum(t.map(function (r) { return [0, 0, 0, r.agents]; }), 3), '', ''], num: [false, false, false, true, false, false] }; }
    if (key === 'org') { var fams = D.families.filter(function (f) { return P.some(function (s) { return s.family === f; }); });
      return withTotal(['Family', 'Unit lead', 'BP lead', 'Team leaders', 'Agents'].concat(D.centres).concat(['Total']), fams.map(function (f) {
        var r = P.filter(function (s) { return s.family === f; });
        return [f, r[0].unitLead, r[0].bpLead, r.filter(function (s) { return s.generalRole === 'Team Leader'; }).length, r.filter(function (s) { return s.generalRole === 'Agent'; }).length].concat(D.centres.map(function (c) { return r.filter(function (s) { return s.centre === c; }).length; })).concat([r.length]);
      })); }
    var ids = {}; P.forEach(function (s) { ids[s.id] = 1; });
    var from = st.from || MONTHS[MONTHS.length - 1], to = st.month;
    var inRange = function (m) { return m.date >= monthStart(from) && m.date <= monthEnd(to); };
    if (key === 'movements') { var mv = D.movements.filter(function (m) { return inRange(m) && (ids[m.id] || (m.field === 'exit' && (!st.centre || BYID[m.id].centre === st.centre) && (!st.family || BYID[m.id].family === st.family))); });
      return { head: ['Date', 'Staff ID', 'Name', 'Call centre', 'Change', 'From', 'To', 'Ends', 'Reason', 'Approved by'], rows: mv.map(function (m) { var s = BYID[m.id]; return [fmtDate(m.date), s.id, s.name, s.centre, MV_TYPE(m), m.frm, m.to, m.end ? fmtDate(m.end) : '', m.reason, m.by]; }), list: true }; }
    if (key === 'joiners') { var jm = D.movements.filter(function (m) { return inRange(m) && (m.field === 'join' || m.field === 'exit') && (!st.centre || BYID[m.id].centre === st.centre) && (!st.family || BYID[m.id].family === st.family); });
      return { head: ['Date', 'Type', 'Staff ID', 'Name', 'Call centre', 'Role', 'Contract', 'Team leader', 'Reason'], rows: jm.map(function (m) { var s = BYID[m.id]; return [fmtDate(m.date), m.field === 'join' ? 'Joined' : 'Left', s.id, s.name, s.centre, s.role, s.contract, s.tl, m.reason]; }), list: true,
        summary: jm.filter(function (m) { return m.field === 'join'; }).length + ' joined · ' + jm.filter(function (m) { return m.field === 'exit'; }).length + ' left' }; }
    if (key === 'pip') { var pp = P.filter(function (s) { return s.pip === 'Yes' || s.plwd; });
      return { head: ['Staff ID', 'Name', 'Call centre', 'Team leader', 'Role', 'PIP', 'Special/PLWD', 'Comments'], rows: pp.map(function (s) { return [s.id, s.name, s.centre, s.tl, s.role, s.pip, s.plwd || '', s.comments]; }), list: true,
        summary: pp.filter(function (s) { return s.pip === 'Yes'; }).length + ' on PIP · ' + pp.filter(function (s) { return s.plwd; }).length + ' PLWD' }; }
    if (key === 'tenure') { var day = monthEnd(st.month), BANDS = ['Under 6 months', '6 to 12 months', '1 to 2 years', '2 to 5 years', '5 to 10 years', '10 years or more'];
      var band = function (s) { var y = (Date.parse(day) - Date.parse(s.start)) / 31557600000; return y < 0.5 ? BANDS[0] : y < 1 ? BANDS[1] : y < 2 ? BANDS[2] : y < 5 ? BANDS[3] : y < 10 ? BANDS[4] : BANDS[5]; };
      var mt = matrix(P, band, BANDS, 'centre', D.centres); return { head: ['Tenure'].concat(D.centres).concat(['Total']), rows: mt.rows, foot: mt.foot, num: [false, true, true, true, true, true] }; }
    if (key === 'full') return { head: EXPORT_COLS.map(function (c) { return c[0]; }), rows: P.map(exportRow), list: true };
  }
  function reports(el, preset) {
    var q = readQuery(), st = { r: q.r || preset.r || 'roles', month: q.month || MONTHS[0], from: q.from || MONTHS[MONTHS.length - 1], centre: q.centre || '', family: q.family || '', page: 1 };
    function current() { return REPORTS.filter(function (r) { return r[0] === st.r; })[0] || REPORTS[0]; }
    function data() { var all = population(st.month), P = all.filter(function (s) { return matches(s, { centre: st.centre, family: st.family }); }); return { P: P, R: reportData(st.r, P, st) }; }
    function render() {
      var rep = current(), d = data(), R = d.R, PER = 15;
      var lst = '<ul class="list">' + REPORTS.map(function (r) {
        var on = r[0] === st.r;
        return '<li class="list-item' + (on ? ' table__row--selected' : '') + '"><div class="who"><span class="notif__icon notif__icon--slot" style="width:36px;height:36px">' + ic(ICONS[r[3]] ? r[3] : 'file-text', 'icon icon--sm') + '</span>' +
          '<div class="list-item__main"><a class="list-item__title" href="reports.html?r=' + r[0] + '" data-r="' + r[0] + '"' + (on ? ' aria-current="page"' : '') + '>' + esc(r[1]) + '</a><span class="list-item__meta">' + esc(r[2]) + '</span></div></div><span></span><span class="list-item__action">' + ic('chevron-right') + '</span></li>';
      }).join('') + '</ul>';
      var monthSel = function (attr, val, label) {
        return '<label class="input select select--native">' + ic('calendar') + '<span class="u-sr-only">' + label + '</span><select class="select__control" ' + attr + '>' +
          MONTHS.map(function (m, i) { return '<option value="' + m + '"' + (m === val ? ' selected' : '') + '>' + (label === 'From' ? 'From ' : '') + monthLabel(m) + (i || label === 'From' ? '' : ' (today)') + '</option>'; }).join('') + '</select>' + ic('chevron-down', 'icon select__chevron') + '</label>';
      };
      var period = (st.r === 'movements' || st.r === 'joiners');
      var controls = '<div class="card__bar"><div class="toolbar">' + (period ? '<div style="width:210px">' + monthSel('data-from', st.from, 'From') + '</div>' : '') +
        '<div style="width:230px">' + monthSel('data-month', st.month, period ? 'To' : 'Snapshot month') + '</div>' +
        '<div style="width:190px">' + selectHtml('centre', st.centre, optionsFor('centre', D.staff)) + '</div>' +
        '<div style="width:220px">' + selectHtml('family', st.family, optionsFor('family', D.staff)) + '</div><span class="grow"></span>' +
        '<button class="btn btn--secondary" type="button" data-export="csv">' + ic('download') + 'CSV</button><button class="btn btn--secondary" type="button" data-export="xls">' + ic('download') + 'Excel</button>' +
        '<button class="btn btn--primary" type="button" data-export="pdf">' + ic('download') + 'PDF</button></div></div>';
      var body;
      if (!R.rows.length) body = empty('reports', 'Nothing to report', 'Pick another month or clear a filter.', '<button class="btn btn--secondary" type="button" data-clear="*">Clear filters</button>');
      else {
        var pages = Math.max(1, Math.ceil(R.rows.length / PER)); if (st.page > pages) st.page = pages;
        var shown = R.list ? R.rows.slice((st.page - 1) * PER, st.page * PER) : R.rows, num = {};
        (R.num || []).forEach(function (v, i) { if (v) num[i] = 1; });
        body = '<div class="card--table">' + table(R.head.map(esc), shown.map(function (r) { return r.map(function (v, i) { return i === 0 && !R.list ? '<span class="who__name">' + esc(v) + '</span>' : esc(v); }); }), { num: num, fit: !R.list || R.head.length < 9, foot: R.foot ? R.foot.map(function (v) { return esc(v); }) : null }) + '</div>' +
          (R.list ? pager(st.page, PER, R.rows.length, 'data-page') : '');
      }
      var scope = (st.centre || 'All call centres') + ' · ' + (st.family || 'All families');
      var sub = (period ? monthLabel(st.from) + ' to ' + monthLabel(st.month) : 'Snapshot ' + monthLabel(st.month) + (st.r === 'roles' || st.r === 'family' ? '' : '')) + ' · ' + scope + ' · ' + (R.summary || (R.list ? R.rows.length + ' rows' : d.P.length + ' staff'));
      el.innerHTML = '<div class="grid-main-aside grid-aside-main--380">' + card('Report library', lst, { flush: true }) +
        '<section class="card" data-report><div class="card__header card__header--rule"><div class="card__titles"><h2 class="card__title">' + esc(rep[1]) + '</h2><p class="card__subtitle">' + esc(sub) + '</p></div></div>' + controls + body + '</section></div>';
      writeQuery(st, ['r', 'centre', 'family'].concat(st.month !== MONTHS[0] ? ['month'] : []).concat(period && st.from !== MONTHS[MONTHS.length - 1] ? ['from'] : []));
    }
    el.addEventListener('click', function (e) {
      var a = e.target.closest('[data-r]');
      if (a) { e.preventDefault(); st.r = a.dataset.r; st.page = 1; render(); return; }
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.page) { st.page = +b.dataset.page; render(); }
      else if (b.dataset.clear) { st.centre = st.family = ''; render(); }
      else if (b.dataset.export) {
        var rep = current(), R = data().R, name = rep[1].replace(/[^a-z0-9]+/gi, '-').toLowerCase() + '-' + st.month;
        var rows = R.rows.concat(R.foot ? [R.foot] : []);
        if (b.dataset.export === 'csv') { download(name + '.csv', toCsv(R.head, rows)); toast('CSV downloaded', rep[1] + ': ' + R.rows.length + ' rows.'); }
        else if (b.dataset.export === 'xls') { download(name + '.xls', toXls(rep[1], R.head, rows), 'application/vnd.ms-excel'); toast('Excel file downloaded', rep[1] + ': ' + R.rows.length + ' rows.'); }
        else window.print();
      }
    });
    el.addEventListener('change', function (e) {
      var t = e.target;
      if (t.dataset.filter) st[t.dataset.filter] = t.value;
      else if (t.hasAttribute('data-month')) st.month = t.value;
      else if (t.hasAttribute('data-from')) st.from = t.value;
      else return;
      if (st.from > st.month) st.from = st.month;
      st.page = 1; render();
    });
    render();
  }

  // ================================================================== Movements
  var MV_TABS = [['all', 'All'], ['line', 'Reporting lines and transfers'], ['leave', 'Leave and returns'], ['skills', 'Skills and work mode'], ['joiners', 'Joiners and exits'], ['other', 'Contracts and PIP']];
  function movements(el, preset) {
    var q = readQuery(), st = { tab: q.tab || preset.tab || 'all', q: q.q != null ? q.q : (preset.q || ''), period: q.period || preset.period || '6m', centre: q.centre || '', page: 1 };
    var PER = 10;
    function list(ignoreTab) {
      var end = D.today, start = st.period === '30d' ? new Date(Date.parse(end) - 30 * 864e5).toISOString().slice(0, 10) : st.period === '3m' ? '2026-09-01' : st.period === '6m' ? D.historyStart : st.period + '-01';
      if (/^\d{4}-\d{2}$/.test(st.period)) end = monthEnd(st.period);
      return D.movements.filter(function (m) {
        var s = BYID[m.id];
        return m.date >= start && m.date <= end && (!st.centre || s.centre === st.centre) && (ignoreTab || st.tab === 'all' || MV_GROUP(m) === st.tab) && search(s, st.q);
      });
    }
    function render() {
      var all = list(true), rows = list(false);
      var pages = Math.max(1, Math.ceil(rows.length / PER)); if (st.page > pages) st.page = pages;
      var c = function (f) { return all.filter(f).length; };
      var away = D.staff.filter(function (s) { return !s.exit && s.status !== 'Available'; }).length;
      var soon = D.movements.filter(function (m) { return m.field === 'status' && m.end && m.end > D.today && m.end <= '2026-12-31' && BYID[m.id].status !== 'Available'; }).length;
      var periodSel = '<label class="input select select--native">' + ic('calendar') + '<span class="u-sr-only">Period</span><select class="select__control" data-period>' +
        [['30d', 'Last 30 days'], ['3m', 'Last 3 months'], ['6m', 'Last 6 months']].concat(MONTHS.slice(0, -1).concat([MONTHS[MONTHS.length - 1]]).map(function (m) { return [m, monthLabel(m)]; }))
          .map(function (p) { return '<option value="' + p[0] + '"' + (p[0] === st.period ? ' selected' : '') + '>' + p[1] + '</option>'; }).join('') + '</select>' + ic('chevron-down', 'icon select__chevron') + '</label>';
      var tabs = '<nav class="tabs" aria-label="Movement types">' + MV_TABS.map(function (t) {
        var n = t[0] === 'all' ? all.length : all.filter(function (m) { return MV_GROUP(m) === t[0]; }).length;
        return '<a class="tabs__tab' + (t[0] === st.tab ? ' tabs__tab--active' : '') + '" href="?tab=' + t[0] + '" data-tab="' + t[0] + '"' + (t[0] === st.tab ? ' aria-current="page"' : '') + '>' + t[1] + '<span class="tabs__count">' + n + '</span></a>';
      }).join('') + '</nav>';
      var bar = '<div class="card__bar"><div class="toolbar"><label class="input toolbar__search">' + ic('search') + '<input class="input__control" type="search" data-q value="' + esc(st.q) + '" placeholder="Search by name or staff ID"></label>' +
        '<div style="width:200px">' + periodSel + '</div><div style="width:190px">' + selectHtml('centre', st.centre, optionsFor('centre', D.staff)) + '</div>' +
        '<span class="toolbar__count"><strong>' + rows.length + '</strong> movements</span></div>' + tabs + '</div>';
      var body = rows.length ? '<div class="card--table">' + mvTable(rows.slice((st.page - 1) * PER, st.page * PER)) + '</div>' + pager(st.page, PER, rows.length, 'data-page')
        : empty('swap', st.q ? 'No movements match “' + st.q + '”' : 'No movements in this period', 'Try a longer period or another search.', '<button class="btn btn--secondary" type="button" data-reset>Show the last 6 months</button><a class="btn btn--primary" href="movements--log.html">Log movement</a>');
      el.innerHTML = '<div class="kpi-grid kpi-grid--4">' + kpi('Movements in period', all.length, 'Approved changes') + kpi('Team leader changes', c(function (m) { return m.field === 'tl'; }), 'Reporting-line moves') +
        kpi('Away now', away, soon + ' due back by 31 Dec', 'inventory.html?status=unavailable') + kpi('Joiners and exits', c(function (m) { return m.field === 'join'; }) + ' / ' + c(function (m) { return m.field === 'exit'; }), 'Joined / left in period') + '</div>' +
        '<section class="card">' + bar + body + '</section>';
      writeQuery(st, ['tab', 'q', 'centre'].concat(st.period !== '6m' ? ['period'] : []));
    }
    el.addEventListener('click', function (e) {
      var a = e.target.closest('[data-tab]'); if (a) { e.preventDefault(); st.tab = a.dataset.tab; st.page = 1; render(); return; }
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.page) { st.page = +b.dataset.page; render(); }
      if (b.hasAttribute('data-reset')) { st.q = ''; st.period = '6m'; st.centre = ''; st.tab = 'all'; render(); }
    });
    el.addEventListener('change', function (e) {
      var t = e.target;
      if (t.dataset.filter) st[t.dataset.filter] = t.value; else if (t.hasAttribute('data-period')) st.period = t.value; else return;
      st.page = 1; render();
    });
    var timer;
    el.addEventListener('input', function (e) {
      if (!e.target.hasAttribute('data-q')) return;
      clearTimeout(timer);
      timer = setTimeout(function () { st.q = e.target.value; st.page = 1; render(); var i = el.querySelector('[data-q]'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }, 200);
    });
    render();
  }

  // ================================================================== Skills & gaps: Find staff
  // Ranks available agents who hold the short skill as their secondary skill, lets the analyst pick
  // some, recommends a team leader for each and sends the moves for approval (Admin applies them).
  function alertBox(kind, icon, title, text) {
    return '<div class="alert alert--' + kind + '" role="status">' + ic(icon) + '<div class="alert__body"><span class="alert__title">' + esc(title) + '</span>' + (text ? '<span class="alert__text">' + esc(text) + '</span>' : '') + '</div></div>';
  }
  function findStaff(el, preset) {
    var q = readQuery(), admin = !!preset.admin, P = population(MONTHS[0]);
    var st = { centre: q.centre != null ? q.centre : (preset.centre || ''), skill: q.skill || preset.skill || '', sel: {}, modal: false, done: {} };
    var GAP = {};
    D.centres.forEach(function (c) { GAP[c] = {}; gapRows(P.filter(function (s) { return s.centre === c; }), { centre: c }).forEach(function (g) { GAP[c][g.skill] = g.gap; }); });
    function scopeGaps() { return gapRows(P.filter(function (s) { return !st.centre || s.centre === st.centre; }), st); }
    function candidates() {
      return P.filter(function (s) {
        return s.status === 'Available' && s.role === 'Customer Experience Executive' && s.core !== st.skill && s.secondary === st.skill && (!st.centre || s.centre === st.centre);
      }).sort(function (a, b) { return (GAP[a.centre][a.core] || 0) - (GAP[b.centre][b.core] || 0) || (a.start < b.start ? -1 : 1); });
    }
    function newTl(s) {
      var load = {};
      P.forEach(function (x) { if (x.centre === s.centre && x.core === st.skill && x.generalRole === 'Agent') load[x.tl] = (load[x.tl] || 0) + 1; });
      var all = countBy(P.filter(function (x) { return x.generalRole === 'Agent'; }), 'tl');
      var opts = Object.keys(load).sort(function (a, b) { return (all[a] || 0) - (all[b] || 0); });
      return opts[0] ? { name: opts[0], load: all[opts[0]] || 0 } : { name: s.tl, load: all[s.tl] || 0 };
    }
    var g0 = scopeGaps().filter(function (g) { return g.gap; })[0];
    if (!st.skill) st.skill = g0 ? g0.skill : (scopeGaps()[0] || {}).skill;
    var pick = function () { var g = scopeGaps().filter(function (x) { return x.skill === st.skill; })[0] || { gap: 0 }; return candidates().filter(function (s) { return !(GAP[s.centre][s.core] > 0); }).slice(0, Math.max(1, Math.min(3, g.gap))); };
    if (preset.selected) pick().forEach(function (s) { st.sel[s.id] = 1; });
    if (preset.done) pick().forEach(function (s) { st.done[s.id] = 1; });
    st.modal = !!preset.modal;

    function render() {
      var gaps = scopeGaps(), g = gaps.filter(function (x) { return x.skill === st.skill; })[0] || { need: 0, avail: 0, gap: 0, total: 0 };
      var cands = candidates(), nDone = Object.keys(st.done).length, nSel = Object.keys(st.sel).length;
      var left = Math.max(0, g.gap - nDone);
      var skillSel = '<label class="input select select--native">' + ic('award') + '<span class="u-sr-only">Skill</span><select class="select__control" data-skill>' +
        gaps.map(function (x) { return '<option value="' + esc(x.skill) + '"' + (x.skill === st.skill ? ' selected' : '') + '>' + esc(x.skill) + (x.gap ? ' · ' + x.gap + ' short' : ' · covered') + '</option>'; }).join('') + '</select>' + ic('chevron-down', 'icon select__chevron') + '</label>';
      var head = '<nav class="breadcrumb" aria-label="Breadcrumb"><a href="dashboard--skills.html">Skills & gaps</a>' + ic('chevron-right') + '<span aria-current="page">Find staff</span></nav>' +
        '<div class="page-header"><div class="page-header__titles"><h1 class="page-title">Fill the ' + esc(st.skill) + ' gap</h1><p class="page-subtitle">' + (st.centre || 'All call centres') + ' · available agents with ' + esc(st.skill) + ' as a secondary skill</p></div>' +
        '<div class="page-header__actions"><a class="btn btn--secondary" href="dashboard--skills.html' + (st.centre ? '?centre=' + st.centre : '') + '">' + ic('chevron-left') + 'Back to skills</a></div></div>';
      var bar = '<section class="card"><div class="card__bar"><div class="toolbar"><div style="width:300px">' + skillSel + '</div><div style="width:200px">' + selectHtml('centre', st.centre, optionsFor('centre', P)) + '</div></div></div></section>';
      var kpis = '<div class="kpi-grid kpi-grid--4">' + kpi('Required', g.need, 'Agents planned') + kpi('Available', g.avail, g.total + ' with this core skill') +
        kpi(nDone ? 'Gap after moves' : 'Gap', left, nDone ? nDone + (admin ? ' moved' : ' sent for approval') : (left ? 'Agents short' : 'Covered')) + kpi('Can cover', cands.length, 'Available now') + '</div>';
      var rows = cands.map(function (s) {
        var on = !!st.sel[s.id], dn = !!st.done[s.id], dg = GAP[s.centre][s.core] || 0;
        return { cls: on ? 'table__row--selected' : '', cells: [
          '<input class="cb" type="checkbox" data-id="' + s.id + '" aria-label="Select ' + esc(s.name) + '"' + (on ? ' checked' : '') + (dn ? ' disabled' : '') + '>',
          who(s, s.id + ' · ' + s.centre),
          '<span class="who__name">' + esc(s.core) + '</span><span class="table__sub">' + (dg ? dg + ' short in ' + s.centre : 'Covered in ' + s.centre) + '</span>',
          '<span class="who__name">' + esc(s.tl) + '</span><span class="table__sub">' + esc(s.family) + '</span>',
          s.mode + ' · ' + esc(s.town),
          dn ? badge('success', admin ? 'Moved' : 'Requested', 'check') : dg ? badge('warning', 'Leaves a gap', 'alert-circle') : badge('success', 'Good fit', 'check')] };
      });
      var tableHtml = cands.length ? '<div class="card--table">' + table(['<span class="u-sr-only">Select</span>', 'Staff', 'Core skill', 'Team leader', 'Location', 'Fit'], rows,
        { fit: true, thCls: { 0: 'table__th--check' }, tdCls: { 0: 'table__td--check', 2: 'table__td--wrap' } }) + '</div>'
        : empty('search', 'Nobody can cover ' + st.skill + ' here', 'Try all call centres, or plan training for this skill.', '<a class="btn btn--secondary" href="reports.html?r=availability">Open skills report</a>');
      var back = D.movements.filter(function (m) {
        var s = BYID[m.id];
        return m.field === 'status' && m.end && m.end >= D.today && m.end <= daysAhead(30) && s.core === st.skill && s.status === m.to && (!st.centre || s.centre === st.centre);
      });
      var backHtml = back.length ? '<ul class="list">' + back.map(function (m) { var s = BYID[m.id]; return '<li class="list-item">' + who(s, s.id + ' · ' + s.centre) + '<span class="list-item__meta">' + esc(m.to) + ' · back ' + fmtDate(m.end) + '</span><span></span></li>'; }).join('') + '</ul>' : '';
      var bulk = nSel ? '<div class="bulk-bar" role="region" aria-label="Selection"><div class="bulk-bar__lead"><span class="bulk-bar__count">' + nSel + ' selected</span><button class="btn btn--ghost btn--sm" type="button" data-unsel>Clear</button></div>' +
        '<div class="bulk-bar__actions"><button class="btn btn--primary btn--sm" type="button" data-move>' + ic('swap', 'icon icon--sm') + 'Move ' + nSel + ' to ' + esc(st.skill) + '</button></div></div>' : '';
      el.innerHTML = head + bar + kpis + card('Can cover ' + esc(st.skill), tableHtml, { sub: cands.length ? 'Good fits first: their own skill is covered' : '', flush: true }) +
        (backHtml ? card('Back within 30 days', backHtml, { sub: esc(st.skill) + ' agents returning from leave', flush: true }) : '') + bulk + (st.modal ? modalHtml() : '');
      writeQuery(st, ['skill', 'centre']);
    }
    function modalHtml() {
      var ids = Object.keys(st.sel), date = daysAhead(7);
      var rows = ids.map(function (id) { var s = BYID[id], t = newTl(s); return [who(s, s.id + ' · ' + s.centre, false), esc(s.tl), '<span class="who__name">' + esc(t.name) + '</span><span class="table__sub">' + t.load + ' agents</span>']; });
      var body = '<div class="card--table">' + table(['Staff', 'Team leader now', 'New team leader'], rows, { fit: true }) + '</div>' +
        '<div class="form-grid form-grid--2"><div class="field"><span class="field__label">Core skill becomes <span class="field__required">*</span></span><label class="input input--readonly"><span class="input__value">' + esc(st.skill) + '</span></label></div>' +
        '<div class="field"><span class="field__label">Effective date <span class="field__required">*</span></span><label class="input"><input class="input__control" type="date" value="' + date + '" min="' + D.today + '"></label></div></div>' +
        '<div class="field"><span class="field__label">Reason</span><label class="input input--readonly"><span class="input__value">Skill gap cover</span></label></div>' +
        (admin ? alertBox('info', 'info', 'Applies on the effective date', 'Logged in the audit log and each history.') : alertBox('info', 'shield', 'Goes to an approver first', 'Follow it in My change requests.'));
      return '<div class="modal-overlay modal-overlay--top"><div class="modal modal--wide" role="dialog" aria-modal="true" aria-labelledby="fs-title"><div class="modal__header"><span class="modal__icon modal__icon--brand">' + ic('swap') + '</span>' +
        '<div class="modal__titles"><h2 class="modal__title" id="fs-title">Move ' + ids.length + ' to ' + esc(st.skill) + '</h2><p class="modal__text">Team leaders are suggested by capacity.</p></div>' +
        '<button class="btn btn--ghost btn--icon-only btn--sm modal__close" type="button" data-cancel aria-label="Close">' + ic('x') + '</button></div><div class="modal__body">' + body + '</div>' +
        '<div class="modal__footer"><button class="btn btn--secondary" type="button" data-cancel>Cancel</button><button class="btn btn--primary" type="button" data-submit>' + (admin ? 'Apply ' + ids.length + ' moves' : 'Submit for approval') + '</button></div></div></div>';
    }
    el.addEventListener('change', function (e) {
      var t = e.target;
      if (t.hasAttribute('data-skill')) { st.skill = t.value; st.sel = {}; st.done = {}; render(); }
      else if (t.dataset.filter === 'centre') { st.centre = t.value; st.sel = {}; render(); }
      else if (t.dataset.id) { if (t.checked) st.sel[t.dataset.id] = 1; else delete st.sel[t.dataset.id]; render(); }
    });
    el.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.hasAttribute('data-unsel')) { st.sel = {}; render(); }
      else if (b.hasAttribute('data-move')) { st.modal = true; render(); }
      else if (b.hasAttribute('data-cancel')) { st.modal = false; render(); }
      else if (b.hasAttribute('data-submit')) {
        var n = Object.keys(st.sel).length;
        Object.keys(st.sel).forEach(function (id) { st.done[id] = 1; }); st.sel = {}; st.modal = false; render();
        toast(admin ? n + ' moves applied' : n + ' moves sent for approval', admin ? 'Logged in the audit log.' : 'Follow them in My change requests.');
      }
    });
    render();
  }

  // ================================================================== Staff profile (any person in the data)
  function dl(pairs) { return '<dl class="dl">' + pairs.map(function (p) { return '<div class="dl__item"><dt>' + p[0] + '</dt><dd>' + (p[1] === '' || p[1] == null ? '—' : p[1]) + '</dd></div>'; }).join('') + '</dl>'; }
  function tenure(start) {
    var a = new Date(start), b = new Date(D.today), m = (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + b.getUTCMonth() - a.getUTCMonth();
    if (b.getUTCDate() < a.getUTCDate()) m--;
    var y = Math.floor(m / 12); m = m % 12;
    return (y ? y + (y === 1 ? ' year' : ' years') : '') + (y && m ? ' ' : '') + (m || !y ? m + (m === 1 ? ' month' : ' months') : '');
  }
  var PROFILE_TABS = [['overview', 'Overview', 'profile.html'], ['role', 'Role & reporting', 'profile--role.html'], ['skills', 'Skills & notes', 'profile--skills.html'], ['history', 'History', 'profile--history.html']];
  function profile(el, preset, tab) {
    var q = readQuery(), id = q.id || preset.id || 'EK10408', s = BYID[id];
    if (!s) {
      el.innerHTML = '<section class="card">' + empty('search', 'No staff record for ' + id, 'Search the inventory by name or staff ID.', '<a class="btn btn--primary" href="inventory.html">Workforce inventory</a>') + '</section>';
      return;
    }
    var crumb = preset.crumb || 'Workforce inventory', edits = preset.edits || null;
    var can = function (k) { return !edits || edits.indexOf(k) >= 0; };
    if (!inScope(s)) {
      el.innerHTML = '<nav class="breadcrumb" aria-label="Breadcrumb"><a href="inventory.html">' + esc(crumb) + '</a>' + ic('chevron-right') + '<span aria-current="page">Outside your scope</span></nav>' +
        '<section class="card">' + empty('lock', 'This person is outside your scope', 'You can see ' + esc(SCOPE.label) + ' only. Ask WFM if this person should be in your team.',
          '<a class="btn btn--primary" href="inventory.html">' + esc(crumb) + '</a>') + '</section>';
      document.querySelectorAll('.drawer-overlay, .toast-region, [data-view="propose"]').forEach(function (o) { o.remove(); });
      return;
    }
    var qs = '?id=' + s.id, first = s.name.split(' ')[0], t = TLS[s.tl] || {};
    var st = s.exit ? badge('neutral', 'Exited ' + fmtDate(s.exit), 'x') : status(s.status);
    var meta = [['id-card', s.id], ['briefcase', esc(s.role)], ['layers', esc(s.family)], ['map-pin', s.centre + ' · ' + s.mode], ['mail', esc(s.username) + '@safaricom.co.ke']]
      .map(function (m) { return '<span>' + ic(m[0]) + m[1] + '</span>'; }).join('');
    var facts = [['Contract', s.contract], ['Start date', fmtDate(s.start)], ['Tenure', tenure(s.start)], ['Team leader', esc(s.tl)], ['PIP', s.pip]]
      .map(function (f) { return '<div class="profile-facts__item"><dt>' + f[0] + '</dt><dd>' + f[1] + '</dd></div>'; }).join('');
    var head = '<nav class="breadcrumb" aria-label="Breadcrumb"><a href="inventory.html">' + esc(crumb) + '</a>' + ic('chevron-right') + '<span aria-current="page">' + esc(s.name) + '</span></nav>' +
      '<section class="card"><div class="profile-head"><span class="avatar avatar--xl">' + initials(s.name) + '</span><div class="profile-head__main"><h1 class="profile-head__name">' + esc(s.name) + st +
      (s.plwd && !HIDE_PLWD ? '<span class="badge badge--neutral">' + ic('accessibility', 'icon icon--xs') + 'PLWD</span>' : '') + (s.pip === 'Yes' ? badge('warning', 'PIP') : '') + '</h1><div class="profile-head__meta">' + meta + '</div></div>' +
      '<div class="profile-head__actions">' + (edits ? (edits.length ? '<a class="btn btn--primary" href="profile--edit.html' + qs + '">' + ic('edit') + 'Propose update</a>' : '') :
        '<a class="btn btn--secondary" href="movements--log.html">' + ic('swap') + 'Log movement</a><a class="btn btn--primary" href="profile--edit.html' + qs + '">' + ic('edit') + 'Edit</a>') + '</div></div>' +
      '<dl class="profile-facts" style="margin:0">' + facts + '</dl></section>';
    if (preset.pending) head += alertBox('warning', 'clock', 'Proposed update waiting for WFM Admin', preset.pending + ' The record changes once WFM Admin approves.');
    var tabs = '<nav class="tabs tabs--underline" aria-label="Profile">' + PROFILE_TABS.filter(function (x) { return !preset.tabs || preset.tabs.indexOf(x[0]) >= 0; }).map(function (x) {
      var n = x[0] === 'history' ? '<span class="tabs__count">' + s.history.length + '</span>' : '';
      return '<a class="tabs__tab' + (x[0] === tab ? ' tabs__tab--active' : '') + '" href="' + x[2] + qs + '"' + (x[0] === tab ? ' aria-current="page"' : '') + '>' + x[1] + n + '</a>';
    }).join('') + '</nav>';
    var body;
    if (tab === 'overview') {
      body = '<div class="grid-dash">' + card('Employment', dl([['Staff ID', s.id], ['Gender', GENDER[s.gender]], ['Contract', s.contract], ['Band', 'Band ' + bandOf(s)], ['General role', s.generalRole], ['Start date', fmtDate(s.start)], ['Tenure', tenure(s.start)], ['PIP', s.pip], ['RSO / CCD', s.rso]]), { cls: 'span-6' }) +
        card('Location and equipment', dl([['Call centre', s.centre], ['Work mode', s.mode], ['Location', esc(s.location)], ['Town', esc(s.town) + ', ' + esc(s.region)], ['Device', s.device], ['Connection', s.conn]]), { cls: 'span-6' }) +
        (s.plwd ? card('Accessibility (PLWD)', alertBox('info', 'lock', 'Sensitive', 'Use this to plan support. Views are logged.') + '<div style="height:16px"></div>' + dl([['Special / PLWD', 'Yes'], ['Accommodation', esc(s.comments || 'None recorded')]]), { cls: 'span-12' }) : '') + '</div>';
    } else if (tab === 'role') {
      var chain = [[D.head, 'Care Operations Lead'], [s.bpLead, 'BP lead'], [s.unitLead, 'Unit lead · ' + s.family]];
      if (s.tl && s.tl !== s.name) chain.push([s.tl, 'Team leader']);
      chain = chain.filter(function (c, i) { return c[0] && c[0] !== s.name && chain.map(function (x) { return x[0]; }).indexOf(c[0]) === i; });
      chain.push([s.name, 'This person']);
      var ch = '<ol class="chain">' + chain.map(function (c, i) {
        return '<li class="chain__item' + (i === chain.length - 1 ? ' chain__item--self' : '') + '"><span class="avatar">' + initials(c[0]) + '</span><div class="who__text"><span class="who__name">' + esc(c[0]) + '</span><span class="chain__role">' + esc(c[1]) + '</span></div></li>';
      }).join('') + '</ol>';
      body = '<div class="grid-dash">' + card('Current assignment', dl([['Family', esc(s.family)], ['Functional area', esc(s.area)], ['Segment', esc(s.segment)], ['Role', esc(s.role)], ['Core skill', esc(s.core)], ['Team leader', esc(s.tl)], ['Team lead for ranking', esc(s.tlRank)], ['Previous lead', esc(s.prevTl)]]),
        { cls: 'span-7', actions: can('tl') ? '<a class="btn btn--secondary btn--sm" href="profile--edit.html' + qs + '">' + (edits ? 'Propose a correction' : 'Change team leader') + '</a>' : '' }) + card('Reporting line', ch, { cls: 'span-5' }) + '</div>';
    } else if (tab === 'skills') {
      var secEv = s.history.filter(function (e) { return e.field === 'secondary'; }).pop();
      var rows = [['<span class="who__name">' + esc(s.core) + '</span>', badge('brand', 'Core'), fmtDate(s.start)]];
      if (s.secondary) rows.push(['<span class="who__name">' + esc(s.secondary) + '</span>', badge('neutral', 'Secondary'), secEv ? fmtDate(secEv.date) : 'Before Jun 2026']);
      var notes = (s.comments || '').split(/;\s*/).filter(Boolean);
      body = '<div class="grid-dash">' + card('Skills', '<div class="card--table">' + table(['Skill', 'Type', 'Since'], rows, { fit: true }) + '</div>', { flush: true, cls: 'span-12', actions: can('secondary') ? '<a class="btn btn--secondary btn--sm" href="profile--edit.html' + qs + '">' + ic(edits ? 'edit' : 'plus') + (edits ? 'Propose a skill update' : 'Add skill') + '</a>' : '' }) +
        card('Notes', notes.length ? '<ul class="list">' + notes.map(function (n) { return '<li class="list-item"><div class="list-item__main"><span class="list-item__title">' + esc(n) + '</span></div><span></span></li>'; }).join('') + '</ul>' : empty('file-text', 'No notes', ''),
          { flush: true, cls: 'span-12', actions: edits ? '' : '<button class="btn btn--secondary btn--sm" type="button">' + ic('plus') + 'Add note</button>' }) + '</div>';
    } else {
      var months = MONTHS.slice().reverse().map(function (m) { return [m, asOf(s, monthEnd(m))]; }).filter(function (x) { return x[1]; });
      var lanesRows = [['Team leader', 'tl'], ['Core skill', 'core'], ['Secondary skill', 'secondary'], ['Status', 'status'], ['Work mode', 'mode'], ['Call centre', 'centre'], ['Contract', 'contract'], ['PIP', 'pip']];
      var g = '<div class="lanes__h">Snapshot</div>' + months.map(function (m) { return '<div class="lanes__h">' + monthLabel(m[0]) + '</div>'; }).join('');
      lanesRows.forEach(function (r) {
        g += '<div class="lanes__k">' + r[0] + '</div>';
        months.forEach(function (m, i) {
          var v = m[1][r[1]], ch = i && months[i - 1][1][r[1]] !== v;
          g += '<div class="lanes__c' + (ch ? ' lanes__c--changed' : '') + '">' + (r[1] === 'status' ? status(v) : esc(v || '—')) + '</div>';
        });
      });
      var lanes = '<div style="overflow-x:auto"><div class="lanes" style="--cols:' + months.length + '" role="table" aria-label="Monthly snapshots">' + g + '</div></div>' +
        '<div class="legend" style="margin-top:12px"><span class="legend__item"><span class="legend__swatch"></span>Changed that month</span></div>';
      var ev = s.history.slice().reverse();
      var tl = ev.length ? '<ol class="timeline">' + ev.map(function (e, i) {
        var to = e.field === 'pip' ? (e.to === 'Yes' ? 'On PIP' : 'Off PIP') : e.to, frm = e.field === 'pip' ? (e.frm === 'Yes' ? 'On PIP' : 'Off PIP') : e.frm;
        var d = e.field === 'join' || e.field === 'exit' ? '' : '<div class="row row--3"><span class="diff"><span class="diff__before">' + esc(frm || 'None') + '</span>' + ic('arrow-right') + '<span class="diff__after">' + esc(to || 'None') + '</span></span></div>';
        return '<li class="timeline__item"><span class="timeline__dot' + (i ? '' : ' timeline__dot--current') + '">' + ic(e.field === 'join' ? 'user' : 'swap') + '</span><div class="timeline__body"><div class="timeline__head"><span class="timeline__title">' + esc(MV_TYPE(e)) + '</span>' +
          (i ? '' : badge('success', 'Latest', 'check')) + '<span class="timeline__when">' + fmtDate(e.date) + (e.end ? ' to ' + fmtDate(e.end) : '') + '</span></div>' + d + '<p class="timeline__text">' + esc(e.reason) + ' · ' + esc(e.by) + ' · ' + e.ref + '</p></div></li>';
      }).join('') + '</ol>' : empty('clock', 'No changes since June 2026', 'Joined ' + fmtDate(s.start) + '.');
      body = card('Monthly snapshots', lanes, { actions: '<a class="btn btn--secondary btn--sm" href="reports.html?r=movements">' + ic('download') + 'Export</a>' }) + card('Movement log', tl, { sub: 'Newest first' });
    }
    el.innerHTML = head + tabs + body;
    // Edit and confirmation overlays on these pages were drawn for the sample record: show this person instead.
    if (s.id !== 'EK10408') {
      var swap = [['Jane Amina Mutua', s.name], ["Jane's", first + "'s"], ['Jane ', first + ' '], ['Jane.', first + '.'], ['Peter Ndwiga Njeru', s.tl]];
      document.querySelectorAll('.drawer-overlay, .toast-region').forEach(function (o) {
        var w = document.createTreeWalker(o, NodeFilter.SHOW_TEXT), n;
        while ((n = w.nextNode())) swap.forEach(function (p) { n.nodeValue = n.nodeValue.split(p[0]).join(p[1]); });
      });
    }
    document.querySelectorAll('.drawer-overlay a[href^="profile"], .toast-region a[href^="profile"]').forEach(function (a) { if (a.getAttribute('href').indexOf('?') < 0) a.setAttribute('href', a.getAttribute('href') + qs); });
    document.title = s.name + ' · Staff Segmentation · CX Intranet';
  }


  // ------------------------------------------------------------------ Propose an update (leads and HRBP)
  // Scoped roles edit the visible fields of a profile; the edit becomes a proposal in the WFM Admin queue.
  // preset: { kind: 'lead'|'hrbp', fill: 'changes'|'invalid', failed: true }
  var PROPOSE = {
    lead: { title: 'Propose an update', fields: ['core', 'secondary', 'segment', 'mode', 'tl'],
      reasons: ['Skill update', 'Queue alignment', 'Reporting correction', 'Work mode change', 'Other'] },
    hrbp: { title: 'Stage a change proposal', fields: ['contract', 'band', 'tl', 'status'],
      reasons: ['Contract change', 'Band review', 'Reporting line correction', 'Status update', 'Data correction'] }
  };
  var PF = {
    core: ['Core skill', function () { return sortStr(D.skills); }],
    secondary: ['Secondary skill', function () { return [['', 'No secondary skill']].concat(sortStr(D.skills).map(function (x) { return [x, x]; })); }],
    segment: ['Queue', function () { return sortStr(D.segments); }],
    mode: ['Work mode', function () { return ['WFH', 'WFO']; }],
    tl: ['Team leader', function (s, kind) { var o = sortStr(D.tls.filter(function (t) { return kind === 'hrbp' || t.station === s.centre; }).map(function (t) { return t.name; })).map(function (n) { return [n, n]; }); return kind === 'hrbp' ? o : o.concat([[OTHER, 'Another team (WFM assigns)']]); }],
    contract: ['Contract type', function () { return [['FTE', 'FTE (full term)'], ['FTC', 'FTC (fixed term)']]; }],
    band: ['Band', function () { return [['G', 'Band G'], ['H', 'Band H'], ['I', 'Band I']]; }],
    status: ['Status', function () { return D.statuses.slice(); }]
  };
  function propose(el, preset) {
    var q = readQuery(), s = BYID[q.id || preset.id || 'EK10408'];
    if (!s || !inScope(s)) { el.innerHTML = ''; return; }
    var kind = preset.kind || 'lead', cfg = PROPOSE[kind], qs = '?id=' + s.id, first = s.name.split(' ')[0];
    var cur = { core: s.core, secondary: s.secondary || '', segment: s.segment, mode: s.mode, tl: s.tl, contract: s.contract, band: bandOf(s), status: s.status };
    var st = { f: {}, reason: '', date: D.today, note: '', show: false, failed: !!preset.failed };
    cfg.fields.forEach(function (k) { st.f[k] = cur[k]; });
    if (preset.fill === 'changes' || preset.failed) {
      if (kind === 'lead') { st.f.secondary = cur.secondary === 'Email' ? 'Partner Support' : 'Email'; st.f.mode = cur.mode === 'WFH' ? 'WFO' : 'WFH'; st.reason = 'Skill update'; st.note = first + ' passed the ' + st.f.secondary + ' assessment and covers the evening queue.'; }
      else { st.f.contract = cur.contract === 'FTC' ? 'FTE' : 'FTC'; st.f.band = cur.band === 'I' ? 'H' : cur.band === 'H' ? 'G' : 'H'; st.reason = 'Contract change'; st.note = 'Signed contract letter on file.'; }
    }
    if (preset.fill === 'invalid') { st.show = true; st.date = '2026-11-20'; if (kind === 'lead') st.f.secondary = cur.secondary === 'Email' ? 'Partner Support' : 'Email'; else st.f.band = cur.band === 'I' ? 'H' : cur.band === 'H' ? 'G' : 'H'; }
    function changes() { return cfg.fields.filter(function (k) { return (st.f[k] || '') !== (cur[k] || ''); }); }
    function errors() {
      var e = {};
      if (!changes().length) e.none = 'Change at least one field.';
      if (!st.reason) e.reason = 'Choose a reason.';
      if (!st.date) e.date = 'Choose the effective date.'; else if (st.date < D.today) e.date = 'Use today or a later date.';
      return e;
    }
    function sel(k, label, opts, val, err, hint) {
      var o = opts.map(function (p) { p = typeof p === 'string' ? [p, p] : p; return '<option value="' + esc(p[0]) + '"' + (p[0] === val ? ' selected' : '') + '>' + esc(p[1]) + '</option>'; }).join('');
      if (val && !opts.some(function (p) { return (typeof p === 'string' ? p : p[0]) === val; })) o = '<option value="' + esc(val) + '" selected>' + esc(val) + '</option>' + o;
      return '<div class="field"><label class="field__label" for="pp-' + k + '">' + label + '</label><label class="input select select--native' + (err ? ' input--error' : '') + '"><select class="select__control" id="pp-' + k + '" data-p="' + k + '">' + o + '</select>' +
        ic('chevron-down', 'icon select__chevron') + '</label>' + (err ? '<span class="field__hint field__hint--error">' + ic('alert-circle', 'icon icon--xs') + esc(err) + '</span>' : hint ? '<span class="field__hint">' + hint + '</span>' : '') + '</div>';
    }
    function render() {
      var e = st.show ? errors() : {}, ch = changes(), n = Object.keys(e).length;
      var fields = cfg.fields.map(function (k) {
        var changed = (st.f[k] || '') !== (cur[k] || '');
        var was = changed ? 'Now: ' + esc(cur[k] || 'None') : '';
        return sel(k, PF[k][0] + (changed ? ' ' + badge('brand', 'Changed') : ''), PF[k][1](s, kind), st.f[k] || '', '', was);
      }).join('');
      var diffRows = ch.map(function (k) {
        return '<div class="summary__row"><span class="summary__key">' + PF[k][0] + '</span><span class="diff"><span class="diff__before">' + esc(cur[k] || 'None') + '</span>' + ic('arrow-right') + '<span class="diff__after">' + esc(st.f[k] || 'None') + '</span></span></div>';
      }).join('');
      var body = (st.failed ? alertBox('error', 'alert-circle', 'Couldn’t send the proposal', 'Your edits are kept. Try again in a minute.') : '') +
        (n ? alertBox('error', 'alert-circle', 'Fix ' + n + (n === 1 ? ' thing' : ' things') + ' to continue', e.none || 'Nothing has been sent yet.') : '') +
        '<div class="form-section"><h3 class="form-section__title">Fields you can update</h3><div class="form-grid form-grid--2">' + fields + '</div></div>' +
        '<div class="form-section"><h3 class="form-section__title">Changes to review' + (ch.length ? ' (' + ch.length + ')' : '') + '</h3>' +
        (ch.length ? '<div class="summary">' + diffRows + '</div>' : '<p class="section-desc">No changes yet. Edit a field above.</p>') + '</div>' +
        '<div class="form-grid form-grid--2">' + sel('reason', 'Reason <span class="field__required">*</span>', [['', 'Choose a reason']].concat(cfg.reasons.map(function (r) { return [r, r]; })), st.reason, e.reason) +
        '<div class="field"><label class="field__label" for="pp-date">Effective date <span class="field__required">*</span></label><label class="input' + (e.date ? ' input--error' : '') + '"><input class="input__control" type="date" id="pp-date" data-p="date" min="' + D.today + '" value="' + esc(st.date) + '"></label>' +
        (e.date ? '<span class="field__hint field__hint--error">' + ic('alert-circle', 'icon icon--xs') + esc(e.date) + '</span>' : '') + '</div></div>' +
        '<div class="field"><label class="field__label" for="pp-note">Note for WFM Admin (optional)</label><label class="input textarea"><textarea class="input__control" id="pp-note" data-p="note" rows="3" placeholder="Context that helps WFM Admin verify the change">' + esc(st.note) + '</textarea></label></div>' +
        alertBox('info', 'shield', 'WFM Admin approves this first', 'Nothing changes on ' + first + '’s record until it is approved. Follow it in My proposals.');
      el.innerHTML = '<div class="drawer-overlay"><aside class="drawer" role="dialog" aria-modal="true" aria-labelledby="drawer-title">' +
        '<div class="drawer__head"><div class="drawer__titles"><h2 class="drawer__title" id="drawer-title">' + cfg.title + '</h2><p class="drawer__text">' + esc(s.name) + ' · ' + s.id + '</p></div>' +
        '<a class="btn btn--ghost btn--icon-only btn--sm" href="profile.html' + qs + '" aria-label="Close">' + ic('x') + '</a></div>' +
        '<div class="drawer__body">' + body + '</div><div class="drawer__foot"><a class="btn btn--secondary" href="profile.html' + qs + '">Cancel</a>' +
        '<button class="btn btn--primary" type="button" data-send>' + ic('inbox') + (st.failed ? 'Try again' : 'Submit to WFM Admin') + '</button></div></aside></div>';
    }
    el.addEventListener('change', function (ev) {
      var k = ev.target.dataset.p; if (!k) return;
      if (k === 'reason') st.reason = ev.target.value; else if (k === 'date') st.date = ev.target.value; else if (k === 'note') st.note = ev.target.value; else st.f[k] = ev.target.value;
      render();
    });
    el.addEventListener('input', function (ev) { if (ev.target.dataset.p === 'note') st.note = ev.target.value; });
    el.addEventListener('click', function (ev) {
      if (!ev.target.closest('[data-send]')) return;
      st.show = true; st.failed = false;
      if (Object.keys(errors()).length) { render(); return; }
      location.href = 'profile--submitted.html' + qs;
    });
    render();
  }

  // ------------------------------------------------------------------ Register staff (individual in 3 steps, or bulk upload)
  var BULK = D.bulkSample.cols, BULK_OPT = ['Initial Status'], BULK_COND = ['Region', 'Town', 'Location'];
  var PLACES = {}; D.staff.forEach(function (s) { (PLACES[s.region] = PLACES[s.region] || {})[s.town] = 1; });
  var REGIONS = sortStr(Object.keys(PLACES));
  function townsOf(r) { return r && PLACES[r] ? sortStr(Object.keys(PLACES[r])) : []; }
  var TL_BY = {}; D.tls.forEach(function (t) { TL_BY[t.name] = t; });
  function mapTl(name) {
    var t = TL_BY[name]; if (!t) return null;
    var ul = D.unitLeads.filter(function (u) { return u.name === t.opsManager; })[0] || {}, s = BYID[t.id] || {};
    return { tl: t, family: t.unit, unitLead: t.opsManager, bp: ul.bp || '', area: s.area || '', team: t.segment };
  }
  var DD = { gender: ['Male', 'Female'], plwd: ['Yes', 'No'], rso: ['Yes', 'No'], device: ['Laptop', 'VDI'], band: ['G', 'H', 'I'], contract: ['FTE', 'FTC'],
    workMode: ['WFH', 'WFO'], status: D.statuses.filter(function (x) { return x !== 'Exited'; }) };
  var DEMO = { name: 'Sila Muteti', id: 'EK15502', email: 'sila.muteti@safaricom.co.ke', gender: 'Male', plwd: 'No', rso: 'Yes', region: 'Nairobi', town: 'Nairobi',
    loc: 'Kasarani', role: 'Customer Experience Executive', centre: 'JCC', tl: 'Peter Ndwiga Njeru' };
  var DEMO3 = { device: 'Laptop', status: 'Available', band: 'G', contract: 'FTE', workMode: 'WFH', join: '2026-12-08' };
  var BAD = { name: 'Sila Muteti', id: 'EK10408', email: 'sila.muteti@gmail.com', plwd: 'No', rso: 'Yes', role: 'Customer Experience Executive', centre: 'JCC' };
  var RE_ID = /^EK\d{5}$/, RE_MAIL = /^[^@\s]+@safaricom\.co\.ke$/i;

  function checkStep(f, step) {
    var e = {};
    if (step === 1) {
      if (!f.name || !f.name.trim()) e.name = 'Enter the full name.';
      else if (f.name.trim().split(/\s+/).length < 2) e.name = 'Enter first and last name.';
      if (!f.id) e.id = 'Enter the staff number.';
      else if (!RE_ID.test(f.id.toUpperCase())) e.id = 'Use EK and 5 digits, e.g. EK15502.';
      else if (BYID[f.id.toUpperCase()]) e.id = f.id.toUpperCase() + ' belongs to ' + BYID[f.id.toUpperCase()].name + '.';
      if (!f.email) e.email = 'Enter the email.';
      else if (!RE_MAIL.test(f.email)) e.email = 'Use a @safaricom.co.ke address.';
      ['gender', 'plwd', 'rso'].forEach(function (k) { if (!f[k]) e[k] = 'Choose one.'; });
      if (f.rso === 'Yes') { if (!f.region) e.region = 'Choose a region.'; if (!f.town) e.town = 'Choose a town.'; if (!f.loc || !f.loc.trim()) e.loc = 'Enter the location.'; }
      if (!f.role) e.role = 'Choose a role.';
      if (!f.centre) e.centre = 'Choose a call centre.';
      if (!f.tl) e.tl = f.centre ? 'Choose a team leader.' : 'Choose a call centre first.';
    }
    if (step === 3) {
      ['device', 'status', 'band', 'contract', 'workMode'].forEach(function (k) { if (!f[k]) e[k] = 'Choose one.'; });
      if (!f.join) e.join = 'Choose the join date.';
    }
    return e;
  }

  // ---- bulk parsing: .csv, or .xlsx read with the browser's own deflate (no library)
  function parseCsv(text) {
    var rows = [], row = [], cur = '', q = false;
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (q) { if (ch === '"' && text[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; }
      else if (ch === '"') q = true;
      else if (ch === ',') { row.push(cur); cur = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; }
      else cur += ch;
    }
    if (cur || row.length) { row.push(cur); rows.push(row); }
    return rows;
  }
  function unzip(buf) {
    var v = new DataView(buf), u8 = new Uint8Array(buf), e = buf.byteLength - 22;
    while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) return Promise.reject(new Error('zip'));
    var n = v.getUint16(e + 10, true), p = v.getUint32(e + 16, true), files = {}, jobs = [];
    for (var i = 0; i < n; i++) {
      var method = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true);
      var off = v.getUint32(p + 42, true), name = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + nl));
      var start = off + 30 + v.getUint16(off + 26, true) + v.getUint16(off + 28, true), data = u8.slice(start, start + size);
      jobs.push((function (name, method, data) {
        if (method === 0) { files[name] = new TextDecoder().decode(data); return Promise.resolve(); }
        return new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text().then(function (t) { files[name] = t; });
      })(name, method, data));
      p += 46 + nl + xl + cl;
    }
    return Promise.all(jobs).then(function () { return files; });
  }
  function parseXlsx(buf) {
    return unzip(buf).then(function (f) {
      var X = function (s) { return new DOMParser().parseFromString(s, 'application/xml'); };
      var shared = f['xl/sharedStrings.xml'] ? Array.prototype.map.call(X(f['xl/sharedStrings.xml']).getElementsByTagName('si'), function (si) { return si.textContent; }) : [];
      var sheet = f['xl/worksheets/sheet1.xml'] || f[Object.keys(f).filter(function (k) { return /^xl\/worksheets\/sheet\d+\.xml$/.test(k); }).sort()[0]];
      if (!sheet) throw new Error('sheet');
      var rows = [];
      Array.prototype.forEach.call(X(sheet).getElementsByTagName('row'), function (r) {
        var out = [];
        Array.prototype.forEach.call(r.getElementsByTagName('c'), function (c) {
          var ref = c.getAttribute('r') || '', col = 0, m = ref.match(/^[A-Z]+/);
          if (m) for (var i = 0; i < m[0].length; i++) col = col * 26 + m[0].charCodeAt(i) - 64;
          var t = c.getAttribute('t'), vEl = c.getElementsByTagName('v')[0], val = '';
          if (t === 's') val = shared[+vEl.textContent] || '';
          else if (t === 'inlineStr') val = c.textContent;
          else if (vEl) val = vEl.textContent;
          out[(col || out.length + 1) - 1] = val;
        });
        rows[(+r.getAttribute('r') || rows.length + 1) - 1] = out;
      });
      return rows.map(function (r) { return r || []; });
    });
  }
  function normDate(v) {
    v = String(v || '').trim();
    if (/^\d{5}(\.\d+)?$/.test(v)) { var d = new Date(Date.UTC(1899, 11, 30) + Math.floor(+v) * 864e5); return d.toISOString().slice(0, 10); }
    var m = v.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/);
    if (m) v = m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
    return /^\d{4}-\d{2}-\d{2}$/.test(v) && !isNaN(Date.parse(v)) ? v : '';
  }
  function canon(list, v) { v = String(v || '').trim(); var hit = list.filter(function (x) { return x.toLowerCase() === v.toLowerCase(); })[0]; return hit || null; }
  function tableFromRows(raw) {
    var head = (raw[0] || []).map(function (h) { return String(h || '').trim(); });
    var idx = {}; BULK.forEach(function (c) { var i = head.map(function (h) { return h.toLowerCase(); }).indexOf(c.toLowerCase()); if (i >= 0) idx[c] = i; });
    var missing = BULK.filter(function (c) { return idx[c] == null && BULK_OPT.indexOf(c) < 0; });
    if (missing.length) return { err: 'columns', missing: missing };
    var rows = raw.slice(1).filter(function (r) { return r.some(function (x) { return String(x || '').trim(); }); }).map(function (r) {
      var o = {}; BULK.forEach(function (c) { o[c] = idx[c] == null ? '' : String(r[idx[c]] == null ? '' : r[idx[c]]).trim(); }); return { v: o, excluded: false };
    });
    if (!rows.length) return { err: 'empty' };
    if (rows.length > 500) return { err: 'size', n: rows.length };
    return { rows: rows };
  }
  function validateBulk(rows) {
    var live = rows.filter(function (r) { return !r.excluded; });
    var cnt = function (k) { var o = {}; live.forEach(function (r) { var x = String(r.v[k] || '').toUpperCase(); if (x) (o[x] = o[x] || []).push(rows.indexOf(r) + 2); }); return o; };
    var ids = cnt('Staff Number'), mails = cnt('Email');
    rows.forEach(function (r) {
      var v = r.v, e = [], add = function (c, m) { e.push({ c: c, m: m }); };
      BULK.forEach(function (c) { if (BULK_OPT.indexOf(c) < 0 && BULK_COND.indexOf(c) < 0 && !v[c]) add(c, c + ' is missing'); });
      var id = String(v['Staff Number'] || '').toUpperCase();
      if (id && !RE_ID.test(id)) add('Staff Number', 'Staff Number must be EK and 5 digits');
      else if (id && BYID[id]) add('Staff Number', id + ' is already registered (' + BYID[id].name + ')');
      else if (id && ids[id] && ids[id].length > 1 && !r.excluded) add('Staff Number', 'Duplicate staff number (rows ' + ids[id].join(', ') + ')');
      var em = String(v.Email || '').toUpperCase();
      if (em && !RE_MAIL.test(em)) add('Email', 'Email must be @safaricom.co.ke');
      else if (em && mails[em] && mails[em].length > 1 && !r.excluded) add('Email', 'Duplicate email (rows ' + mails[em].join(', ') + ')');
      [['Gender', DD.gender], ['PLWD', DD.plwd], ['RSO/CCD', DD.rso], ['Device', DD.device], ['Band', DD.band], ['Contract', DD.contract], ['Work Mode', DD.workMode],
        ['Role', D.roles], ['Call Centre', D.centres]].forEach(function (p) {
        if (v[p[0]] && !canon(p[1], v[p[0]])) add(p[0], p[0] + ' "' + v[p[0]] + '" is not a valid option');
        else if (v[p[0]]) v[p[0]] = canon(p[1], v[p[0]]);
      });
      if (v['Initial Status'] && !canon(DD.status, v['Initial Status'])) add('Initial Status', 'Initial Status "' + v['Initial Status'] + '" is not a valid option');
      if (v['RSO/CCD'] === 'Yes') {
        BULK_COND.forEach(function (c) { if (!v[c]) add(c, c + ' is required when RSO/CCD is Yes'); });
        if (v.Region && !canon(REGIONS, v.Region)) add('Region', 'Region "' + v.Region + '" is not a valid option');
      }
      if (v['Join Date'] && !normDate(v['Join Date'])) add('Join Date', 'Join Date must be a date (YYYY-MM-DD)');
      var t = TL_BY[v['Team Leader']];
      if (v['Team Leader'] && !t) add('Team Leader', 'Team leader "' + v['Team Leader'] + '" not found');
      else if (t && v['Call Centre'] && t.station !== v['Call Centre']) add('Team Leader', v['Team Leader'] + ' leads a team in ' + t.station + ', not ' + v['Call Centre']);
      r.errs = e; r.map = t ? mapTl(t.name) : null;
    });
    return rows;
  }
  function batchRef(rows) {
    var h = 0; rows.forEach(function (r) { String(r.v['Staff Number']).split('').forEach(function (c) { h = (h * 31 + c.charCodeAt(0)) % 9000; }); });
    return 'ONB-' + D.today.replace(/-/g, '') + '-' + (1000 + h);
  }
  function templateCsv() { return BULK.join(',') + '\n'; }

  function register(el, preset) {
    var admin = !!preset.admin;
    var st = { mode: preset.mode || 'individual', step: preset.step || 1, f: {}, show: !!preset.showErr, draft: false,
      bulk: { stage: 'upload', rows: null, file: null, err: null, view: preset.view || 'all', edit: null, batch: null } };
    if (preset.fill === 'demo') st.f = Object.assign({}, DEMO, st.step === 3 || st.step === 'done' ? DEMO3 : {});
    if (preset.fill === 'invalid') st.f = Object.assign({}, BAD);
    if (!preset.fill && !preset.mode) { try { var dr = JSON.parse(localStorage.getItem('seg-register-draft') || 'null'); if (dr) { st.f = dr; st.draft = true; } } catch (e) { /* no storage */ } }
    if (preset.sample) {
      st.bulk.file = { name: 'sample-new-joiners.xlsx' };
      st.bulk.rows = validateBulk(D.bulkSample.rows.map(function (r) { var o = {}; BULK.forEach(function (c, i) { o[c] = r[i]; }); return { v: o, excluded: false }; }));
      st.bulk.stage = 'review';
      if (preset.edit != null) st.bulk.edit = preset.edit;
      if (preset.done) submitBulk();
    }
    if (preset.fileErr) { st.bulk.file = { name: 'new-joiners-december.xlsx' }; st.bulk.err = { err: 'columns', missing: ['Staff Number', 'RSO/CCD', 'Team Leader'] }; }

    function submitBulk() {
      var ok = st.bulk.rows.filter(function (r) { return !r.excluded && !r.errs.length; });
      st.bulk.batch = { ref: batchRef(ok), rows: ok, left: st.bulk.rows.length - ok.length };
      st.bulk.stage = 'done';
    }

    // ---- small form parts
    function hint(k) { return st.show && st.err && st.err[k] ? '<span class="field__hint field__hint--error">' + ic('alert-circle', 'icon icon--sm') + esc(st.err[k]) + '</span>' : ''; }
    function lab(label, k, req) { return '<label class="field__label" for="rg-' + k + '">' + esc(label) + (req === false ? '' : '<span class="field__required">*</span>') + '</label>'; }
    function bad(k) { return st.show && st.err && st.err[k] ? ' input--error' : ''; }
    function fText(label, k, ph, type) {
      return '<div class="field">' + lab(label, k) + '<label class="input' + bad(k) + '"><input class="input__control" id="rg-' + k + '" data-f="' + k + '" type="' + (type || 'text') + '" value="' + esc(st.f[k] || '') + '" placeholder="' + esc(ph || '') + '"' +
        (st.show && st.err && st.err[k] ? ' aria-invalid="true"' : '') + '></label>' + hint(k) + '</div>';
    }
    function fSel(label, k, opts, ph, dis) {
      var o = '<option value="">' + esc(ph) + '</option>' + opts.map(function (p) { p = typeof p === 'string' ? [p, p] : p; return '<option value="' + esc(p[0]) + '"' + (p[0] === st.f[k] ? ' selected' : '') + '>' + esc(p[1]) + '</option>'; }).join('');
      return '<div class="field">' + lab(label, k) + '<label class="input select select--native' + bad(k) + (dis ? ' input--disabled' : '') + '"><select class="select__control" id="rg-' + k + '" data-f="' + k + '"' + (dis ? ' disabled' : '') + '>' + o + '</select>' +
        ic('chevron-down', 'icon select__chevron') + '</label>' + hint(k) + '</div>';
    }
    function steps(names, cur) {
      return '<ol class="steps">' + names.map(function (n, i) {
        var c = i + 1 < cur ? ' steps__item--done' : i + 1 === cur ? ' steps__item--current' : '';
        return (i ? '<li class="steps__sep" aria-hidden="true"></li>' : '') + '<li class="steps__item' + c + '"' + (i + 1 === cur ? ' aria-current="step"' : '') + '><span class="steps__num">' + (i + 1 < cur ? ic('check', 'icon icon--xs') : i + 1) + '</span>' + n + '</li>';
      }).join('') + '</ol>';
    }
    function summaryBox() {
      var f = st.f, m = mapTl(f.tl) || {}, d = function (x) { return x ? esc(x) : '—'; };
      var rows = [['Name', d(f.name)], ['Role', d(f.role)], ['Call centre', d(f.centre)], ['Team leader', d(f.tl)], ['Family', d(m.family)], ['Unit lead', d(m.unitLead)],
        ['Device', d(f.device)], ['Band', d(f.band)], ['Contract', d(f.contract)], ['Work mode', d(f.workMode)], ['Join date', f.join ? fmtDate(f.join) : '—']];
      return card('Profile summary', '<div class="summary">' + rows.map(function (r) { return '<div class="summary__row"><span class="summary__key">' + r[0] + '</span><span class="summary__val">' + r[1] + '</span></div>'; }).join('') + '</div>',
        { cls: 'span-4', actions: f.id ? '<span class="badge badge--brand badge--no-icon mono">' + esc(f.id.toUpperCase()) + '</span>' : '' });
    }

    // ---- individual
    function individual() {
      var f = st.f, body, foot;
      if (st.step === 'done') {
        return card(admin ? 'Staff record saved' : 'Sent for approval', empty('check-circle', admin ? f.name + ' is now in the workforce inventory.' : f.name + ' is waiting for Admin approval.',
          'Reference REG-' + String(f.id).toUpperCase() + '. ' + (admin ? 'Logged in the audit log.' : 'Admin has been notified.'),
          '<a class="btn btn--secondary" href="inventory.html">Back to inventory</a><button class="btn btn--primary" type="button" data-again>' + ic('users-plus') + 'Register another</button>'), { flush: true });
      }
      if (st.step === 1) {
        var tlOpts = f.centre ? D.tls.filter(function (t) { return t.station === f.centre; }).sort(function (a, b) { return a.name.localeCompare(b.name); }).map(function (t) { return [t.name, t.name + ' · ' + t.segment]; }) : [];
        body = '<div class="form-section"><h3 class="form-section__title">Personal details</h3><div class="form-grid form-grid--2">' +
          fText('Full name', 'name', 'e.g. Sila Muteti') + fText('Staff number', 'id', 'e.g. EK15502') + fText('Email', 'email', 'name@safaricom.co.ke', 'email') + fSel('Gender', 'gender', DD.gender, 'Select gender') +
          fSel('PLWD', 'plwd', DD.plwd, 'Select') + fSel('RSO/CCD', 'rso', DD.rso, 'Select') + '</div></div>' +
          (f.rso === 'Yes' ? '<div class="form-section"><h3 class="form-section__title">RSO/CCD location</h3><div class="form-grid form-grid--2">' +
            fSel('Region', 'region', REGIONS, 'Select region') + fSel('Town', 'town', townsOf(f.region), f.region ? 'Select town' : 'Choose a region first', !f.region) + fText('Location', 'loc', 'e.g. Kasarani') + '</div></div>' : '') +
          '<div class="form-section"><h3 class="form-section__title">Role and team</h3><div class="form-grid form-grid--2">' +
          fSel('Role', 'role', sortStr(D.roles), 'Select role') + fSel('Call centre', 'centre', sortStr(D.centres), 'Select call centre') +
          fSel('Team leader', 'tl', tlOpts, f.centre ? 'Select team leader' : 'Choose a call centre first', !f.centre) + '</div></div>';
        foot = '<a class="btn btn--secondary" href="inventory.html">Cancel</a><span class="filter-bar__spacer"></span><button class="btn btn--secondary" type="button" data-draft>Save draft</button><button class="btn btn--primary" type="button" data-next>Next' + ic('arrow-right') + '</button>';
      } else if (st.step === 2) {
        var m = mapTl(f.tl), t = m.tl;
        var ro = function (label, v, hintTxt) {
          return '<div class="field"><span class="field__label">' + label + '</span><div class="input input--readonly"><span class="input__value">' + esc(v || '—') + '</span><span class="badge badge--neutral badge--no-icon">Auto</span></div><span class="field__hint">' + hintTxt + '</span></div>';
        };
        body = '<div class="form-section"><h3 class="form-section__title">Designated team leader</h3><div class="summary"><div class="summary__row" style="align-items:center">' +
          '<div class="who"><span class="avatar">' + initials(t.name) + '</span><div class="who__text"><span class="who__name">' + esc(t.name) + '</span><span class="who__meta">' + esc(t.id) + ' · ' + t.station + ' · ' + t.agents + ' agents</span></div></div>' +
          badge('success', 'Auto-mapped from TL', 'check') + '</div></div>' +
          (t.agents >= 15 ? alertBox('warning', 'alert-triangle', esc(t.name) + ' already has ' + t.agents + ' agents', 'Above 15 shows on the dashboard. Go back to pick another team leader.') : '') + '</div>' +
          '<div class="form-section"><h3 class="form-section__title">Family mapping</h3><div class="form-grid form-grid--2">' +
          ro('Family (unit)', m.family, 'Inherited from the team leader') + ro('Team', m.team, 'Team leader\'s queue') +
          ro('Unit lead', m.unitLead, 'Heads the family') + ro('BP lead', m.bp, 'Unit lead reports to') +
          ro('Functional area', m.area, 'Inherited from the team leader') + '</div></div>';
        foot = '<button class="btn btn--secondary" type="button" data-back>' + ic('chevron-left') + 'Back</button><span class="filter-bar__spacer"></span><button class="btn btn--primary" type="button" data-next>Next' + ic('arrow-right') + '</button>';
      } else {
        body = '<div class="form-grid form-grid--2">' + fSel('Device', 'device', DD.device, 'Select device') + fSel('Initial status', 'status', DD.status, 'Select status') +
          fSel('Band', 'band', DD.band, 'Select band') + fSel('Contract', 'contract', [['FTE', 'FTE (permanent)'], ['FTC', 'FTC (fixed term)']], 'Select contract') + fSel('Work mode', 'workMode', [['WFH', 'WFH (work from home)'], ['WFO', 'WFO (work from office)']], 'Select work mode') + fText('Join date', 'join', '', 'date') + '</div>' +
          (admin ? '' : '<p class="text-sm text-muted">Admin approves new staff records before they show in the inventory.</p>');
        foot = '<button class="btn btn--secondary" type="button" data-back>' + ic('chevron-left') + 'Back</button><span class="filter-bar__spacer"></span><button class="btn btn--primary" type="button" data-save>' + ic('check') + (admin ? 'Save staff record' : 'Submit for approval') + '</button>';
      }
      var titles = { 1: ['Staff details', 'All fields are required.'], 2: ['Hierarchy and family mapping', 'Filled in from the team leader. Go back to change it.'], 3: ['Device and contract', 'Equipment, band, contract and start.'] }[st.step];
      var errs = st.show && st.err ? Object.keys(st.err).length : 0;
      return steps(['Details', 'Family mapping', 'Device and contract'], st.step) + '<div class="grid-dash"><section class="card span-8"><div class="card__header card__header--rule"><div class="card__titles"><h2 class="card__title">' + titles[0] + '</h2><p class="card__subtitle">' + titles[1] + '</p></div></div>' +
        '<div class="card__body card__body--pad stack stack--8">' +
        (errs ? alertBox('error', 'alert-circle', 'Fix ' + errs + (errs === 1 ? ' field' : ' fields') + ' to continue', 'They are marked below.') : '') +
        (st.draft && st.step === 1 ? '<div class="alert alert--info" role="status">' + ic('info') + '<div class="alert__body"><span class="alert__title">Draft restored</span><div class="alert__actions"><button class="btn btn--link btn--sm" type="button" data-discard>Start over</button></div></div></div>' : '') +
        body + '</div><div class="card__footer row row--3">' + foot + '</div></section>' + summaryBox() + '</div>';
    }

    // ---- bulk
    function bulk() {
      var b = st.bulk;
      if (b.stage === 'done') {
        var bt = b.batch;
        var tb = table(['Record', 'Staff', 'Team leader', 'Family', 'Status'], bt.rows.map(function (r, i) {
          return ['<span class="mono">' + bt.ref + '-' + ('0' + (i + 1)).slice(-2) + '</span>', '<span class="who__name">' + esc(r.v['Full Name']) + '</span><span class="table__sub">' + esc(r.v['Staff Number'].toUpperCase()) + '</span>',
            esc(r.v['Team Leader']), esc(r.map.family), admin ? badge('success', 'Active', 'check') : badge('warning', 'Pending approval', 'clock')];
        }), { fit: true });
        return steps(['Upload', 'Review', 'Submit'], 4) +
          alertBox('success', 'check-circle', 'Batch ' + bt.ref + (admin ? ' saved' : ' sent for approval'), bt.rows.length + ' records ' + (admin ? 'added to the inventory.' : 'are pending onboarding. Admin has been notified.') + (bt.left ? ' ' + bt.left + ' rows were left out.' : '')) +
          card('Onboarding batch ' + bt.ref, '<div class="card--table">' + tb + '</div>', { flush: true, sub: bt.rows.length + ' records · submitted ' + fmtDate(D.today),
            actions: '<button class="btn btn--secondary btn--sm" type="button" data-restart>' + ic('upload') + 'Upload another file</button><a class="btn btn--primary btn--sm" href="inventory.html">Back to inventory</a>' });
      }
      if (b.stage === 'upload') {
        var e = b.err, msg = !e ? '' : e.err === 'format' ? ['Use an .xlsx or .csv file', b.file.name + ' is not a spreadsheet.'] : e.err === 'columns' ? ['Missing columns', b.file.name + ' has no ' + e.missing.join(', ') + '. Use the template.'] :
          e.err === 'empty' ? ['No staff rows', b.file.name + ' has headings but no rows.'] : e.err === 'size' ? ['Too many rows', 'Upload up to 500 rows at a time. This file has ' + e.n + '.'] : ['Could not read the file', 'Save it again as .xlsx and retry.'];
        return steps(['Upload', 'Review', 'Submit'], 1) + (msg ? alertBox('error', 'alert-circle', msg[0], msg[1]) : '') +
          '<div class="grid-dash"><section class="card span-8"><div class="card__header"><div class="card__titles"><h2 class="card__title">Upload spreadsheet</h2><p class="card__subtitle">One row per person, with the template\'s columns.</p></div></div><div class="card__body">' +
          '<label class="dropzone' + (b.busy ? ' dropzone--busy' : '') + '" data-drop><input class="u-sr-only" type="file" accept=".xlsx,.csv" data-file><span class="empty-state__icon">' + ic('upload') + '</span>' +
          '<span class="dropzone__title">' + (b.busy ? 'Reading ' + esc(b.file.name) + '…' : 'Drop a file here or <span class="dropzone__link">browse</span>') + '</span><span class="dropzone__hint">.xlsx or .csv, up to 500 rows</span></label>' +
          '<div class="row row--3 row--wrap" style="margin-top:16px"><a class="btn btn--secondary btn--sm" href="../../assets/templates/staff-register-template.xlsx" download>' + ic('download') + 'Template (.xlsx)</a>' +
          '<a class="btn btn--ghost btn--sm" href="../../assets/templates/sample-new-joiners.xlsx" download>' + ic('file-text') + 'Sample file</a></div></div></section>' +
          card('What we check', '<ul class="checks">' + ['File is .xlsx or .csv', 'Every required column is there', 'Values match the dropdowns', 'No duplicate staff numbers or emails', 'Team leader works in the call centre'].map(function (x) {
            return '<li>' + ic('check', 'icon icon--sm') + x + '</li>'; }).join('') + '</ul><p class="text-sm text-muted" style="margin-top:12px">Family, team, unit lead and BP lead come from the team leader.</p>', { cls: 'span-4' }) + '</div>';
      }
      var rows = b.rows, ready = rows.filter(function (r) { return !r.excluded && !r.errs.length; }), bad = rows.filter(function (r) { return !r.excluded && r.errs.length; }), ex = rows.filter(function (r) { return r.excluded; });
      var view = { all: rows, errors: bad, ready: ready, excluded: ex }[b.view];
      var seg = '<div class="segmented" role="group" aria-label="Show rows">' + [['all', 'All', rows.length], ['errors', 'Errors', bad.length], ['ready', 'Ready', ready.length], ['excluded', 'Excluded', ex.length]].map(function (x) {
        return '<button class="segmented__item' + (b.view === x[0] ? ' segmented__item--active' : '') + '" type="button" data-bview="' + x[0] + '"' + (b.view === x[0] ? ' aria-pressed="true"' : ' aria-pressed="false"') + '>' + x[1] + ' (' + x[2] + ')</button>'; }).join('') + '</div>';
      var tb = table(['Row', 'Staff', 'Role and centre', 'Mapped from team leader', 'Check', ''], view.map(function (r) {
        var i = rows.indexOf(r), v = r.v, m = r.map;
        var chk = r.excluded ? badge('neutral', 'Excluded') : r.errs.length ? badge('error', r.errs.length + (r.errs.length === 1 ? ' error' : ' errors'), 'alert-circle') + '<ul class="row-errs">' + r.errs.map(function (e) { return '<li>' + esc(e.m) + '</li>'; }).join('') + '</ul>' : badge('success', 'Ready', 'check');
        return { cls: r.excluded ? 'table__row--muted' : r.errs.length ? 'table__row--error' : '', cells: [String(i + 2),
          '<span class="who__name">' + esc(v['Full Name'] || '—') + '</span><span class="table__sub">' + esc(v['Staff Number'] || 'No staff number') + '</span>',
          '<span class="who__name">' + esc(v.Role || '—') + '</span><span class="table__sub">' + esc(v['Call Centre'] || '—') + ' · ' + esc(v['Work Mode'] || '—') + '</span>',
          m ? '<span class="who__name">' + esc(v['Team Leader']) + '</span><span class="table__sub">' + esc(m.family) + ' · ' + esc(m.team) + ' · UL ' + esc(m.unitLead) + ' · BP ' + esc(m.bp) + '</span>' : '<span class="text-muted">' + esc(v['Team Leader'] || 'No team leader') + '</span>',
          chk, '<div class="row row--2" style="justify-content:flex-end">' + (r.errs.length && !r.excluded ? '<button class="btn btn--secondary btn--sm" type="button" data-fix="' + i + '">Fix</button>' : '') +
            '<button class="btn btn--ghost btn--sm" type="button" data-excl="' + i + '">' + (r.excluded ? 'Include' : 'Exclude') + '</button></div>'] };
      }), { fit: true, tdCls: { 3: 'table__td--wrap', 4: 'table__td--wrap', 5: 'table__td--action' } });
      return steps(['Upload', 'Review', 'Submit'], 2) +
        '<div class="kpi-grid kpi-grid--4">' + kpi('Rows in file', rows.length, esc(b.file.name)) + kpi('Ready', ready.length, 'Will be submitted') + kpi('With errors', bad.length, bad.length ? 'Fix or exclude' : 'None') + kpi('Excluded', ex.length, 'Left out of the batch') + '</div>' +
        card('Review rows', (view.length ? '<div class="card--table">' + tb + '</div>' : empty('check-circle', 'Nothing here', 'Choose another view.')),
          { flush: true, sub: 'Rows with errors are not submitted.', actions: seg }) +
        '<div class="row row--3 row--wrap"><button class="btn btn--secondary" type="button" data-restart>' + ic('upload') + 'Upload another file</button><span class="filter-bar__spacer"></span>' +
        (bad.length ? '<span class="text-sm text-muted">' + bad.length + (bad.length === 1 ? ' row has' : ' rows have') + ' errors and will be left out.</span>' : '') +
        '<button class="btn btn--primary" type="button" data-submit' + (ready.length ? '' : ' disabled') + '>' + (admin ? 'Save ' : 'Submit ') + ready.length + ' records</button></div>' + fixModal();
    }
    function fixModal() {
      var b = st.bulk; if (b.edit == null) return '';
      var r = b.rows[b.edit], ef = {}; r.errs.forEach(function (e) { ef[e.c] = e.m; });
      var lists = { Gender: DD.gender, PLWD: DD.plwd, 'RSO/CCD': DD.rso, Region: REGIONS, Role: D.roles, 'Call Centre': D.centres, Device: DD.device, Band: DD.band, Contract: DD.contract, 'Work Mode': DD.workMode, 'Initial Status': DD.status,
        'Team Leader': D.tls.filter(function (t) { return !r.v['Call Centre'] || t.station === r.v['Call Centre']; }).map(function (t) { return t.name; }) };
      var flds = BULK.map(function (c) {
        var v = r.v[c] || '', e = ef[c], id = 'fx-' + BULK.indexOf(c);
        var ctl = lists[c] ? '<label class="input select select--native' + (e ? ' input--error' : '') + '"><select class="select__control" id="' + id + '" data-fx="' + esc(c) + '"><option value="">Select</option>' +
          (lists[c].indexOf(v) < 0 && v ? '<option value="' + esc(v) + '" selected>' + esc(v) + '</option>' : '') + lists[c].map(function (o) { return '<option' + (o === v ? ' selected' : '') + '>' + esc(o) + '</option>'; }).join('') + '</select>' + ic('chevron-down', 'icon select__chevron') + '</label>'
          : '<label class="input' + (e ? ' input--error' : '') + '"><input class="input__control" id="' + id + '" data-fx="' + esc(c) + '" value="' + esc(v) + '"></label>';
        return '<div class="field"><label class="field__label" for="' + id + '">' + esc(c) + '</label>' + ctl + (e ? '<span class="field__hint field__hint--error">' + ic('alert-circle', 'icon icon--sm') + esc(e) + '</span>' : '') + '</div>';
      }).join('');
      return '<div class="modal-overlay modal-overlay--top"><div class="modal modal--wide" role="dialog" aria-modal="true" aria-labelledby="fx-title"><div class="modal__header"><span class="modal__icon modal__icon--error">' + ic('alert-circle') + '</span>' +
        '<div class="modal__titles"><h2 class="modal__title" id="fx-title">Fix row ' + (b.edit + 2) + '</h2><p class="modal__text">' + esc(r.v['Full Name'] || 'Unnamed') + ' · ' + r.errs.length + (r.errs.length === 1 ? ' error' : ' errors') + '</p></div>' +
        '<button class="btn btn--ghost btn--icon-only btn--sm modal__close" type="button" data-fxcancel aria-label="Close">' + ic('x') + '</button></div><div class="modal__body"><div class="form-grid">' + flds + '</div></div>' +
        '<div class="modal__footer"><button class="btn btn--secondary" type="button" data-fxcancel>Cancel</button><button class="btn btn--primary" type="button" data-fxsave>Save row</button></div></div></div>';
    }

    function render() {
      var keep = document.activeElement && document.activeElement.id;
      var tabs = '<nav class="tabs" aria-label="Registration type">' + [['individual', 'Individual', 'register.html'], ['bulk', 'Bulk upload', 'register--bulk.html']].map(function (x) {
        var on = st.mode === x[0];
        return '<a class="tabs__tab' + (on ? ' tabs__tab--active' : '') + '" href="' + x[2] + '" data-mode="' + x[0] + '"' + (on ? ' aria-current="page"' : '') + '>' + x[1] + '</a>';
      }).join('') + '</nav>';
      el.innerHTML = '<nav class="breadcrumb" aria-label="Breadcrumb"><a href="inventory.html">Workforce inventory</a>' + ic('chevron-right') + '<span aria-current="page">Register staff</span></nav>' +
        '<div class="page-header"><div class="page-header__titles"><h1 class="page-title">Register staff</h1><p class="page-subtitle">' + (st.mode === 'bulk' ? 'Upload many new staff from a spreadsheet.' : 'Add one new staff member.') + '</p></div></div>' + tabs +
        (st.mode === 'bulk' ? bulk() : individual());
      if (keep && document.getElementById(keep)) document.getElementById(keep).focus();
    }
    function readFile(file) {
      var b = st.bulk; b.file = { name: file.name }; b.err = null;
      if (!/\.(xlsx|csv)$/i.test(file.name)) { b.err = { err: 'format' }; render(); return; }
      b.busy = true; render();
      var done = function (raw) {
        b.busy = false; var t = tableFromRows(raw);
        if (t.err) { b.err = t; render(); return; }
        b.rows = validateBulk(t.rows); b.stage = 'review'; b.view = 'all'; render();
      };
      var fail = function () { b.busy = false; b.err = { err: 'read' }; render(); };
      if (/\.csv$/i.test(file.name)) file.text().then(function (t) { done(parseCsv(t.replace(/^﻿/, ''))); }, fail);
      else file.arrayBuffer().then(parseXlsx).then(done, fail);
    }

    el.addEventListener('input', function (e) {
      var k = e.target.getAttribute('data-f'); if (!k || e.target.tagName !== 'INPUT' || e.target.type === 'radio') return;
      st.f[k] = e.target.value;
      if (st.show && st.err && st.err[k]) { var ne = checkStep(st.f, st.step); if (!ne[k]) { delete st.err[k]; var fl = e.target.closest('.field'); fl.querySelector('.input').classList.remove('input--error'); var h = fl.querySelector('.field__hint--error'); if (h) h.remove(); } }
    });
    el.addEventListener('change', function (e) {
      var t = e.target, k = t.getAttribute('data-f');
      if (t.hasAttribute('data-file')) { if (t.files[0]) readFile(t.files[0]); return; }
      if (t.hasAttribute('data-fx')) { st.bulk.rows[st.bulk.edit].v[t.getAttribute('data-fx')] = t.value; return; }
      if (!k) return;
      st.f[k] = t.value;
      if (k === 'centre') st.f.tl = '';
      if (k === 'region') st.f.town = '';
      if (k === 'rso' && t.value === 'No') { st.f.region = st.f.town = st.f.loc = ''; }
      if (st.show) st.err = checkStep(st.f, st.step);
      if (t.type !== 'text' && t.type !== 'email' && t.type !== 'date') render();
      else document.querySelector('.card.span-4') && (document.querySelector('.card.span-4').outerHTML = summaryBox());
    });
    el.addEventListener('click', function (e) {
      var tab = e.target.closest('a[data-mode]');
      if (tab) { e.preventDefault(); st.mode = tab.getAttribute('data-mode'); try { history.replaceState(null, '', tab.getAttribute('href')); } catch (x) { /* file:// */ } render(); return; }
      var a = e.target.closest('button'); if (!a || a.disabled) return;
      if (a.hasAttribute('data-next') || a.hasAttribute('data-save')) {
        st.err = checkStep(st.f, st.step);
        if (Object.keys(st.err).length) { st.show = true; render(); var first = el.querySelector('[aria-invalid="true"], .input--error select, .field__hint--error'); if (first && first.focus) first.focus(); return; }
        st.show = false; st.f.id = st.f.id && st.f.id.toUpperCase();
        if (a.hasAttribute('data-save')) { st.step = 'done'; try { localStorage.removeItem('seg-register-draft'); } catch (x) { /* ignore */ } toast(admin ? 'Staff record saved' : 'Sent for approval', admin ? st.f.name + ' added.' : 'Admin has been notified.'); }
        else st.step += 1;
        render(); window.scrollTo(0, 0); return;
      }
      if (a.hasAttribute('data-back')) { st.step -= 1; st.show = false; render(); return; }
      if (a.hasAttribute('data-draft')) { try { localStorage.setItem('seg-register-draft', JSON.stringify(st.f)); } catch (x) { /* ignore */ } toast('Draft saved', 'It reopens when you come back to this page.'); return; }
      if (a.hasAttribute('data-discard')) { try { localStorage.removeItem('seg-register-draft'); } catch (x) { /* ignore */ } st.f = {}; st.draft = false; render(); return; }
      if (a.hasAttribute('data-again')) { st.f = {}; st.step = 1; st.show = false; render(); return; }
      if (a.hasAttribute('data-bview')) { st.bulk.view = a.getAttribute('data-bview'); render(); return; }
      if (a.hasAttribute('data-excl')) { var r = st.bulk.rows[+a.getAttribute('data-excl')]; r.excluded = !r.excluded; validateBulk(st.bulk.rows); render(); return; }
      if (a.hasAttribute('data-fix')) { st.bulk.edit = +a.getAttribute('data-fix'); st.bulk.snap = JSON.stringify(st.bulk.rows[st.bulk.edit].v); render(); var f1 = el.querySelector('.modal .input--error .input__control, .modal .input--error select'); if (f1) f1.focus(); return; }
      if (a.hasAttribute('data-fxcancel')) { if (st.bulk.snap) st.bulk.rows[st.bulk.edit].v = JSON.parse(st.bulk.snap); st.bulk.edit = null; render(); return; }
      if (a.hasAttribute('data-fxsave')) {
        el.querySelectorAll('[data-fx]').forEach(function (x) { st.bulk.rows[st.bulk.edit].v[x.getAttribute('data-fx')] = x.value.trim(); });
        var row = st.bulk.edit; validateBulk(st.bulk.rows); st.bulk.edit = null; render();
        var rr = st.bulk.rows[row]; toast(rr.errs.length ? 'Row ' + (row + 2) + ' still has errors' : 'Row ' + (row + 2) + ' is ready', rr.errs.length ? rr.errs[0].m : rr.v['Full Name'] + ' will be submitted.'); return;
      }
      if (a.hasAttribute('data-restart')) { st.bulk = { stage: 'upload', rows: null, file: null, err: null, view: 'all', edit: null }; render(); return; }
      if (a.hasAttribute('data-submit')) { submitBulk(); render(); window.scrollTo(0, 0); toast(admin ? 'Batch saved' : 'Batch sent for approval', st.bulk.batch.ref + ' · ' + (admin ? 'records added.' : 'Admin has been notified.')); return; }
    });
    el.addEventListener('keydown', function (e) { if (e.key === 'Escape' && st.bulk.edit != null) { el.querySelector('[data-fxcancel]').click(); } });
    el.addEventListener('dragover', function (e) { var d = e.target.closest('[data-drop]'); if (d) { e.preventDefault(); d.classList.add('dropzone--over'); } });
    el.addEventListener('dragleave', function (e) { var d = e.target.closest('[data-drop]'); if (d) d.classList.remove('dropzone--over'); });
    el.addEventListener('drop', function (e) { var d = e.target.closest('[data-drop]'); if (d) { e.preventDefault(); if (e.dataTransfer.files[0]) readFile(e.dataTransfer.files[0]); } });
    if (st.show) st.err = checkStep(st.f, st.step === 'done' ? 3 : st.step);
    render();
  }

  // ------------------------------------------------------------------ boot
  function boot() {
    document.querySelectorAll('[data-view]').forEach(function (el) {
      var preset = {}; try { preset = JSON.parse(el.getAttribute('data-preset') || '{}'); } catch (e) { /* ignore */ }
      var v = el.getAttribute('data-view');
      if (v === 'inventory') inventory(el, preset);
      else if (v === 'dashboard') dashboard(el, preset, el.getAttribute('data-tab') || 'overview');
      else if (v === 'reports') reports(el, preset);
      else if (v === 'movements') movements(el, preset);
      else if (v === 'findstaff') findStaff(el, preset);
      else if (v === 'profile') profile(el, preset, el.getAttribute('data-tab') || 'overview');
      else if (v === 'register') register(el, preset);
      else if (v === 'propose') propose(el, preset);
    });
  }
  // Scoped roles have fewer pages: drop links to pages they don't have (buttons go, other links become text).
  function fixLinks(root) {
    if (!SCOPE || !SCOPE.pages) return;
    root.querySelectorAll('main a[href], .drawer a[href]').forEach(function (a) {
      var h = a.getAttribute('href'); if (!h || /^(#|https?:|mailto:)/.test(h) || h.indexOf('/') >= 0) return;
      var file = h.split(/[?#]/)[0]; if (!file || SCOPE.pages.indexOf(file) >= 0) return;
      if (a.classList.contains('btn')) { a.remove(); return; }
      var t = document.createElement(a.classList.contains('kpi') ? 'div' : 'span'); t.className = a.className; t.innerHTML = a.innerHTML; a.replaceWith(t);
    });
  }
  if (SCOPE && SCOPE.pages) {
    new MutationObserver(function () { fixLinks(document); }).observe(document.body, { childList: true, subtree: true });
    document.addEventListener('DOMContentLoaded', function () { fixLinks(document); });
  }
  window.SEG_VIEWS = { population: population, asOf: asOf, reportData: reportData, REPORTS: REPORTS };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
