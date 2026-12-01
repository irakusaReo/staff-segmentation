// Runs inside the browser page (Playwright page.evaluate). Walks the rendered DOM
// and returns a compact layout tree that figma/builder.js turns into Figma nodes.
// Positions are relative to the parent node. Layout hints (L) describe the CSS
// flex/grid/block flow; the builder applies them as auto layout and falls back to
// absolute positions wherever the result would not match the browser.
// eslint-disable-next-line no-unused-vars
function serializePage(rootSelector) {
  const root = document.querySelector(rootSelector || 'body');
  const q = v => Math.round(v * 2) / 2;
  const px = v => (v && v !== 'normal' && v !== 'auto') ? parseFloat(v) || 0 : 0;
  const imgs = new Set();
  // DIRA PRO parts that become shared components in Figma (see builder.js PARTS)
  const PARTS = / (btn|badge|input|field|toggle|avatar|who|tabs__tab|sidenav__link|sidenav|app-header|kpi|alert|toast|empty-state|breadcrumb|pagination|page-header|card__header|modal|drawer|meter|chip|skeleton|notif__icon|empty-state__icon|modal__icon|steps|table__th|legend__item|perm) /;

  function col(c) {
    if (!c) return null;
    const m = c.match(/rgba?\(([^)]+)\)/);
    if (!m) return null;
    const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
    const a = p.length > 3 ? p[3] : 1;
    if (!a) return null;
    const h = v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
    return '#' + h(p[0]) + h(p[1]) + h(p[2]) + (a < 1 ? h(a * 255) : '');
  }
  function splitTop(s) { // split on commas outside parentheses
    const out = []; let d = 0, cur = '';
    for (const ch of s) { if (ch === '(') d++; if (ch === ')') d--; if (ch === ',' && !d) { out.push(cur); cur = ''; } else cur += ch; }
    if (cur.trim()) out.push(cur); return out.map(x => x.trim());
  }
  function shadows(s) {
    if (!s || s === 'none') return null;
    const out = [];
    for (const part of splitTop(s)) {
      const cm = part.match(/rgba?\([^)]+\)/); const c = cm ? col(cm[0]) : null;
      if (!c) continue;
      const nums = part.replace(cm[0], '').match(/-?[\d.]+px|-?[\d.]+(?=\s|$)/g) || [];
      const v = nums.map(parseFloat);
      out.push([v[0] || 0, v[1] || 0, v[2] || 0, v[3] || 0, c, /inset/.test(part) ? 1 : 0]);
    }
    return out.length ? out : null;
  }
  function name(el) {
    const c = (el.getAttribute('class') || '').trim().split(/\s+/)[0];
    return c || el.tagName.toLowerCase();
  }
  function hidden(el, cs) {
    if (cs.display === 'none' || cs.visibility === 'hidden' || cs.visibility === 'collapse') return true;
    if (parseFloat(cs.opacity) === 0) return true;
    if (cs.clip && cs.clip.startsWith('rect(0')) return true;
    if (cs.clipPath && cs.clipPath.startsWith('inset(50%')) return true;
    return false;
  }
  function boxProps(el, cs, r, w, h) {
    const n = {};
    const bg = col(cs.backgroundColor); if (bg) n.f = bg;
    const sides = ['Top', 'Right', 'Bottom', 'Left'];
    const bw = sides.map(s => cs['border' + s + 'Style'] !== 'none' ? px(cs['border' + s + 'Width']) : 0);
    if (bw.some(Boolean)) {
      const i = bw.findIndex(Boolean);
      const sc = col(cs['border' + sides[i] + 'Color']);
      if (sc) { n.sw = bw.map(q); n.sc = sc; }
    }
    const rad = ['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft'].map(k => {
      const v = cs['border' + k + 'Radius'];
      if (!v) return 0;
      const f = parseFloat(v);
      return v.endsWith('%') ? f / 100 * Math.min(w, h) : Math.min(f, Math.min(w, h) / 2);
    });
    if (rad.some(Boolean)) n.r = rad.map(q);
    const sh = shadows(cs.boxShadow); if (sh) n.sh = sh;
    const o = parseFloat(cs.opacity); if (o < 1) n.o = o;
    if (['hidden', 'auto', 'scroll', 'clip'].includes(cs.overflowX) || ['hidden', 'auto', 'scroll', 'clip'].includes(cs.overflowY)) n.k = 1;
    return n;
  }
  const hasBox = n => !!(n.f || n.sw || n.sh);
  function isPlainInline(el) {
    if (el.nodeType === 3) return true;
    if (el.nodeType !== 1) return false;
    const cs = getComputedStyle(el);
    if (hidden(el, cs)) return true;
    if (cs.display !== 'inline') return false;
    if (cs.position === 'absolute' || cs.position === 'fixed') return false;
    if (['SVG', 'svg', 'IMG', 'INPUT', 'TEXTAREA', 'BR'].includes(el.tagName)) return el.tagName === 'BR';
    const b = boxProps(el, cs, null, 10, 10);
    if (b.f || b.sw || px(cs.paddingLeft) || px(cs.paddingRight)) return false;
    return [...el.childNodes].every(isPlainInline);
  }
  function lineHeight(cs) {
    const fs = px(cs.fontSize);
    return cs.lineHeight === 'normal' ? q(fs * 1.21) : q(px(cs.lineHeight));
  }
  function fontOf(cs) {
    const fam = cs.fontFamily.split(',')[0].replace(/["']/g, '').trim();
    return fam;
  }
  // Build a text node from a run of DOM nodes (text nodes and plain inline elements).
  function textRun(nodes, container, pr) {
    const segs = [];
    function walk(nd) {
      if (nd.nodeType === 3) {
        const pe = nd.parentElement; const cs = getComputedStyle(pe);
        if (hidden(pe, cs)) return;
        let t = nd.textContent;
        if (!/pre/.test(cs.whiteSpace)) t = t.replace(/\s+/g, ' ');
        if (cs.textTransform === 'uppercase') t = t.toUpperCase();
        else if (cs.textTransform === 'capitalize') t = t.replace(/\b\w/g, c => c.toUpperCase());
        if (!t) return;
        const dec = cs.textDecorationLine || '';
        segs.push({ c: t, fs: q(px(cs.fontSize)), fw: +cs.fontWeight || 400, col: col(cs.color) || '#000000',
          ls: px(cs.letterSpacing) || 0, td: /line-through/.test(dec) ? 'S' : /underline/.test(dec) ? 'U' : '', it: cs.fontStyle === 'italic' ? 1 : 0, ff: fontOf(cs) });
      } else if (nd.nodeType === 1) {
        if (nd.tagName === 'BR') { segs.push({ c: '\n', br: 1 }); return; }
        const cs = getComputedStyle(nd); if (hidden(nd, cs)) return;
        nd.childNodes.forEach(walk);
      }
    }
    nodes.forEach(walk);
    // merge and trim
    let full = segs.map(s => s.c).join('');
    const lead = full.length - full.replace(/^\s+/, '').length;
    full = full.trim();
    if (!full) return null;
    // trim segments to match
    let skip = lead, out = [], acc = 0;
    for (const s of segs) {
      let c = s.c;
      if (skip) { const k = Math.min(skip, c.length); c = c.slice(k); skip -= k; }
      if (!c) continue;
      if (acc + c.length > full.length) c = c.slice(0, full.length - acc);
      if (!c) continue;
      const prev = out[out.length - 1];
      const same = prev && !s.br && !prev.br && prev.fs === s.fs && prev.fw === s.fw && prev.col === s.col && prev.td === s.td && prev.it === s.it && prev.ls === s.ls && prev.ff === s.ff;
      if (same) prev.c += c; else out.push({ ...s, c });
      acc += c.length;
    }
    for (const s of out) if (s.br) { const p = out[out.indexOf(s) - 1]; Object.assign(s, p ? { ...p, c: '\n', br: undefined } : { c: '\n' }); }
    // geometry
    const range = document.createRange();
    range.setStartBefore(nodes[0]); range.setEndAfter(nodes[nodes.length - 1]);
    const rects = [...range.getClientRects()].filter(r => r.width > 0.5 && r.height > 0.5);
    if (!rects.length) return null;
    const L = Math.min(...rects.map(r => r.left)), T = Math.min(...rects.map(r => r.top));
    const Rr = Math.max(...rects.map(r => r.right)), B = Math.max(...rects.map(r => r.bottom));
    const ccs = getComputedStyle(container);
    const lh = lineHeight(ccs);
    const lines = new Set(rects.map(r => Math.round((r.top + r.bottom) / 2 / Math.max(lh, 1)))).size;
    const fs0 = out[0].fs || 14;
    const glyph = Math.min(...rects.map(r => r.height));
    const top = T - Math.max(0, (lh - glyph) / 2);
    const al = { center: 'C', right: 'R', end: 'R' }[ccs.textAlign] || 'L';
    const n = { t: 'T', x: q(L - pr.left), y: q(top - pr.top), w: q(Rr - L), h: q(Math.max(lines * lh, B - T)), lh, s: out };
    if (lines > 1) {
      n.ml = 1;
      const cr = container.getBoundingClientRect();
      const inner = cr.width - px(ccs.paddingLeft) - px(ccs.paddingRight) - px(ccs.borderLeftWidth) - px(ccs.borderRightWidth);
      if (getComputedStyle(container).display.includes('flex') === false && inner >= n.w) { n.w = q(inner); n.x = q(cr.left + px(ccs.paddingLeft) + px(ccs.borderLeftWidth) - pr.left); }
      else n.w = q(n.w + 2);
    }
    if (al !== 'L') n.al = al;
    if (fs0 && !lh) n.lh = q(fs0 * 1.2);
    return n;
  }

  function layoutHint(cs, children) {
    const d = cs.display;
    const pad = ['Top', 'Right', 'Bottom', 'Left'].map(s => q(px(cs['padding' + s]) + (cs['border' + s + 'Style'] !== 'none' ? px(cs['border' + s + 'Width']) : 0)));
    const J = { 'flex-start': 'MIN', start: 'MIN', normal: 'MIN', left: 'MIN', center: 'CENTER', 'flex-end': 'MAX', end: 'MAX', right: 'MAX', 'space-between': 'SB' };
    const A = { center: 'CENTER', 'flex-end': 'MAX', end: 'MAX', baseline: 'BASELINE' };
    if (d === 'flex' || d === 'inline-flex') {
      const H = cs.flexDirection.startsWith('row');
      if (cs.flexDirection.endsWith('reverse')) return null;
      const L = { d: H ? 'H' : 'V', p: pad, g: q(px(H ? cs.columnGap : cs.rowGap)), j: J[cs.justifyContent] || 'MIN', a: A[cs.alignItems] || 'MIN' };
      if (L.j === 'MIN' && cs.justifyContent !== 'normal' && !J[cs.justifyContent]) return null;
      if (cs.flexWrap === 'wrap') { L.w = 1; L.cg = q(px(H ? cs.rowGap : cs.columnGap)); }
      if (L.a === 'BASELINE' && !H) L.a = 'MIN';
      return L;
    }
    if (d === 'grid' || d === 'inline-grid') {
      const cols = cs.gridTemplateColumns.split(' ').length;
      if (cols <= 1) return { d: 'V', p: pad, g: q(px(cs.rowGap)), j: 'MIN', a: 'MIN' };
      return { d: 'H', p: pad, g: q(px(cs.columnGap)), j: 'MIN', a: 'MIN', w: 1, cg: q(px(cs.rowGap)) };
    }
    if (d === 'block' || d === 'list-item' || d === 'flow-root' || d === 'inline-block' || d === 'table-cell') {
      return { d: 'V', p: pad, g: 'auto', j: 'MIN', a: 'MIN' };
    }
    return null;
  }

  function pseudo(el, cs, r, which) {
    const ps = getComputedStyle(el, which);
    if (!ps || ps.content === 'none' || ps.content === 'normal' || ps.display === 'none') return null;
    const bg = col(ps.backgroundColor); if (!bg) return null;
    const w = px(ps.width), h = px(ps.height);
    if (!w || !h) return null;
    if (ps.position !== 'absolute') return null;
    const x = px(cs.borderLeftWidth) + px(ps.left), y = px(cs.borderTopWidth) + px(ps.top);
    return { t: 'F', n: which.replace(/:/g, ''), x: q(x), y: q(y), w: q(w), h: q(h), f: bg, ab: 1, r: ps.borderRadius && parseFloat(ps.borderRadius) ? [1, 1, 1, 1].map(() => q(parseFloat(ps.borderRadius))) : undefined };
  }

  function el2node(el, pr) {
    const cs = getComputedStyle(el);
    if (hidden(el, cs)) return null;
    const r = el.getBoundingClientRect();
    const tag = el.tagName.toLowerCase();
    const abs = cs.position === 'absolute' || cs.position === 'fixed';
    const base = { x: q(r.left - pr.left), y: q(r.top - pr.top), w: q(r.width), h: q(r.height) };
    if (r.width < 1 && r.height < 1 && !abs) return null;
    if (r.right < -5 || r.bottom < -5) return null;
    if (tag === 'svg') {
      const color = cs.color;
      const c = el.cloneNode(true);
      c.removeAttribute('class'); c.setAttribute('width', r.width); c.setAttribute('height', r.height);
      c.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
      let s = c.outerHTML.replace(/currentColor/g, color);
      const sc = cs.stroke && cs.stroke !== 'none' && !c.getAttribute('stroke') ? cs.stroke : null;
      if (sc) s = s.replace('<svg', `<svg stroke="${sc}"`);
      return { t: 'S', n: 'Icon', ic: el.getAttribute('data-icon') || undefined, ...base, svg: s, ab: abs ? 1 : undefined };
    }
    if (tag === 'img') { imgs.add(el.getAttribute('src')); return { t: 'I', n: el.getAttribute('alt') || 'Image', ...base, src: el.getAttribute('src'), ab: abs ? 1 : undefined }; }
    if (tag === 'input' && el.type === 'hidden') return null;
    if (tag === 'input' && (el.type === 'checkbox' || el.type === 'radio')) {
      // native controls don't paint as boxes: draw the DIRA PRO checkbox
      const on = el.checked, dis = el.disabled;
      const brand = col(cs.accentColor) || '#2D8F30';
      const box = { t: 'F', n: 'cb', cl: 'cb' + (on ? ' cb--checked' : '') + (dis ? ' cb--disabled' : ''), ...base,
        f: on ? brand : (dis ? '#F5F5F5' : '#FFFFFF'), sw: on ? undefined : [1, 1, 1, 1], sc: on ? undefined : '#D5D7DA',
        r: el.type === 'radio' ? [10, 10, 10, 10] : [4, 4, 4, 4] };
      if (abs) box.ab = 1;
      if (on) box.c = [{ t: 'S', n: 'Icon', ic: 'check', x: q(r.width * 0.15), y: q(r.height * 0.15), w: q(r.width * 0.7), h: q(r.height * 0.7),
        svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${r.width * 0.7}" height="${r.height * 0.7}" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>` }];
      return box;
    }
    const n = { t: 'F', n: name(el), ...base, ...boxProps(el, cs, r, r.width, r.height) };
    if (parseFloat(cs.flexGrow) > 0) n.gr = 1;
    const clist = (el.getAttribute('class') || '').trim();
    if (clist && PARTS.test(' ' + clist + ' ')) n.cl = clist;
    if (abs) n.ab = 1;
    if (el.classList.contains('donut')) {
      const pct = parseFloat(cs.getPropertyValue('--pct')) || 0;
      n.do = pct; delete n.f;
    }
    const kids = [];
    const pb = pseudo(el, cs, r, '::before'); if (pb) kids.push(pb);
    if (tag === 'input' || tag === 'textarea') {
      const val = el.value || el.getAttribute('placeholder') || '';
      if (val) {
        const ph = !el.value; const pcs = ph ? getComputedStyle(el, '::placeholder') : cs;
        const lh = lineHeight(cs);
        const padL = px(cs.paddingLeft) + px(cs.borderLeftWidth);
        kids.push({ t: 'T', x: q(padL), y: q((r.height - lh) / 2), w: q(r.width - padL - px(cs.paddingRight)), h: lh, lh,
          s: [{ c: val, fs: q(px(cs.fontSize)), fw: +cs.fontWeight || 400, col: col(pcs.color) || '#717680', ls: 0, td: '', it: 0, ff: fontOf(cs) }], clip: 1 });
      }
    }
    const flexish = /flex|grid/.test(cs.display);
    const childNodes = [...el.childNodes];
    let run = [];
    const flush = () => {
      if (!run.length) return;
      if (run.some(nd => nd.nodeType === 1 || nd.textContent.trim())) { const t = textRun(run, el, r); if (t) kids.push(t); }
      run = [];
    };
    for (const nd of childNodes) {
      if (nd.nodeType === 8) continue;
      if (nd.nodeType === 3) {
        if (flexish) { if (nd.textContent.trim()) { const t = textRun([nd], el, r); if (t) kids.push(t); } }
        else run.push(nd);
        continue;
      }
      if (nd.nodeType !== 1) continue;
      if (!flexish && isPlainInline(nd)) { run.push(nd); continue; }
      flush();
      // A box-less element holding only text becomes a text node directly.
      const ccs = getComputedStyle(nd);
      if (hidden(nd, ccs)) continue;
      const tagc = nd.tagName.toLowerCase();
      const onlyText = nd.childNodes.length && [...nd.childNodes].every(isPlainInline) && !['input', 'textarea', 'svg', 'img'].includes(tagc);
      const bx = boxProps(nd, ccs, null, 10, 10);
      const padded = px(ccs.paddingTop) || px(ccs.paddingBottom) || px(ccs.paddingLeft) || px(ccs.paddingRight);
      const ab = ccs.position === 'absolute' || ccs.position === 'fixed';
      if (onlyText && !bx.f && !bx.sw && !bx.sh && !padded && !ab && !getComputedStyle(nd, '::before').backgroundColor.includes('rgb(')) {
        const t = textRun([...nd.childNodes], nd, r);
        if (t) {
          // keep the element's own box width for block/flex items so wrapping and alignment match
          const nr = nd.getBoundingClientRect();
          if (t.ml || t.al) { t.x = q(nr.left - r.left); t.w = q(nr.width); }
          t.n = name(nd); if (parseFloat(ccs.flexGrow) > 0) t.gr = 1; kids.push(t);
        }
        continue;
      }
      const c = el2node(nd, r);
      if (c) kids.push(c);
    }
    flush();
    const pa = pseudo(el, cs, r, '::after'); if (pa) kids.push(pa);
    if (kids.length) {
      n.c = kids;
      const L = layoutHint(cs, kids);
      if (L) n.L = L;
    }
    if (!kids.length && !hasBox(n) && n.do === undefined) return null;
    return n;
  }

  const rr = root.getBoundingClientRect();
  const W = Math.max(document.documentElement.scrollWidth, rr.width);
  const H = Math.max(document.documentElement.scrollHeight, rr.height);
  const bodyBg = col(getComputedStyle(document.body).backgroundColor) || col(getComputedStyle(document.documentElement).backgroundColor) || '#ffffff';
  const pr = { left: rr.left, top: rr.top };
  const kids = [];
  for (const nd of root.children) {
    const c = el2node(nd, pr); if (c) kids.push(c);
  }
  return { tree: { t: 'F', n: 'Screen', x: 0, y: 0, w: q(W), h: q(H), f: bodyBg, k: 1, c: kids }, imgs: [...imgs] };
}
if (typeof module !== 'undefined') module.exports = { serializePage };
