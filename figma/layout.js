// Auto layout planner. Pure data: runs in the Figma plugin (before builder.js) and in
// node for figma/test.js. For every frame in a tree from figma/serialize.js it decides an
// auto layout that puts each child exactly where the browser drew it:
//   - direction from the CSS hint, or whichever axis the children don't overlap on;
//   - children that share a line (wrapping grids, inline rows) are grouped into "Row" frames;
//   - uneven gaps become "Spacer" frames, children off the common edge go in an "Offset" frame;
//   - only overlapping decoration (badges on icons, ::before bars) stays absolutely positioned,
//     inside an auto layout parent.
// Result on each frame: A = { m: 'V'|'H', p: [t, r, b, l], g, pa, ca, hp, hc }, and fl = 1 on
// children that fill the parent's cross axis.
const LT = 0.5;
const span = (c, ax) => (ax === 'V' ? [c.y, c.y + c.h] : [c.x, c.x + c.w]);
const cross = (c, ax) => (ax === 'V' ? [c.x, c.x + c.w] : [c.y, c.y + c.h]);
const r2 = v => Math.round(v * 2) / 2;

function sortedIfNoOverlap(list, ax) {
  const s = [...list].sort((a, b) => span(a, ax)[0] - span(b, ax)[0] || span(a, ax)[1] - span(b, ax)[1]);
  for (let i = 1; i < s.length; i++) if (span(s[i], ax)[0] < span(s[i - 1], ax)[1] - 2) return null;
  return s;
}
function overlaps(a, b) {
  return Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 1 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 1;
}
// Group items into bands along ax (rows when ax = 'V'); each band must be free of overlaps across.
function bands(list, ax) {
  const s = [...list].sort((a, b) => span(a, ax)[0] - span(b, ax)[0]);
  const out = []; let cur = [], end = -Infinity;
  for (const c of s) {
    const [a, b] = span(c, ax);
    if (cur.length && a >= end - 1) { out.push(cur); cur = []; end = -Infinity; }
    cur.push(c); end = Math.max(end, b);
  }
  if (cur.length) out.push(cur);
  if (out.length === list.length || out.length === 1) return null;
  const other = ax === 'V' ? 'H' : 'V';
  return out.every(g => g.length === 1 || sortedIfNoOverlap(g, other)) ? out : null;
}
function wrap(kids, name) {
  const x = Math.min(...kids.map(c => c.x)), y = Math.min(...kids.map(c => c.y));
  const w = Math.max(...kids.map(c => c.x + c.w)) - x, h = Math.max(...kids.map(c => c.y + c.h)) - y;
  for (const c of kids) { c.x = r2(c.x - x); c.y = r2(c.y - y); }
  const g = { t: 'F', n: name, syn: 1, x, y, w: r2(w), h: r2(h), c: kids };
  planFrame(g);
  return g;
}

function planFrame(n) {
  const kids = n.c || [];
  for (const c of kids) if (c.t === 'F' && !c.A) planFrame(c);
  const css = (n.L && n.L.p) || [0, 0, 0, 0];
  const dom = kids.slice();
  for (const c of kids) if (!c.ab && (c.x < -LT || c.y < -LT || (c.w < 0.5 && c.h < 0.5))) c.ab = 1;
  let flow = kids.filter(c => !c.ab);
  let ax = n.L && n.L.d ? n.L.d : null, order = null;
  for (let guard = 0; guard < 200 && flow.length; guard++) {
    for (const a of ax ? [ax, ax === 'V' ? 'H' : 'V'] : ['V', 'H']) { const s = sortedIfNoOverlap(flow, a); if (s) { ax = a; order = s; break; } }
    if (order) break;
    const pref = ax === 'H' ? ['H', 'V'] : ['V', 'H'];
    let done = false;
    for (const a of pref) {
      const b = bands(flow, a);
      if (!b) continue;
      flow = b.map(g => (g.length === 1 ? g[0] : wrap(g, a === 'V' ? 'Row' : 'Column')));
      ax = a; order = sortedIfNoOverlap(flow, a); done = true; break;
    }
    if (done && order) break;
    // still overlapping: the smallest item that overlaps another becomes absolute
    const bad = flow.filter(c => flow.some(d => d !== c && overlaps(c, d))).sort((a, b) => a.w * a.h - b.w * b.h)[0];
    if (!bad) break;
    bad.ab = 1; flow = flow.filter(c => c !== bad);
  }
  ax = ax || 'V'; order = order || [];
  const V = ax === 'V';
  const size = V ? n.h : n.w, csize = V ? n.w : n.h;
  const cssS = V ? css[0] : css[3], cssE = V ? css[2] : css[1], cssCS = V ? css[3] : css[0], cssCE = V ? css[1] : css[2];
  const A = { m: ax, g: 0, pa: 'MIN', ca: 'MIN', hp: false, hc: false };
  let padS = cssS, padE = cssE, padCS = cssCS, padCE = cssCE;
  let flowOut = order;
  if (order.length) {
    // A flex-grow child (a select's value, a search box) owns the free space after it: widen it
    // so the gaps become even and it can fill the row in Figma.
    {
      const st0 = order.map(c => span(c, ax)[0]), en0 = order.map(c => span(c, ax)[1]);
      const g0 = st0.slice(1).map((v, i) => r2(v - en0[i]));
      const k = order.findIndex(c => c.gr);
      if (k >= 0 && k < order.length - 1 && order.filter(c => c.gr).length === 1) {
        const base = Math.min(...g0.filter((_, i) => i !== k));
        const extra = g0[k] - (isFinite(base) ? base : 0);
        const others = g0.filter((_, i) => i !== k);
        if (extra > LT && others.every(v => Math.abs(v - base) <= LT)) {
          const c = order[k];
          if (V) c.h = r2(c.h + extra); else c.w = r2(c.w + extra);
          if (c.t === 'T') c.ml = c.ml || 0, c.wide = 1;
          if (c.A) { // keep its content where it was: the new space is end padding
            const i = c.A.m === ax ? (V ? 2 : 1) : (V ? 2 : 1);
            c.A.p[i] = r2(c.A.p[i] + extra);
            if (c.A.m === ax) c.A.hp = false; else c.A.hc = false;
          }
        }
      }
    }
    const st = order.map(c => span(c, ax)[0]), en = order.map(c => span(c, ax)[1]);
    const first = st[0], last = en[en.length - 1];
    const gaps = st.slice(1).map((s, i) => r2(s - en[i]));
    // one gap for all, if it keeps every child within 1px (half-pixel rounding must not add up)
    const avg = gaps.length ? Math.round(gaps.reduce((a, b) => a + b, 0) / gaps.length * 100) / 100 : 0;
    let acc = first;
    const uniform = order.every((c, i) => { if (i) acc += avg; const ok = Math.abs(acc - st[i]) <= 1; acc += en[i] - st[i]; return ok; });
    if (uniform) gaps.fill(avg);
    const endFits = last + cssE <= size + LT;
    let cssEnd = endFits;
    padE = endFits ? cssE : Math.max(0, r2(size - last));
    if (order.length > 1 && uniform && n.L && n.L.j === 'SB' && Math.abs(first - cssS) <= LT && Math.abs(size - last - cssE) <= LT) {
      A.pa = 'SB'; padS = cssS; padE = cssE; cssEnd = true;
    } else {
      if (uniform) A.g = gaps.length ? gaps[0] : 0;
      else {
        // a spacer sits between two gaps, so it is the extra space minus one more gap
        A.g = Math.min(...gaps);
        if (gaps.some(g => g - A.g > LT && g - 2 * A.g < 0)) A.g = Math.min(0, A.g);
        flowOut = [];
        order.forEach((c, i) => {
          if (i && gaps[i - 1] - A.g > LT) {
            const d = r2(gaps[i - 1] - 2 * A.g);
            flowOut.push({ t: 'F', n: 'Spacer', syn: 1, sp: 1, x: V ? 0 : en[i - 1] + A.g, y: V ? en[i - 1] + A.g : 0, w: V ? 0.01 : d, h: V ? d : 0.01 });
          }
          flowOut.push(c);
        });
      }
      const slack = (size - cssE) - (last) ;
      if (Math.abs(first - cssS) <= LT) { A.pa = 'MIN'; padS = cssS; }
      else if (uniform && Math.abs(slack) <= LT && first >= cssS) { A.pa = 'MAX'; padS = cssS; padE = cssE; cssEnd = true; }
      else if (uniform && Math.abs((first - cssS) - (size - last - cssE)) <= 1) { A.pa = 'CENTER'; padS = cssS; padE = cssE; cssEnd = true; }
      else { A.pa = 'MIN'; padS = r2(first); }
    }
    A.hp = cssEnd && A.pa !== 'SB' && Math.abs(padS + (last - first) + padE - size) <= LT;
    // a flex-grow child takes the free space, so it fills the primary axis instead of a fixed size
    // a lone frame that spans the whole length and doesn't hug its own content fills it
    if (order.length === 1 && flowOut.length === 1 && order[0].t === 'F' && order[0].A && A.pa !== 'SB'
        && Math.abs(first - padS) <= LT && Math.abs(size - padE - last) <= LT) {
      const c = order[0], hugs = c.A.m === ax ? c.A.hp : c.A.hc;
      if (!hugs) { c.fg = 1; A.hp = false; }
    }
    if (A.hp && A.pa === 'MIN' && flowOut.length === order.length) {
      const g = order.filter(c => c.gr && (c.t === 'F' || c.t === 'T'));
      if (g.length === 1) { g[0].fg = 1; A.hp = false; }
    }
    // cross axis
    const cs = order.map(c => cross(c, ax)[0]), ce = order.map(c => csize - cross(c, ax)[1]);
    const minS = Math.min(...cs), minE = Math.min(...ce);
    const centered = cs.every((v, i) => Math.abs(v - ce[i]) <= 1);
    if (centered && n.L && n.L.a === 'CENTER' && order.length) {
      A.ca = 'CENTER'; padCS = cssCS; padCE = cssCE;
      if (order.some(c => cross(c, ax)[0] < cssCS - LT || csize - cross(c, ax)[1] < cssCE - LT)) { padCS = 0; padCE = 0; }
    } else if (cs.every(v => Math.abs(v - minS) <= LT)) {
      A.ca = 'MIN'; padCS = Math.abs(minS - cssCS) <= LT ? cssCS : r2(minS);
      padCE = minE >= cssCE - LT ? cssCE : Math.max(0, r2(minE));
    } else if (ce.every(v => Math.abs(v - minE) <= LT)) {
      A.ca = 'MAX'; padCE = r2(minE); padCS = Math.min(cssCS, r2(minS));
    } else if (cs.every((v, i) => Math.abs(v - ce[i]) <= 1)) {
      A.ca = 'CENTER'; padCS = 0; padCE = 0;
    } else {
      A.ca = 'MIN'; padCS = Math.abs(minS - cssCS) <= LT ? cssCS : r2(minS);
      padCE = minE >= cssCE - LT ? cssCE : Math.max(0, r2(minE));
      flowOut = flowOut.map(c => {
        if (c.sp) return c;
        const d = cross(c, ax)[0] - padCS;
        if (d <= LT) return c;
        // put the child in a frame that starts on the common edge
        const box = { x: V ? padCS : c.x, y: V ? c.y : padCS, w: V ? c.w + d : c.w, h: V ? c.h : c.h + d };
        c.x = r2(c.x - box.x); c.y = r2(c.y - box.y);
        const g = { t: 'F', n: 'Offset', syn: 1, x: box.x, y: box.y, w: r2(box.w), h: r2(box.h), c: [c] };
        planFrame(g);
        return g;
      });
    }
    const maxCE = Math.max(...order.map(c => cross(c, ax)[1]));
    A.hc = A.ca === 'MIN' && Math.abs(padCS - cssCS) <= LT && Math.abs(maxCE + cssCE - csize) <= LT;
    // children as wide as the parent's inner box fill it, unless they hug their own content
    // (then the parent hugs them instead)
    {
      const inner = csize - padCS - padCE;
      const other = ax === 'V' ? 'H' : 'V';
      for (const c of flowOut) {
        if (c.sp) continue;
        const cw = cross(c, ax);
        if (!(Math.abs(cw[1] - cw[0] - inner) <= LT && Math.abs(cw[0] - padCS) <= LT)) continue;
        const hugs = c.t === 'F' ? !!(c.A && (c.A.m === other ? c.A.hp : c.A.hc)) : !(c.ml || c.al || c.clip || c.wide);
        if (c.t !== 'F' && c.t !== 'T') continue;
        if (A.hc && hugs) continue;
        c.fl = 1;
      }
      if (flowOut.some(c => c.fl)) A.hc = false;
    }
  }
  A.p = V ? [padS, padCE, padE, padCS] : [padCS, padE, padCE, padS];
  A.p = A.p.map(v => Math.max(0, r2(v)));
  n.A = A;
  // z-order: absolute items that came before the flow in the DOM stay behind it
  const firstFlow = dom.findIndex(c => !c.ab);
  const absBefore = dom.filter((c, i) => c.ab && (firstFlow < 0 || i < firstFlow));
  const absAfter = dom.filter((c, i) => c.ab && firstFlow >= 0 && i > firstFlow);
  n.c = [...absBefore, ...flowOut, ...absAfter];
}

function planTree(root) { planFrame(root); return root; }

// Figma's auto layout, reduced to what the planner uses: returns absolute boxes keyed by node.
function simulate(n, ox, oy, out) {
  out.set(n, { x: ox, y: oy, w: n.w, h: n.h });
  if (!n.c) return out;
  const A = n.A;
  if (!A) { for (const c of n.c) simulate(c, ox + c.x, oy + c.y, out); return out; }
  const V = A.m === 'V';
  const [pt, pr, pb, pl] = A.p;
  const padS = V ? pt : pl, padE = V ? pb : pr, padCS = V ? pl : pt, padCE = V ? pr : pb;
  const flow = n.c.filter(c => !c.ab);
  const size = V ? n.h : n.w, csize = V ? n.w : n.h;
  const sz = c => (V ? c.h : c.w), csz = c => (c.fl ? csize - padCS - padCE : (V ? c.w : c.h));
  const total = flow.reduce((s, c) => s + sz(c), 0);
  let gap = A.g, pos;
  if (A.pa === 'SB') { gap = flow.length > 1 ? (size - padS - padE - total) / (flow.length - 1) : 0; pos = padS; }
  else {
    const t = total + gap * Math.max(0, flow.length - 1);
    pos = A.pa === 'MAX' ? size - padE - t : A.pa === 'CENTER' ? padS + (size - padS - padE - t) / 2 : padS;
  }
  for (const c of flow) {
    const cs = csz(c);
    const cp = A.ca === 'MAX' ? csize - padCE - cs : A.ca === 'CENTER' ? padCS + (csize - padCS - padCE - cs) / 2 : padCS;
    const x = V ? cp : pos, y = V ? pos : cp;
    if (c.fl) { if (V) c.w = cs; else c.h = cs; }
    simulate(c, ox + x, oy + y, out);
    pos += sz(c) + gap;
  }
  for (const c of n.c) if (c.ab) simulate(c, ox + c.x, oy + c.y, out);
  return out;
}

if (typeof module !== 'undefined') module.exports = { planTree, planFrame, simulate };
