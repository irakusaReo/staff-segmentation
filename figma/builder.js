// Runs inside Figma (plugin or use_figma). Turns a tree from figma/serialize.js into
// native Figma nodes: frames with fills, strokes, radii and shadows, editable text,
// SVG icons and images. Flex, grid and block containers become auto layout; where
// auto layout would move a child by more than TOL px from its browser position, the
// container keeps absolute positions instead, so every screen matches the HTML.
const TOL = 2;
const WEIGHTS = { 100: 'Thin', 200: 'Extra Light', 300: 'Light', 400: 'Regular', 500: 'Medium', 600: 'Semi Bold', 700: 'Bold', 800: 'Extra Bold', 900: 'Black' };
const FAMILY = { 'Proxima Nova': 'Inter', 'ProximaNova': 'Inter', 'system-ui': 'Inter', '-apple-system': 'Inter', 'sans-serif': 'Inter', 'Segoe UI': 'Inter', 'monospace': 'JetBrains Mono' };
const STATS = { frames: 0, text: 0, svg: 0, auto: 0, fallback: 0 };
let FONT_OK = new Set();

function hex(c) {
  const v = c.replace('#', '');
  const n = i => parseInt(v.slice(i, i + 2), 16) / 255;
  return { r: n(0), g: n(2), b: n(4), a: v.length > 6 ? n(6) : 1 };
}
function paint(c) { const k = hex(c); return { type: 'SOLID', color: { r: k.r, g: k.g, b: k.b }, opacity: k.a }; }
function fontFor(s) {
  let fam = FAMILY[s.ff || 'Proxima Nova'] || s.ff;
  let style = WEIGHTS[Math.round((s.fw || 400) / 100) * 100] || 'Regular';
  if (s.it) style = style === 'Regular' ? 'Italic' : style + ' Italic';
  const key = fam + '|' + style;
  if (FONT_OK.has(key)) return { family: fam, style };
  const fallback = 'Inter|' + style;
  if (FONT_OK.has(fallback)) return { family: 'Inter', style };
  return { family: 'Inter', style: 'Regular' };
}
async function loadFonts(trees) {
  const want = new Set();
  const walk = n => {
    if (n.t === 'T') for (const s of n.s) { const fam = FAMILY[s.ff || 'Proxima Nova'] || s.ff; let st = WEIGHTS[Math.round((s.fw || 400) / 100) * 100] || 'Regular'; if (s.it) st = st === 'Regular' ? 'Italic' : st + ' Italic'; want.add(fam + '|' + st); want.add('Inter|' + st); }
    if (n.c) n.c.forEach(walk);
  };
  trees.forEach(walk);
  want.add('Inter|Regular'); want.add('Inter|Semi Bold'); want.add('Inter|Bold');
  await Promise.all([...want].map(async k => {
    const [family, style] = k.split('|');
    try { await figma.loadFontAsync({ family, style }); FONT_OK.add(k); } catch (e) { /* not available */ }
  }));
}
const pretty = raw => {
  const parts = String(raw).split('__');
  let el = parts[parts.length - 1].split('--')[0];
  const out = el.split(/[-_\s]+/).filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join(' ');
  return out || raw;
};

function applyBox(f, n) {
  f.fills = n.f ? [paint(n.f)] : [];
  if (n.sw) {
    f.strokes = [paint(n.sc)]; f.strokeAlign = 'INSIDE';
    const [t, r, b, l] = n.sw;
    if (t === r && r === b && b === l) f.strokeWeight = t;
    else { f.strokeTopWeight = t; f.strokeRightWeight = r; f.strokeBottomWeight = b; f.strokeLeftWeight = l; }
  }
  if (n.r) {
    const [a, b, c, d] = n.r;
    if (a === b && b === c && c === d) f.cornerRadius = a;
    else { f.topLeftRadius = a; f.topRightRadius = b; f.bottomRightRadius = c; f.bottomLeftRadius = d; }
  }
  if (n.sh) f.effects = n.sh.map(([x, y, blur, spread, c, inset]) => { const k = hex(c); return { type: inset ? 'INNER_SHADOW' : 'DROP_SHADOW', color: { r: k.r, g: k.g, b: k.b, a: k.a }, offset: { x, y }, radius: blur, spread, visible: true, blendMode: 'NORMAL' }; });
  if (n.o !== undefined) f.opacity = n.o;
  f.clipsContent = !!n.k;
}

function makeText(n) {
  const t = figma.createText();
  const full = n.s.map(s => s.c).join('');
  t.fontName = fontFor(n.s[0]);
  t.characters = full;
  let i = 0;
  for (const s of n.s) {
    const j = i + s.c.length;
    if (j > i) {
      t.setRangeFontName(i, j, fontFor(s));
      t.setRangeFontSize(i, j, s.fs || 14);
      t.setRangeFills(i, j, [paint(s.col || '#181D27')]);
      if (s.ls) t.setRangeLetterSpacing(i, j, { unit: 'PIXELS', value: s.ls });
      if (s.td) t.setRangeTextDecoration(i, j, s.td === 'S' ? 'STRIKETHROUGH' : 'UNDERLINE');
    }
    i = j;
  }
  if (n.lh) t.lineHeight = { unit: 'PIXELS', value: n.lh };
  t.textAlignHorizontal = n.al === 'C' ? 'CENTER' : n.al === 'R' ? 'RIGHT' : 'LEFT';
  if (n.ml || n.al || n.clip) { t.resize(Math.max(1, n.w), Math.max(1, n.h)); t.textAutoResize = n.clip ? 'NONE' : 'HEIGHT'; }
  else t.textAutoResize = 'WIDTH_AND_HEIGHT';
  if (n.n) t.name = n.n.length > 40 ? full.slice(0, 40) : pretty(n.n);
  STATS.text++;
  return t;
}

function donut(n) {
  const g = figma.createFrame(); g.name = 'Donut'; g.fills = []; g.resize(n.w, n.h);
  const a = n.do / 100 * Math.PI * 2, start = -Math.PI / 2, gap = 0.04;
  const arc = (s, e, c) => { const el = figma.createEllipse(); el.resize(n.w, n.h); el.arcData = { startingAngle: s, endingAngle: e, innerRadius: 1 - 36 / n.w }; el.fills = [paint(c)]; g.appendChild(el); return el; };
  if (n.do > 0) arc(start, start + a - gap, '#2D8F30');
  if (n.do < 100) arc(start + a, start + Math.PI * 2 - gap, '#80C882');
  return g;
}

let SVG_TABLE = [];
function build(n, IMG) {
  let node;
  if (n.t === 'T') node = makeText(n);
  else if (n.t === 'S') {
    try { node = figma.createNodeFromSvg(n.svg || SVG_TABLE[n.v]); } catch (e) { node = figma.createFrame(); node.fills = []; }
    node.name = 'Icon'; node.resize(Math.max(0.01, n.w), Math.max(0.01, n.h)); STATS.svg++;
  } else if (n.t === 'I') {
    node = figma.createRectangle(); node.name = n.n || 'Image'; node.resize(Math.max(1, n.w), Math.max(1, n.h));
    const img = IMG && IMG[n.src];
    node.fills = img ? [{ type: 'IMAGE', imageHash: img, scaleMode: 'FIT' }] : [paint('#E9EAEB')];
  } else {
    const f = figma.createFrame(); STATS.frames++;
    f.name = pretty(n.n || 'Frame');
    f.resize(Math.max(0.01, n.w), Math.max(0.01, n.h));
    applyBox(f, n);
    if (n.do !== undefined) { const d = donut(n); f.appendChild(d); d.x = 0; d.y = 0; }
    const kids = [];
    for (const c of n.c || []) {
      const k = build(c, IMG);
      f.appendChild(k); k.x = c.x; k.y = c.y;
      kids.push([k, c]);
    }
    if (n.L && kids.length) autoLayout(f, n, kids);
    node = f;
  }
  return node;
}

function autoLayout(f, n, kids) {
  const L = n.L;
  const flow = kids.filter(([, c]) => !c.ab);
  if (!flow.length) return;
  let gap = L.g;
  if (gap === 'auto') { // block flow: infer a uniform gap from the browser positions
    const sorted = flow.map(([, c]) => c).sort((a, b) => a.y - b.y);
    const gaps = []; for (let i = 1; i < sorted.length; i++) gaps.push(sorted[i].y - (sorted[i - 1].y + sorted[i - 1].h));
    if (gaps.some(g => g < -TOL)) return; // overlapping: keep absolute
    gap = gaps.length ? gaps[0] : 0;
    if (gaps.some(g => Math.abs(g - gap) > TOL)) return;
    if (sorted.some((c, i) => flow[i][1] !== c)) return; // DOM order differs from visual order
  }
  const [pt, pr, pb, pl] = L.p;
  try {
    f.layoutMode = L.d === 'H' ? 'HORIZONTAL' : 'VERTICAL';
    f.primaryAxisSizingMode = 'FIXED'; f.counterAxisSizingMode = 'FIXED';
    f.paddingTop = pt; f.paddingRight = pr; f.paddingBottom = pb; f.paddingLeft = pl;
    f.itemSpacing = Math.max(0, gap || 0);
    if (L.w) { f.layoutWrap = 'WRAP'; f.counterAxisSpacing = L.cg || 0; }
    f.primaryAxisAlignItems = L.j === 'SB' ? 'SPACE_BETWEEN' : L.j;
    f.counterAxisAlignItems = L.a;
    f.resize(Math.max(0.01, n.w), Math.max(0.01, n.h));
    for (const [k, c] of kids) if (c.ab) { k.layoutPositioning = 'ABSOLUTE'; k.x = c.x; k.y = c.y; }
    let ok = true;
    for (const [k, c] of flow) if (Math.abs(k.x - c.x) > TOL || Math.abs(k.y - c.y) > TOL) { ok = false; break; }
    if (!ok) throw new Error('mismatch');
    // Let children that span the container stretch with it.
    const innerW = n.w - pl - pr, innerH = n.h - pt - pb;
    for (const [k, c] of flow) {
      if (L.d === 'V' && Math.abs(c.w - innerW) <= 1 && (k.type === 'FRAME' || (k.type === 'TEXT' && k.textAutoResize === 'HEIGHT'))) k.layoutSizingHorizontal = 'FILL';
      if (L.d === 'H' && !L.w && Math.abs(c.h - innerH) <= 1 && k.type === 'FRAME') k.layoutSizingVertical = 'FILL';
    }
    STATS.auto++;
  } catch (e) {
    f.layoutMode = 'NONE';
    f.resize(Math.max(0.01, n.w), Math.max(0.01, n.h));
    for (const [k, c] of kids) { k.x = c.x; k.y = c.y; }
    STATS.fallback++;
  }
}
