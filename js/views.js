/* Staff Segmentation: data-driven views.
   Pages built from window.SEG (js/data.js): Workforce inventory, Dashboard (7 tabs incl. Team leaders),
   Reports (ready-made report library) and Movements. A page opts in with
   <div data-view="inventory|dashboard|reports|movements" data-tab="…" data-preset='{…}'>.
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
    if (!CACHE[ym]) { var day = monthEnd(ym); CACHE[ym] = D.staff.map(function (s) { return asOf(s, day); }).filter(Boolean); }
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
    var n = href !== false ? '<a class="who__name" href="' + (href || 'profile.html') + '">' + esc(s.name) + '</a>' : '<span class="who__name">' + esc(s.name) + '</span>';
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
  var INV_KEYS = ['centre', 'family', 'area', 'role', 'core', 'secondary', 'tl', 'unitLead', 'bpLead', 'status', 'contract', 'mode', 'device', 'conn', 'gender', 'plwd', 'pip', 'rso', 'region'];
  function inventory(el, preset) {
    var q = readQuery(), st = { page: 1, open: !!preset.open, sel: {} };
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
          st.q ? 'Check the spelling, or search by staff ID. ' + (n ? 'Filters are also limiting this search.' : 'Filters are not limiting this search.') : 'Remove a filter to see more people.',
          '<button class="btn btn--secondary" type="button" data-clear="*">Clear search and filters</button><a class="btn btn--primary" href="inventory--register.html">Register staff</a>');
      } else {
        var allOn = shown.every(function (s) { return st.sel[s.id]; });
        var head = ['<input class="cb" type="checkbox" data-all aria-label="Select all on this page"' + (allOn ? ' checked' : '') + '>', 'Staff', 'Role and team', 'Core skill', 'Location', 'Status', '<span class="u-sr-only">Open</span>'];
        var body = shown.map(function (s) {
          var on = !!st.sel[s.id];
          var tags = (s.plwd ? ' <span class="badge badge--neutral" title="Person living with disability">' + ic('accessibility', 'icon icon--xs') + 'PLWD</span>' : '') +
            (s.pip === 'Yes' ? ' <span class="badge badge--warning badge--no-icon" title="On a performance improvement plan">PIP</span>' : '');
          var person = '<div class="who"><span class="avatar avatar--sm">' + initials(s.name) + '</span><div class="who__text"><span class="row row--2"><a class="who__name" href="profile.html">' + esc(s.name) + '</a>' + tags + '</span><span class="who__meta mono">' + s.id + '</span></div></div>';
          return { cls: on ? 'table__row--selected' : '', cells: [
            '<input class="cb" type="checkbox" data-id="' + s.id + '" aria-label="Select ' + esc(s.name) + '"' + (on ? ' checked' : '') + '>', person,
            '<span class="who__name">' + esc(s.role) + '</span><span class="table__sub">' + esc(s.family) + ' · ' + esc(s.tl) + '</span>',
            '<span class="who__name">' + esc(s.core) + '</span><span class="table__sub">' + (s.secondary ? esc(s.secondary) : 'No secondary skill') + '</span>',
            '<span class="who__name">' + s.centre + '</span><span class="table__sub">' + s.mode + ' · ' + esc(s.town) + '</span>', status(s.status),
            '<a class="btn btn--ghost btn--icon-only btn--sm" href="profile.html" aria-label="Open ' + esc(s.name) + '">' + ic('chevron-right') + '</a>'] };
        });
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
  var DASH_MORE = ['area', 'role', 'generalRole', 'core', 'status', 'contract', 'mode', 'device', 'tl', 'unitLead', 'gender', 'plwd', 'pip', 'region'];
  var DASH_KEYS = DASH_QUICK.concat(DASH_MORE);
  var DASH_TABS = [['overview', 'Overview', 'dashboard.html'], ['segmentation', 'Segmentation', 'dashboard--segmentation.html'],
    ['skills', 'Skills & gaps', 'dashboard--skills.html'], ['movements', 'Movements', 'dashboard--movements.html'],
    ['org', 'Org & locations', 'dashboard--org.html'], ['devices', 'Devices & connectivity', 'dashboard--devices.html'],
    ['tls', 'Team leaders', 'dashboard--team-leaders.html']];
  var MV_TYPE = function (m) {
    return { tl: 'Team leader change', mode: 'Work mode change', secondary: 'Secondary skill added', core: 'Core skill change', centre: 'Call centre transfer',
      contract: 'Contract conversion', join: 'New joiner', exit: 'Exit' }[m.field] || (m.field === 'pip' ? (m.to === 'Yes' ? 'PIP started' : 'PIP closed') : m.field === 'status' ? (m.to === 'Available' ? 'Returned to work' : m.to) : m.field);
  };
  var MV_GROUP = function (m) { return { tl: 'line', centre: 'line', status: 'leave', mode: 'skills', secondary: 'skills', core: 'skills', join: 'joiners', exit: 'joiners' }[m.field] || 'other'; };

  function dashboard(el, preset, tab) {
    var q = readQuery(), st = { open: !!preset.open, month: q.month || preset.month || MONTHS[0], tlPage: 1 };
    DASH_KEYS.forEach(function (k) { st[k] = q[k] != null ? q[k] : (preset[k] || ''); });

    function render() {
      var all = population(st.month), P = all.filter(function (s) { return matches(s, st); });
      var n = DASH_MORE.filter(function (k) { return st[k]; }).length;
      var qs = writeQuery(st, DASH_KEYS.concat(st.month !== MONTHS[0] ? ['month'] : []));
      var keep = qs ? '?' + qs : '';
      var bar = '<div class="card__bar"><div class="toolbar">' +
        '<div style="width:240px">' + selectHtml('family', st.family, optionsFor('family', all)) + '</div>' +
        '<div style="width:200px">' + selectHtml('centre', st.centre, optionsFor('centre', all)) + '</div>' +
        '<div style="width:230px"><label class="input select select--native">' + ic('calendar') + '<span class="u-sr-only">Snapshot month</span><select class="select__control" data-month>' +
        MONTHS.map(function (m, i) { return '<option value="' + m + '"' + (m === st.month ? ' selected' : '') + '>' + monthLabel(m) + (i ? '' : ' (today)') + '</option>'; }).join('') +
        '</select>' + ic('chevron-down', 'icon select__chevron') + '</label></div>' +
        '<button class="btn btn--secondary" type="button" data-toggle aria-expanded="' + st.open + '">' + ic('filter-lines') + (st.open ? 'Hide filters' : 'More filters') + (n ? '<span class="btn__count">' + n + '</span>' : '') + '</button>' +
        '<span class="grow"></span><span class="toolbar__count"><strong>' + P.length + '</strong> of ' + all.length + ' staff</span></div>' + chips(st, DASH_KEYS) + '</div>';
      if (st.open) bar += '<div class="filter-panel">' + DASH_MORE.map(function (k) { return field(FILTERS[k].label, selectHtml(k, st[k], optionsFor(k, all))); }).join('') +
        '<div class="filter-panel__foot"><button class="btn btn--ghost" type="button" data-clear="*">Reset</button><button class="btn btn--primary" type="button" data-toggle>Done</button></div></div>';
      var tabs = '<nav class="tabs" aria-label="Sections">' + DASH_TABS.map(function (t) {
        return '<a class="tabs__tab' + (t[0] === tab ? ' tabs__tab--active' : '') + '" href="' + t[2] + keep + '"' + (t[0] === tab ? ' aria-current="page"' : '') + '>' + t[1] + '</a>';
      }).join('') + '</nav>';
      el.innerHTML = '<section class="card" aria-label="Filters">' + bar + '</section>' + kpis(P, st, keep) + tabs + (P.length ? TAB[tab](P, st, all) : card('No staff in this selection', empty('filter-lines', 'No staff match these filters', 'Remove a filter or pick another month.', '<button class="btn btn--secondary" type="button" data-clear="*">Clear filters</button>'), { flush: true }));
      document.querySelectorAll('.page-header [data-keep-filters]').forEach(function (a) { a.href = a.getAttribute('data-keep-filters') + keep; });
    }
    el.addEventListener('change', function (e) {
      var t = e.target;
      if (t.dataset.filter) st[t.dataset.filter] = t.value;
      else if (t.hasAttribute('data-month')) st.month = t.value;
      else return;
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
  function kpis(P, st, keep) {
    var f = P.filter(function (s) { return s.gender === 'F'; }).length, avail = P.filter(function (s) { return s.status === 'Available'; }).length;
    var ids = {}; P.forEach(function (s) { ids[s.id] = 1; });
    var mv = D.movements.filter(function (m) { return inPeriod(m, st.month) && (ids[m.id] || m.field === 'exit'); });
    var joins = mv.filter(function (m) { return m.field === 'join' && ids[m.id]; }).length;
    var exits = mv.filter(function (m) { return m.field === 'exit' && matches(BYID[m.id], st); }).length;
    var tls = P.filter(function (s) { return s.role === 'Team Leader'; }).length, agents = P.filter(function (s) { return s.generalRole === 'Agent'; }).length;
    var reasons = countBy(P.filter(function (s) { return s.status !== 'Available'; }), 'status'), top = Object.keys(reasons).sort(function (a, b) { return reasons[b] - reasons[a]; })[0];
    var inv = function (extra) { var p = new URLSearchParams(keep.slice(1)); p.delete('month'); for (var k in extra) p.set(k, extra[k]); var s = p.toString(); return 'inventory.html' + (s ? '?' + s : ''); };
    return '<div class="kpi-grid">' +
      kpi('Total headcount', P.length, '<strong>' + f + '</strong> female · <strong>' + (P.length - f) + '</strong> male', inv({})) +
      kpi('Available', avail, pct(avail, P.length) + '% of staff', inv({ status: 'Available' })) +
      kpi('Unavailable', P.length - avail, top ? 'Most: ' + esc(top) + ' (' + reasons[top] + ')' : 'Everyone is available', inv({ status: 'unavailable' })) +
      kpi('Joined in ' + monthLabel(st.month).split(' ')[0], joins, exits + ' left this month', 'dashboard--movements.html' + keep) +
      kpi('On PIP', P.filter(function (s) { return s.pip === 'Yes'; }).length, P.filter(function (s) { return s.plwd; }).length + ' staff are PLWD', inv({ pip: 'Yes' })) +
      kpi('Team leaders', tls, tls ? 'Average ' + Math.round(agents / tls) + ' agents each' : 'None in this selection', 'dashboard--team-leaders.html' + keep) +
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
    var newNoSec = P.filter(function (s) { return s.start >= monthStart(st.month).slice(0, 8) + '01' && !s.secondary && s.comments.indexOf('New Joiner') >= 0; }).length;
    var att = [
      ['inbox', '3 changes waiting for approval', 'Oldest submitted yesterday at 16:30', 'requests.html', 'View'],
      ['clock', returning.length + ' staff return to work in the next 14 days', returning.slice(0, 2).map(function (m) { return ids[m.id].name + ' (' + fmtDate(m.end) + ')'; }).join(', ') || 'Nobody is due back', 'movements.html', 'View'],
      ['users', over.length + ' team leaders have more than 15 agents', over.slice(0, 2).join(', ') || 'Every team is within 15', 'dashboard--team-leaders.html', 'Review'],
      ['alert-triangle', pip + ' staff on a performance improvement plan', 'Check progress with their team leaders', 'inventory.html?pip=Yes', 'Review'],
      ['award', newNoSec + ' new joiners have no secondary skill', 'Plan cross-skilling once probation ends', 'inventory.html?secondary=none', 'Review']];
    var list = '<ul class="list">' + att.map(function (a) {
      return '<li class="list-item"><div class="who"><span class="notif__icon notif__icon--slot" style="width:36px;height:36px">' + ic(a[0], 'icon icon--sm') + '</span><div class="list-item__main"><span class="list-item__title">' + esc(a[1]) + '</span><span class="list-item__meta">' + esc(a[2]) + '</span></div></div><span></span><a class="btn btn--secondary btn--sm list-item__action" href="' + a[3] + '">' + a[4] + '</a></li>';
    }).join('') + '</ul>';
    var mode = D.centres.map(function (c) { var r = P.filter(function (s) { return s.centre === c; }); return [c, r.filter(function (s) { return s.mode === 'WFO'; }).length, r.filter(function (s) { return s.mode === 'WFH'; }).length]; });
    return '<div class="grid-dash">' + card('Availability by call centre', stacked(byC, ['Available', 'Unavailable']), { sub: 'Unavailable means on leave, secondment or suspension.', cls: 'span-7' }) +
      card('Workforce status', bars(statusItems, P.length), { sub: 'Each person counts once, by status on ' + fmtDate(day) + '.', cls: 'span-5' }) +
      card('Needs your attention', list, { sub: 'Things to act on this week.', flush: true, cls: 'span-7' }) +
      card('Work mode by call centre', stacked(mode, ['Office (WFO)', 'Home (WFH)']), { sub: 'Where each centre\'s staff work from.', cls: 'span-5' }) + '</div>';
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
      card('Headcount by family', bars(Object.keys(fam).sort(function (a, b) { return fam[b] - fam[a]; }).map(function (k) { return [k, fam[k]]; }), P.length), { sub: 'Families and their unit leads.', cls: 'span-6' }) +
      card('Headcount by functional area', bars(Object.keys(area).sort(function (a, b) { return area[b] - area[a]; }).map(function (k) { return [k, area[k]]; }), P.length), { sub: 'Voice, digital, back office, support and leadership.', cls: 'span-6' }) +
      card('Staff in every role per call centre', '<div class="card--table">' + matrixTable(['Role'].concat(D.centres).concat(['Total']), matrix(P, 'role', roles, 'centre', D.centres)) + '</div>', { sub: 'From the Summaries sheet.', flush: true, cls: 'span-12' }) +
      card('Headcount by general role', cols(['Agent', 'Team Leader', 'Support', 'Management'].map(function (k) { return [k, gr[k] || 0]; })), { sub: 'Agents, team leaders, support and management.', cls: 'span-4' }) +
      card('Gender', donut(f, P.length - f, 'staff', 'Female', 'Male'), { cls: 'span-4' }) +
      card('Contract type', donut(P.length - ftc, ftc, 'staff', 'FTE (full term)', 'FTC (fixed term)'), { cls: 'span-4' }) +
      card('Family by gender and contract', '<div class="card--table">' + table(['Family', 'Female FTE', 'Female FTC', 'Male FTE', 'Male FTC', 'Total'], famT, { num: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 }, fit: true, foot: ['Total', sum(1), sum(2), sum(3), sum(4), sum(5)].map(String) }) + '</div>', { sub: 'From the Summaries sheet.', flush: true, cls: 'span-12' }) +
      '</div>';
  };
  function skillRows(P) {
    var skills = sortStr(uniq(P.map(function (s) { return s.core; })));
    return skills.map(function (k) {
      var r = P.filter(function (s) { return s.core === k; }), a = r.filter(function (s) { return s.status === 'Available'; }).length;
      return { skill: k, total: r.length, avail: a, rows: r };
    }).sort(function (x, y) { return y.total - x.total; });
  }
  TAB.skills = function (P) {
    var sk = skillRows(P);
    var avT = table(['Core skill', 'Headcount', 'Available', 'Unavailable', 'Availability'], sk.map(function (k) {
      return ['<span class="who__name">' + esc(k.skill) + '</span>', String(k.total), String(k.avail), String(k.total - k.avail), meter(k.avail, k.total, 85)];
    }), { num: { 1: 1, 2: 1, 3: 1 }, fit: true });
    var reasons = UNAV.filter(function (r) { return P.some(function (s) { return s.status === r; }); });
    var un = matrix(P.filter(function (s) { return s.status !== 'Available'; }), 'core', sk.map(function (k) { return k.skill; }), 'status', reasons, { hideZero: true });
    var sec = countBy(P.filter(function (s) { return s.secondary; }), 'secondary');
    var withSec = P.filter(function (s) { return s.secondary; }).length;
    return '<div class="grid-dash">' +
      card('Availability per core skill', '<div class="card--table">' + avT + '</div>', { sub: 'Below 85% available is highlighted.', flush: true, cls: 'span-12' }) +
      card('Unavailable staff per core skill, by reason', un.rows.length ? '<div class="card--table">' + matrixTable(['Core skill'].concat(reasons).concat(['Total']), un) + '</div>' : empty('check-circle', 'Everyone is available', 'Nobody in this selection is away.'), { sub: 'Why people with each skill are away.', flush: true, cls: 'span-12' }) +
      card('Staff by core skill', bars(sk.map(function (k) { return [k.skill, k.total]; }), P.length), { sub: 'Each person has one core skill.', cls: 'span-6' }) +
      card('Secondary skills held', bars(Object.keys(sec).sort(function (a, b) { return sec[b] - sec[a]; }).slice(0, 12).map(function (k) { return [k, sec[k]]; }), withSec) +
        '<p class="note" style="margin-top:16px">' + ic('check-circle') + withSec + ' of ' + P.length + ' staff have a secondary skill.</p>', { sub: 'Cross-skilling coverage, top 12.', cls: 'span-6' }) +
      '</div>';
  };
  function mvTable(list, link) {
    return table(['Staff', 'Change', 'From → to', 'Effective', 'Ends', 'Approved by'], list.map(function (m) {
      var s = BYID[m.id];
      var to = m.field === 'pip' ? (m.to === 'Yes' ? 'On PIP' : 'Off PIP') : m.to, frm = m.field === 'pip' ? (m.frm === 'Yes' ? 'On PIP' : 'Off PIP') : m.frm;
      var change = m.field === 'join' ? '<span class="who__meta">Joined as ' + esc(m.to) + '</span>' : m.field === 'exit' ? '<span class="who__meta">' + esc(m.reason) + '</span>' :
        '<span class="diff"><span class="diff__before">' + esc(frm || 'None') + '</span>' + ic('arrow-right') + '<span class="diff__after">' + esc(to || 'None') + '</span></span>';
      var kind = m.field === 'status' && m.to !== 'Available' ? badge('warning', MV_TYPE(m), 'clock') : m.field === 'exit' ? badge('neutral', 'Exit', 'x') : m.field === 'join' ? badge('success', 'New joiner', 'users-plus') : badge('neutral', MV_TYPE(m));
      return [who(s, s.id + ' · ' + s.centre, link === false ? false : 'profile.html'), kind, change, fmtDate(m.date), m.end ? fmtDate(m.end) : '—', esc(m.by)];
    }), { fit: true, tdCls: { 2: 'table__td--wrap' } });
  }
  TAB.movements = function (P, st) {
    var ids = {}; P.forEach(function (s) { ids[s.id] = 1; });
    var end = monthEnd(st.month), start = MONTHS[MONTHS.length - 1] + '-01';
    var mv = D.movements.filter(function (m) { return m.date <= end && m.date >= start && (ids[m.id] || (m.field === 'exit' && matches(BYID[m.id], st))); });
    var months = MONTHS.slice().reverse().filter(function (m) { return m <= st.month; });
    var per = months.map(function (m) { return [monthLabel(m).split(' ')[0], mv.filter(function (x) { return inPeriod(x, m); }).length]; });
    var types = countBy(mv, MV_TYPE), c = function (f) { return mv.filter(f).length; };
    return '<div class="kpi-grid kpi-grid--4">' + kpi('Movements since Jun 2026', mv.length, 'Approved changes in this selection', 'movements.html') +
      kpi('Team leader changes', c(function (m) { return m.field === 'tl'; }), 'Reporting-line moves and reshuffles') +
      kpi('Joiners and exits', c(function (m) { return m.field === 'join'; }) + ' / ' + c(function (m) { return m.field === 'exit'; }), 'Joined / left in the period') +
      kpi('Leave started', c(function (m) { return m.field === 'status' && m.to !== 'Available'; }), c(function (m) { return m.field === 'status' && m.to === 'Available'; }) + ' returned to work') + '</div>' +
      '<div class="grid-dash">' + card('Movements per month', cols(per), { sub: 'Every approved change, by effective month.', cls: 'span-6' }) +
      card('Movements by type', bars(Object.keys(types).sort(function (a, b) { return types[b] - types[a]; }).slice(0, 8).map(function (k) { return [k, types[k]]; }), mv.length), { sub: 'Top 8 types.', cls: 'span-6' }) +
      card('Recent movements', '<div class="card--table">' + mvTable(mv.slice(0, 8)) + '</div>', { sub: 'Newest first.', flush: true, cls: 'span-12', actions: '<a class="btn btn--secondary btn--sm" href="movements.html">View all movements</a>' }) + '</div>';
  };
  TAB.org = function (P) {
    var bps = sortStr(uniq(P.map(function (s) { return s.bpLead; })));
    var nodes = D.families.filter(function (f) { return P.some(function (s) { return s.family === f; }); }).map(function (f) {
      var r = P.filter(function (s) { return s.family === f; }), tl = r.filter(function (s) { return s.role === 'Team Leader'; }).length;
      return '<div class="org__node"><div class="org__node-head"><span class="org__area">' + esc(f) + '</span>' + badge('neutral', r.length + ' staff') + '</div>' +
        '<span class="who__meta">Unit lead: ' + esc(r[0].unitLead) + '</span><span class="who__meta">BP lead: ' + esc(r[0].bpLead) + '</span><span class="who__meta">' + tl + ' team leaders · ' + uniq(r.map(function (s) { return s.centre; })).join(', ') + '</span></div>';
    }).join('');
    var tree = '<div class="org"><div class="org__root"><span class="avatar">' + initials(D.head) + '</span><div class="who__text"><span class="who__name">' + esc(D.head) + '</span><span class="who__meta">Head of Department, Customer Experience · ' + P.length + ' staff · BP leads: ' + esc(bps.join(', ')) + '</span></div></div><div class="org__grid">' + nodes + '</div></div>';
    var loc = matrix(P, 'generalRole', ['Agent', 'Team Leader', 'Support', 'Management'], 'centre', D.centres);
    var reg = countBy(P, 'region'), town = countBy(P, 'town');
    return card('Reporting structure', tree, { sub: 'Agent → Team leader → Ops manager → Unit lead → BP lead → Head of Department.' }) +
      card('Staff by location', '<div class="card--table">' + matrixTable(['General role'].concat(D.centres).concat(['Total']), loc) + '</div>', { sub: 'Headcount per call centre.', flush: true }) +
      '<div class="grid-dash">' + card('Headcount by region', bars(Object.keys(reg).sort(function (a, b) { return reg[b] - reg[a]; }).map(function (k) { return [k, reg[k]]; }), P.length), { sub: 'Where staff live.', cls: 'span-6' }) +
      card('Top towns', bars(Object.keys(town).sort(function (a, b) { return town[b] - town[a]; }).slice(0, 8).map(function (k) { return [k, town[k]]; }), P.length), { sub: 'Eight largest.', cls: 'span-6' }) + '</div>';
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
    return '<div class="grid-dash">' + card('Devices for WFH staff', donut(lap, H.length - lap, 'WFH staff', 'Laptop', 'VDI (virtual desktop)'), { sub: H.length + ' of ' + P.length + ' staff work from home.', cls: 'span-5' }) +
      card('Internet connections for WFH staff', bars(net, H.length) + '<p class="note" style="margin-top:16px">' + ic('check-circle') + H.filter(function (s) { return s.conn; }).length + ' of ' + H.length + ' WFH staff have a connection recorded.</p>', { sub: 'Connection type per person.', cls: 'span-7' }) +
      card('WFH devices by call centre', '<div class="card--table">' + matrixTable(['Device'].concat(D.centres).concat(['Total']), dev) + '</div>', { flush: true, cls: 'span-6' }) +
      card('WFH connections by call centre', '<div class="card--table">' + matrixTable(['Connection'].concat(D.centres).concat(['Total']), con) + '</div>', { flush: true, cls: 'span-6' }) +
      card('Accessibility and special equipment', pl.length ? '<div class="card--table">' + plT + '</div>' : empty('accessibility', 'No PLWD staff in this selection', 'Change the filters to see accommodation records.'), { sub: pl.length + ' staff (PLWD). Visible to WFM and Admin only.', flush: true, cls: 'span-12' }) + '</div>';
  };
  function tlRows(P, st) {
    var agents = P.filter(function (s) { return s.generalRole === 'Agent'; });
    var load = countBy(agents, 'tl');
    var inPop = {}; P.forEach(function (s) { inPop[s.name] = 1; });
    return D.tls.filter(function (t) {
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
    var t = table(['Station', 'Name', 'Segment', 'Number of agents', 'Ops manager', 'Gender'], rows.slice((st.tlPage - 1) * PER, st.tlPage * PER).map(function (r) {
      var s = BYID[r.t.id] || { name: r.t.name, id: '' };
      return [r.t.station, who(s, s.id + ' · ' + r.t.station), esc(r.t.segment), meter(r.agents, 15) + (r.agents > 15 ? ' ' + badge('warning', 'Over 15', 'alert-triangle') : ''), esc(r.t.opsManager), GENDER[r.t.gender]];
    }), { fit: true, tdCls: { 3: 'table__td--meter' } });
    return '<div class="kpi-grid kpi-grid--4">' + kpi('Team leaders', rows.length, f + ' female · ' + (rows.length - f) + ' male') +
      kpi('Agents covered', total, 'Agents reporting to these team leaders') + kpi('Average team size', rows.length ? Math.round(total / rows.length) : 0, 'Agents per team leader') +
      kpi('Above 15 agents', over, over ? 'Consider a reshuffle' : 'Every team is within 15', 'inventory.html') + '</div>' +
      card("Team leaders (TL's Data)", rows.length ? '<div class="card--table">' + t + '</div>' + pager(st.tlPage, PER, rows.length, 'data-tlpage') : empty('users', 'No team leaders in this selection', 'Change the call centre or family filter.'),
        { sub: 'Station, segment, agents and ops manager for every team leader. Number of agents counts current direct reports.', flush: true, actions: '<a class="btn btn--secondary btn--sm" href="reports.html?r=tls">' + ic('download') + 'Export</a>' }) +
      '<div class="grid-dash">' + card('Team leaders by segment', bars(Object.keys(seg).sort(function (a, b) { return seg[b] - seg[a]; }).map(function (k) { return [k, seg[k]]; }), rows.length), { cls: 'span-6' }) +
      card('Agents per team leader', bars(rows.slice().sort(function (a, b) { return b.agents - a.agents; }).slice(0, 10).map(function (r) { return [r.t.name, r.agents]; })), { sub: 'Ten largest teams.', cls: 'span-6' }) +
      card('Team leaders by station', cols(sta), { cls: 'span-6' }) + card('Team leader gender', donut(f, rows.length - f, 'team leaders', 'Female', 'Male'), { cls: 'span-6' }) + '</div>';
  };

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
    if (key === 'tls') { var t = tlRows(P, st); return { head: ['Station', 'Name', 'Segment', 'Number of agents', 'Ops manager', 'Gender'], rows: t.map(function (r) { return [r.t.station, r.t.name, r.t.segment, r.agents, r.t.opsManager, GENDER[r.t.gender]]; }),
      foot: ['Total', t.length + ' team leaders', '', sum(t.map(function (r) { return [0, 0, 0, r.agents]; }), 3), '', ''], num: [false, false, false, true, false, false] }; }
    if (key === 'org') { var fams = D.families.filter(function (f) { return P.some(function (s) { return s.family === f; }); });
      return withTotal(['Family', 'Unit lead', 'BP lead', 'Team leaders', 'Agents'].concat(D.centres).concat(['Total']), fams.map(function (f) {
        var r = P.filter(function (s) { return s.family === f; });
        return [f, r[0].unitLead, r[0].bpLead, r.filter(function (s) { return s.role === 'Team Leader'; }).length, r.filter(function (s) { return s.generalRole === 'Agent'; }).length].concat(D.centres.map(function (c) { return r.filter(function (s) { return s.centre === c; }).length; })).concat([r.length]);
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
      if (!R.rows.length) body = empty('reports', 'Nothing to report', 'No records match this month and these filters. Pick another month or clear a filter.', '<button class="btn btn--secondary" type="button" data-clear="*">Clear filters</button>');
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
        : empty('swap', st.q ? 'No movements match “' + st.q + '”' : 'No movements in this period', 'Try a longer period, another call centre or a different search.', '<button class="btn btn--secondary" type="button" data-reset>Show the last 6 months</button><a class="btn btn--primary" href="movements--log.html">Log movement</a>');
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

  // ------------------------------------------------------------------ boot
  function boot() {
    document.querySelectorAll('[data-view]').forEach(function (el) {
      var preset = {}; try { preset = JSON.parse(el.getAttribute('data-preset') || '{}'); } catch (e) { /* ignore */ }
      var v = el.getAttribute('data-view');
      if (v === 'inventory') inventory(el, preset);
      else if (v === 'dashboard') dashboard(el, preset, el.getAttribute('data-tab') || 'overview');
      else if (v === 'reports') reports(el, preset);
      else if (v === 'movements') movements(el, preset);
    });
  }
  window.SEG_VIEWS = { population: population, asOf: asOf, reportData: reportData, REPORTS: REPORTS };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
