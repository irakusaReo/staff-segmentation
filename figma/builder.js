// Runs inside Figma (plugin or use_figma), after figma/layout.js. Turns a tree from
// figma/serialize.js into native Figma nodes. Every frame gets auto layout from the plan in
// layout.js. DIRA PRO parts (Button, Badge, Input, Nav item and so on) and icons become shared
// local components: the first occurrence builds the main component, every other occurrence is
// an instance with its own text and size.
const WEIGHTS = { 100: 'Thin', 200: 'Extra Light', 300: 'Light', 400: 'Regular', 500: 'Medium', 600: 'Semi Bold', 700: 'Bold', 800: 'Extra Bold', 900: 'Black' };
const FAMILY = { 'Proxima Nova': 'Inter', 'ProximaNova': 'Inter', 'system-ui': 'Inter', '-apple-system': 'Inter', 'sans-serif': 'Inter', 'Segoe UI': 'Inter', 'monospace': 'JetBrains Mono' };
const STATS = { frames: 0, text: 0, svg: 0, auto: 0, instances: 0, components: 0 };
let FONT_OK = new Set();

function hex(c) {
  const v = c.replace('#', '');
  const n = i => parseInt(v.slice(i, i + 2), 16) / 255;
  return { r: n(0), g: n(2), b: n(4), a: v.length > 6 ? n(6) : 1 };
}
function paint(c) { const k = hex(c); return { type: 'SOLID', color: { r: k.r, g: k.g, b: k.b }, opacity: k.a }; }
function cssPaint(c) { // rgb(), rgba() or #hex from an SVG attribute
  const m = String(c).match(/rgba?\(([^)]+)\)/);
  if (!m) return /^#[0-9a-f]{6}/i.test(c) ? paint(c) : null;
  const p = m[1].split(/[\s,/]+/).filter(Boolean).map(Number);
  return { type: 'SOLID', color: { r: p[0] / 255, g: p[1] / 255, b: p[2] / 255 }, opacity: p.length > 3 ? p[3] : 1 };
}
function styleName(s) {
  let st = WEIGHTS[Math.round((s.fw || 400) / 100) * 100] || 'Regular';
  if (s.it) st = st === 'Regular' ? 'Italic' : st + ' Italic';
  return st;
}
function fontFor(s) {
  const fam = FAMILY[s.ff || 'Proxima Nova'] || s.ff, style = styleName(s);
  if (FONT_OK.has(fam + '|' + style)) return { family: fam, style };
  if (FONT_OK.has('Inter|' + style)) return { family: 'Inter', style };
  return { family: 'Inter', style: 'Regular' };
}
async function loadFonts(trees) {
  const want = new Set(['Inter|Regular', 'Inter|Semi Bold', 'Inter|Bold']);
  const walk = n => {
    if (n.t === 'T') for (const s of n.s) { const st = styleName(s); want.add((FAMILY[s.ff || 'Proxima Nova'] || s.ff) + '|' + st); want.add('Inter|' + st); }
    if (n.c) n.c.forEach(walk);
  };
  trees.forEach(walk);
  await Promise.all([...want].map(async k => {
    const [family, style] = k.split('|');
    try { await figma.loadFontAsync({ family, style }); FONT_OK.add(k); } catch (e) { /* not available */ }
  }));
}
const pretty = raw => {
  const parts = String(raw).split('__');
  const el = parts[parts.length - 1].split('--')[0];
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

// Characters and character styles of a text node (also used to override instance text).
function styleText(t, n) {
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
      t.setRangeLetterSpacing(i, j, { unit: 'PIXELS', value: s.ls || 0 });
      t.setRangeTextDecoration(i, j, s.td === 'S' ? 'STRIKETHROUGH' : s.td === 'U' ? 'UNDERLINE' : 'NONE');
    }
    i = j;
  }
}
function makeText(n) {
  const t = figma.createText();
  styleText(t, n);
  if (n.lh) t.lineHeight = { unit: 'PIXELS', value: n.lh };
  t.textAlignHorizontal = n.al === 'C' ? 'CENTER' : n.al === 'R' ? 'RIGHT' : 'LEFT';
  t.textAutoResize = 'WIDTH_AND_HEIGHT';
  // One-line labels hug their text, so they never wrap or bleed out of buttons when Figma's
  // Inter measures a little wider than the browser did. A one-line text keeps a fixed width only
  // when its box was clearly wider than the words (a centred block) or it stretches to fill a row.
  const oneLine = !n.ml && !n.clip;
  const block = oneLine && (n.wide || (n.al && n.w > t.width + 2));
  if (n.ml || n.clip || block) {
    t.resize(Math.max(1, Math.max(n.w, oneLine ? t.width : 0)), Math.max(1, n.h)); t.textAutoResize = n.clip ? 'NONE' : 'HEIGHT';
    if (n.clip) t.textAlignVertical = 'CENTER';
  }
  TEXT_INFO.set(t.id, { ml: !!n.ml, clip: !!n.clip });
  const full = n.s.map(s => s.c).join('');
  t.name = n.n ? (n.n.length > 40 ? full.slice(0, 40) : pretty(n.n)) : full.slice(0, 40);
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

// ------------------------------------------------------------------ DIRA PRO components
const PARTS = {
  btn: 'Button', badge: 'Badge', input: 'Input', field: 'Input field', cb: 'Checkbox', toggle: 'Toggle', avatar: 'Avatar',
  who: 'Avatar label group', tabs__tab: 'Tab button', sidenav__link: 'Nav item', sidenav: 'Sidebar navigation',
  'app-header': 'Header navigation', kpi: 'Metric item', alert: 'Alert', toast: 'Toast', 'empty-state': 'Empty state',
  breadcrumb: 'Breadcrumbs', pagination: 'Pagination', 'page-header': 'Page header', card__header: 'Card header',
  modal: 'Modal', drawer: 'Slideout menu', meter: 'Progress bar', chip: 'Tag', skeleton: 'Skeleton',
  notif__icon: 'Featured icon', 'empty-state__icon': 'Featured icon', modal__icon: 'Featured icon',
  steps: 'Progress steps', table__th: 'Table header cell', legend__item: 'Legend item', perm: 'Permission',
};
const title = s => s.split(/[-\s]+/).filter(Boolean).map(w => w[0].toUpperCase() + w.slice(1)).join(' ');
function partOf(n) {
  if (n.t !== 'F' || !n.cl) return null;
  const cls = n.cl.split(/\s+/);
  const block = cls.find(c => PARTS[c]);
  if (!block) return null;
  let name = PARTS[block];
  if (block === 'input') name = cls.includes('select') ? 'Select' : cls.includes('datefield') ? 'Date picker' : cls.includes('textarea') ? 'Textarea' : 'Input';
  const mods = cls.filter(c => c.startsWith(block + '--')).map(c => c.slice(block.length + 2));
  const props = {};
  if (block === 'btn') {
    props.Hierarchy = title(mods.find(m => /^(primary|secondary|tertiary|ghost|link|destructive|destructive-outline)$/.test(m)) || 'secondary');
    props.Size = (mods.find(m => /^(sm|md|lg|xl|2xl)$/.test(m)) || 'md');
    props['Icon only'] = mods.includes('icon-only') ? 'True' : 'False';
    const kids = n.c || [];
    props['Icon leading'] = !mods.includes('icon-only') && kids.length > 1 && kids[0].t === 'S' ? 'True' : 'False';
    props['Icon trailing'] = !mods.includes('icon-only') && kids.length > 1 && kids[kids.length - 1].t === 'S' ? 'True' : 'False';
  } else if (block === 'input') {
    props.State = cls.includes('input--error') ? 'Error' : 'Default';
    props.Size = mods.includes('sm') ? 'sm' : 'md';
  } else if (block === 'cb') {
    props.Checked = mods.includes('checked') ? 'True' : 'False';
    props.State = mods.includes('disabled') ? 'Disabled' : 'Default';
  } else if (block === 'tabs__tab' || block === 'sidenav__link') {
    props.Current = mods.includes('active') ? 'True' : 'False';
  } else {
    const k = { badge: 'Color', alert: 'Color', toast: 'Type', avatar: 'Size', notif__icon: 'Color', 'empty-state__icon': 'Color', modal__icon: 'Color' }[block] || 'Type';
    props[k] = mods.length ? title(mods.join(' ')) : 'Default';
  }
  return { name, props };
}

// Structure of a part, ignoring its text and the sizes an instance can change.
function sig(n, pA, root) {
  if (n.t === 'T') return ['T', n.s.map(s => [s.fs, s.fw, s.col, s.ff, s.it, s.td, s.ls, s.c === '\n' ? 1 : 0]), n.al || '', n.ml ? 1 : 0, n.clip ? 1 : 0, n.fl ? 1 : 0, n.ab ? [n.x, n.y] : 0,
    (n.ml || n.al || n.clip) && !(n.fl && pA && pA.m === 'V') && !(n.fg && pA && pA.m === 'H') ? [n.w] : 0, n.fg ? 1 : 0];
  if (n.t === 'S') return ['S', n.ic ? 'icon' : n.v, n.w, n.h, n.ab ? [n.x, n.y] : 0]; // icons swap per instance
  if (n.t === 'I') return ['I', n.src, n.w, n.h];
  const A = n.A || {};
  const hugW = A.m === 'H' ? A.hp : A.hc, hugH = A.m === 'V' ? A.hp : A.hc;
  const fillW = pA && ((n.fl && pA.m === 'V') || (n.fg && pA.m === 'H')), fillH = pA && ((n.fl && pA.m === 'H') || (n.fg && pA.m === 'V'));
  return ['F', n.f, n.sw, n.sc, n.r, n.sh, n.o, n.k, n.do, n.syn ? n.n : '', [A.m, A.p, A.g, A.pa, A.ca, A.hp, A.hc],
    !root && n.ab ? [n.x, n.y] : 0, !root && n.fl ? 1 : 0, !root && n.fg ? 1 : 0,
    root || hugW || fillW ? 0 : n.w, root || hugH || fillH ? 0 : n.h,
    (n.c || []).map(c => sig(c, A, false))];
}
const texts = (n, out = []) => { if (n.t === 'T') out.push(n); (n.c || []).forEach(c => texts(c, out)); return out; };
const icons = (n, out = []) => { if (n.t === 'S' && n.ic) out.push(n); (n.c || []).forEach(c => icons(c, out)); return out; };
const ICON_PREFIX = 'Icon · ';
function iconColor(n) { const m = String(n.svg || SVG_TABLE[n.v]).match(/stroke="([^"]+)"/); return m && cssPaint(m[1]); }
function recolor(inst, p) { if (p) for (const v of inst.findAll(x => 'strokes' in x)) { if (v.strokes.length) v.strokes = [p]; if (v.fills && v.fills.length && v.type !== 'FRAME') v.fills = [p]; } }

let SVG_TABLE = [];
const COMPS = new Map(), ICONS = new Map(), PART_LIST = [];
const TEXT_INFO = new Map(); // text id -> { ml, clip }, also used for the same text inside instances
let COMP_HOME = null; // frame or section that holds the main components
function home(node) { if (COMP_HOME) COMP_HOME.appendChild(node); }

function iconComp(n) {
  const svg = n.svg || SVG_TABLE[n.v];
  let comp = ICONS.get(n.ic);
  if (!comp) {
    let f;
    try { f = figma.createNodeFromSvg(svg); } catch (e) { f = figma.createFrame(); f.fills = []; }
    f.resize(24, 24);
    for (const c of f.findAll(() => true)) if ('constraints' in c) c.constraints = { horizontal: 'SCALE', vertical: 'SCALE' };
    comp = figma.createComponentFromNode(f); comp.name = 'Icon / ' + n.ic;
    comp.description = 'DIRA PRO icon (24 px grid, 1.5 px stroke). Instances take their colour from the text beside them.';
    ICONS.set(n.ic, comp); home(comp); STATS.components++;
  }
  return comp;
}

function iconNode(n) {
  const svg = n.svg || SVG_TABLE[n.v];
  if (!n.ic) {
    let node;
    try { node = figma.createNodeFromSvg(svg); } catch (e) { node = figma.createFrame(); node.fills = []; }
    node.name = 'Icon'; node.resize(Math.max(0.01, n.w), Math.max(0.01, n.h)); STATS.svg++;
    return node;
  }
  const comp = iconComp(n);
  const inst = comp.createInstance(); inst.name = ICON_PREFIX + n.ic;
  inst.resize(Math.max(0.01, n.w), Math.max(0.01, n.h));
  recolor(inst, iconColor(n));
  STATS.svg++; STATS.instances++;
  return inst;
}

function build(n, IMG, pA) {
  if (!pA && n.t === 'F' && !n.A) planTree(n); // top of a screen: plan the auto layout first
  if (n.t === 'T') return makeText(n);
  if (n.t === 'S') return iconNode(n);
  if (n.t === 'I') {
    const node = figma.createRectangle(); node.name = n.n || 'Image'; node.resize(Math.max(1, n.w), Math.max(1, n.h));
    const img = IMG && IMG[n.src];
    node.fills = img ? [{ type: 'IMAGE', imageHash: img, scaleMode: 'FIT' }] : [paint('#E9EAEB')];
    return node;
  }
  const part = pA && partOf(n);
  if (part) {
    const key = part.name + '|' + JSON.stringify(part.props) + '|' + JSON.stringify(sig(n, null, true));
    let comp = COMPS.get(key);
    if (!comp) {
      const f = buildFrame(n, IMG);
      comp = figma.createComponentFromNode(f);
      comp.description = `DIRA PRO ${part.name}. Local component until the Safaricom DIRA PRO library is linked.`;
      COMPS.set(key, comp); PART_LIST.push({ comp, part }); home(comp); STATS.components++;
      const inst = comp.createInstance(); STATS.instances++;
      return inst;
    }
    const inst = comp.createInstance(); STATS.instances++;
    const src = texts(n), dst = inst.findAll(x => x.type === 'TEXT');
    if (src.length === dst.length) src.forEach((s, i) => { if (dst[i].characters !== s.s.map(z => z.c).join('')) styleText(dst[i], s); });
    // swap and recolour icons (same slot, different DIRA PRO icon)
    const si = icons(n), di = inst.findAll(x => x.type === 'INSTANCE' && x.name.startsWith(ICON_PREFIX));
    if (si.length === di.length) si.forEach((s, i) => {
      if (di[i].name !== ICON_PREFIX + s.ic) { const ic = iconComp(s); if (ic) { di[i].swapComponent(ic); di[i].name = ICON_PREFIX + s.ic; } }
      recolor(di[i], iconColor(s));
    });
    inst.resize(Math.max(0.01, n.w), Math.max(0.01, n.h));
    return inst;
  }
  return buildFrame(n, IMG);
}

function buildFrame(n, IMG) {
  const f = figma.createFrame(); STATS.frames++;
  f.name = n.syn ? n.n : pretty(n.n || 'Frame');
  f.resize(Math.max(0.01, n.w), Math.max(0.01, n.h));
  if (n.syn) { f.fills = []; f.clipsContent = false; } else applyBox(f, n);
  if (n.sp) return f; // spacer: an empty fixed-size frame
  if (!n.A) planFrame(n);
  const A = n.A;
  f.layoutMode = A.m === 'V' ? 'VERTICAL' : 'HORIZONTAL';
  const [pt, pr, pb, pl] = A.p;
  f.paddingTop = pt; f.paddingRight = pr; f.paddingBottom = pb; f.paddingLeft = pl;
  f.itemSpacing = A.g;
  f.primaryAxisAlignItems = A.pa === 'SB' ? 'SPACE_BETWEEN' : A.pa;
  f.counterAxisAlignItems = A.ca;
  f.primaryAxisSizingMode = 'FIXED'; f.counterAxisSizingMode = 'FIXED';
  f.resize(Math.max(0.01, n.w), Math.max(0.01, n.h));
  STATS.auto++;
  if (n.do !== undefined) { const d = donut(n); f.appendChild(d); d.layoutPositioning = 'ABSOLUTE'; d.x = 0; d.y = 0; }
  for (const c of n.c || []) {
    const k = build(c, IMG, A);
    f.appendChild(k);
    if (c.ab) { k.layoutPositioning = 'ABSOLUTE'; k.x = c.x; k.y = c.y; }
    else {
      if (c.fl) { if (A.m === 'V') k.layoutSizingHorizontal = 'FILL'; else k.layoutSizingVertical = 'FILL'; }
      if (c.fg) { if (A.m === 'V') k.layoutSizingVertical = 'FILL'; else k.layoutSizingHorizontal = 'FILL'; }
    }
  }
  // hug where the browser box is exactly its content plus padding
  if (A.hp) f.primaryAxisSizingMode = 'AUTO';
  if (A.hc) f.counterAxisSizingMode = 'AUTO';
  return f;
}

// Name each part's variants after their DIRA PRO properties and combine them into sets.
function finishComponents(container) {
  const byPart = {};
  for (const { comp, part } of PART_LIST) (byPart[part.name] = byPart[part.name] || []).push({ comp, props: part.props });
  const sets = [];
  for (const [name, list] of Object.entries(byPart)) {
    const keys = [...new Set(list.flatMap(v => Object.keys(v.props)))];
    const seen = {};
    for (const v of list) {
      const base = keys.map(k => `${k}=${v.props[k] || 'Default'}`).join(', ');
      seen[base] = (seen[base] || 0) + 1;
      v.comp.name = list.length === 1 ? name : base + (list.filter(w => keys.map(k => `${k}=${w.props[k] || 'Default'}`).join(', ') === base).length > 1 ? `, Variant=${seen[base]}` : '');
    }
    if (list.length > 1) {
      // every variant needs the same properties
      if (list.some(v => /Variant=/.test(v.comp.name))) for (const v of list) if (!/Variant=/.test(v.comp.name)) v.comp.name += ', Variant=1';
      try {
        const set = figma.combineAsVariants(list.map(v => v.comp), container);
        set.name = name; set.layoutMode = 'HORIZONTAL'; set.layoutWrap = 'WRAP'; set.itemSpacing = 24; set.counterAxisSpacing = 24;
        set.paddingTop = set.paddingBottom = set.paddingLeft = set.paddingRight = 32;
        set.primaryAxisSizingMode = 'FIXED'; set.counterAxisSizingMode = 'AUTO'; set.resize(2400, 100);
        set.fills = [paint('#FFFFFF')]; set.strokes = [paint('#9747FF')]; set.dashPattern = [10, 5]; set.cornerRadius = 16;
        sets.push(set);
      } catch (e) { for (const v of list) sets.push(v.comp); }
    } else sets.push(list[0].comp);
  }
  return sets;
}


// ------------------------------------------------------------------ fit pass
// Runs in Figma after a screen is built, with Figma's own text metrics. Bottom up, every auto layout
// frame that is too small for its content (text wider than the browser measured, a longer label in
// an instance, a line that wrapped) grows to fit, so nothing overlaps or bleeds out of its box.
const FIT = { grown: 0, texts: 0 };
function textMin(t) {
  const info = TEXT_INFO.get(String(t.id).split(';').pop()) || {};
  if (info.clip || t.textAutoResize === 'NONE') return { w: 0, h: t.height };
  if (t.textAutoResize === 'WIDTH_AND_HEIGHT') return { w: t.width, h: t.height };
  if (info.ml) return { w: 0, h: t.height };
  // one line with a set width: measure its natural width, then put it back as it was
  const inAuto = t.parent && t.parent.layoutMode && t.parent.layoutMode !== 'NONE';
  const lsH = inAuto ? t.layoutSizingHorizontal : null, lsV = inAuto ? t.layoutSizingVertical : null;
  const w0 = t.width;
  if (lsH === 'FILL') t.layoutSizingHorizontal = 'FIXED'; // a filling text keeps its width until it stops filling
  t.textAutoResize = 'WIDTH_AND_HEIGHT';
  const nat = t.width, nh = t.height;
  if (nat > w0 + 0.5) FIT.texts++;
  t.textAutoResize = 'HEIGHT';
  t.resize(Math.max(w0, nat), t.height);
  if (inAuto) { if (lsH === 'FILL') t.layoutSizingHorizontal = 'FILL'; if (lsV === 'FILL') t.layoutSizingVertical = 'FILL'; }
  return { w: nat, h: nh };
}
function fitNode(n) {
  if (n.type === 'TEXT') return textMin(n);
  const kids = 'children' in n ? n.children : [];
  const auto = n.layoutMode && n.layoutMode !== 'NONE';
  if (!auto) { for (const c of kids) fitNode(c); return { w: n.width, h: n.height }; }
  let sumP = 0, maxC = 0, k = 0;
  const H = n.layoutMode === 'HORIZONTAL';
  for (const c of kids) {
    const m = fitNode(c);
    if (c.visible === false || c.layoutPositioning === 'ABSOLUTE') continue;
    const isText = c.type === 'TEXT'; // a text's own measure wins: once its row is wide enough it is one line again
    const w = c.layoutSizingHorizontal === 'FILL' || isText ? Math.max(m.w, isText && c.layoutSizingHorizontal !== 'FILL' ? c.width : 0) : Math.max(c.width, m.w);
    const h = c.layoutSizingVertical === 'FILL' || isText ? m.h : Math.max(c.height, m.h);
    sumP += H ? w : h; maxC = Math.max(maxC, H ? h : w); k++;
  }
  const gaps = n.primaryAxisAlignItems === 'SPACE_BETWEEN' ? 0 : Math.max(0, n.itemSpacing) * Math.max(0, k - 1);
  const needP = n.layoutWrap === 'WRAP' ? 0 : sumP + gaps + (H ? n.paddingLeft + n.paddingRight : n.paddingTop + n.paddingBottom);
  const needC = maxC + (H ? n.paddingTop + n.paddingBottom : n.paddingLeft + n.paddingRight);
  const needW = H ? needP : needC, needH = H ? needC : needP;
  const inAuto = n.parent && n.parent.layoutMode && n.parent.layoutMode !== 'NONE' && n.layoutPositioning !== 'ABSOLUTE';
  const fillW = inAuto && n.layoutSizingHorizontal === 'FILL', fillH = inAuto && n.layoutSizingVertical === 'FILL';
  const hugW = (H ? n.primaryAxisSizingMode : n.counterAxisSizingMode) === 'AUTO';
  const hugH = (H ? n.counterAxisSizingMode : n.primaryAxisSizingMode) === 'AUTO';
  const growW = !fillW && !hugW && needW > n.width + 0.5, growH = !fillH && !hugH && needH > n.height + 0.5;
  if (growW || growH) { n.resize(growW ? Math.ceil(needW) : n.width, growH ? Math.ceil(needH) : n.height); FIT.grown++; }
  return { w: fillW ? needW : Math.max(n.width, needW), h: fillH ? needH : Math.max(n.height, needH) };
}
function fitPass(root) { try { fitNode(root); } catch (e) { console.log('fit pass: ' + e.message); } }

// After the fit pass: count layers that still stick out of their parent (should be none).
function overflowCheck(root) {
  let bad = 0;
  const walk = n => {
    if (!('children' in n)) return;
    for (const c of n.children) {
      if (c.visible !== false && c.layoutPositioning !== 'ABSOLUTE' && n.layoutMode && n.layoutMode !== 'NONE' &&
          (c.x < -0.5 || c.y < -0.5 || c.x + c.width > n.width + 0.5 || c.y + c.height > n.height + 0.5)) bad++;
      walk(c);
    }
  };
  walk(root);
  return bad;
}
