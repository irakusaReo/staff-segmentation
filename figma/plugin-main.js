// Plugin entry: builds the whole Staff Segmentation file from DATA.
// Pages (Starter plan allows 3): Cover & design system · All journeys · Screen library.
const note = (m, o) => { try { figma.notify(m, o); } catch (e) { /* not available */ } };
async function run() {
  const t0 = Date.now();
  SVG_TABLE = DATA.svgs;
  const IMG = {};
  for (const [k, b64] of Object.entries(DATA.images)) IMG[k] = figma.createImage(figma.base64Decode(b64)).hash;
  note('Loading fonts…', { timeout: 4000 });
  await loadFonts(DATA.screens.map(s => s.tree).concat([{ t: 'T', s: [{ fw: 700 }, { fw: 600 }, { fw: 400 }] }]));

  const want = ['Cover & design system', 'All journeys', 'Screen library'];
  let pages = figma.root.children.slice();
  while (pages.length < 3) { figma.createPage(); pages = figma.root.children.slice(); }
  const byName = n => figma.root.children.find(p => p.name === n);
  want.forEach((n, i) => { if (!byName(n)) pages[i].name = n; });
  const [cover, journeysPage, library] = want.map(byName);

  const text = (chars, size, weight, color, width) => {
    const t = figma.createText();
    t.fontName = { family: 'Inter', style: weight || 'Regular' };
    t.characters = chars; t.fontSize = size; t.fills = [paint(color || '#181D27')];
    if (width) { t.resize(width, t.height); t.textAutoResize = 'HEIGHT'; }
    return t;
  };

  // ---- Screen library: one component per page, grouped in sections
  await figma.setCurrentPageAsync(library);
  for (const n of library.children.slice()) n.remove();
  const COMP = {};
  const GAP = 160, PER_ROW = 6;
  let sy = 0;
  const groups = {};
  for (const s of DATA.screens) if (s.group !== 'Cover') (groups[s.group] = groups[s.group] || []).push(s);
  let done = 0;
  for (const [g, list] of Object.entries(groups)) {
    const sec = figma.createSection(); sec.name = g; library.appendChild(sec);
    let x = 120, y = 160, rowH = 0, maxW = 0;
    list.forEach((s, i) => {
      if (i && i % PER_ROW === 0) { x = 120; y += rowH + GAP; rowH = 0; }
      const f = build(s.tree, IMG);
      const c = figma.createComponentFromNode(f);
      c.name = `${g} / ${s.label}`;
      c.description = `${s.key}${s.note ? ' · ' + s.note : ''}. Generated from the HTML in irakusaReo/staff-segmentation.`;
      sec.appendChild(c); c.x = x; c.y = y;
      x += s.tree.w + GAP; rowH = Math.max(rowH, s.tree.h); maxW = Math.max(maxW, x);
      COMP[s.key] = c;
      done++;
      if (done % 8 === 0) note(`Built ${done} of ${DATA.screens.length - 2} screens…`, { timeout: 3000 });
    });
    sec.resizeWithoutConstraints(maxW + 120 - GAP, y + rowH + 160);
    sec.x = 0; sec.y = sy; sy += sec.height + 400;
  }

  // ---- Cover: title, journey map and design system
  await figma.setCurrentPageAsync(cover);
  for (const n of cover.children.slice()) n.remove();
  const title = text('Staff Segmentation · WFM Analyst & Admin', 64, 'Bold');
  const sub = text('CX Intranet on DIRA PRO. 68 screens generated from irakusaReo/staff-segmentation (branch claude/wfm-admin-ui). Journeys are on the "All journeys" page; every screen is a component on "Screen library". Font is Inter until Proxima Nova is available.', 24, 'Regular', '#535862', 1800);
  cover.appendChild(title); cover.appendChild(sub); title.x = 0; title.y = -260; sub.x = 0; sub.y = -170;
  let cx = 0;
  for (const key of ['journey-map', 'design-system']) {
    const s = DATA.screens.find(z => z.key === key); if (!s) continue;
    const f = build(s.tree, IMG); f.name = s.label; cover.appendChild(f); f.x = cx; f.y = 0; cx += s.tree.w + 240;
  }

  // ---- All journeys: one section per journey, happy path row then branches
  await figma.setCurrentPageAsync(journeysPage);
  for (const n of journeysPage.children.slice()) n.remove();
  const keyOf = fr => fr.replace(/^pages\//, '');
  const labelOf = k => { const c = COMP[k]; return c ? c.name.split(' / ').slice(1).join(' / ') : k; };
  const frameName = (id, k) => { const parts = labelOf(k).split(' · '); return `${id} ${parts[0]} / ${parts.slice(1).join(' · ') || 'Default'}`; };
  const used = new Set();
  let jy = 0;
  const place = (sec, k, id, cap1, cap2, x, y) => {
    const c = COMP[keyOf(k)]; if (!c) return 0;
    used.add(keyOf(k));
    const a = text(id + ' · ' + cap1, 32, 'Semi Bold', '#181D27', 1440); sec.appendChild(a); a.x = x; a.y = y;
    const b = text(cap2 + '   ·   ' + keyOf(k), 24, 'Regular', '#535862', 1440); sec.appendChild(b); b.x = x; b.y = y + a.height + 8;
    const inst = c.createInstance(); inst.name = frameName(id, keyOf(k)); sec.appendChild(inst); inst.x = x; inst.y = y + a.height + b.height + 32;
    return inst.y + inst.height - y;
  };
  for (const j of DATA.journeys) {
    const sec = figma.createSection(); sec.name = `${j.id} · ${j.name}`; journeysPage.appendChild(sec);
    const h1 = text(`${j.id} · ${j.name}`, 56, 'Bold'); sec.appendChild(h1); h1.x = 120; h1.y = 120;
    const meta = text(`${j.role === 'Admin' ? 'Admin' : 'WFM Analyst'} · ${j.stage}\nGoal: ${j.goal}\nTrigger: ${j.trigger}\nRule: ${j.rule}${j.handoff ? '\nHand-off: ' + j.handoff : ''}`, 28, 'Regular', '#414651', 2400);
    sec.appendChild(meta); meta.x = 120; meta.y = 210;
    let y = meta.y + meta.height + 120, x = 120, rowH = 0;
    j.steps.forEach((s, i) => { const h = place(sec, s[2], `${j.id}.${i + 1}`, s[0], s[1], x, y); x += 1440 + 200; rowH = Math.max(rowH, h); });
    let w = x;
    if (j.branches.length) {
      y += rowH + 200; x = 120; rowH = 0;
      const lab = text('Branches and states', 40, 'Semi Bold', '#B54708'); sec.appendChild(lab); lab.x = 120; lab.y = y; y += 100;
      const seen = {};
      j.branches.forEach(b => { seen[b[1]] = (seen[b[1]] || 0) + 1; const id = b[1] + 'abcdefghij'[seen[b[1]] - 1]; const h = place(sec, b[4], id, b[2], b[3], x, y); x += 1440 + 200; rowH = Math.max(rowH, h); });
      w = Math.max(w, x);
    }
    sec.resizeWithoutConstraints(Math.max(w - 80, 2600), y + rowH + 160);
    sec.x = 0; sec.y = jy; jy += sec.height + 400;
  }
  // Admin copies of WFM screens that no journey step names
  const rest = Object.keys(COMP).filter(k => k.startsWith('admin/') && !used.has(k));
  if (rest.length) {
    const sec = figma.createSection(); sec.name = 'Admin views · same screens with the Admin navigation'; journeysPage.appendChild(sec);
    const h1 = text('Admin views', 56, 'Bold'); sec.appendChild(h1); h1.x = 120; h1.y = 120;
    const meta = text('Admin sees the WFM Analyst screens for W2–W4, W7 and W8 with the Admin navigation (Approvals and Administration).', 28, 'Regular', '#414651', 2400);
    sec.appendChild(meta); meta.x = 120; meta.y = 210;
    let x = 120, y = 360, rowH = 0, w = 0;
    rest.forEach((k, i) => { if (i && i % 6 === 0) { x = 120; y += rowH + 200; rowH = 0; } const h = place(sec, k, 'A5.v' + (i + 1), labelOf(k), 'Admin view', x, y); x += 1640; rowH = Math.max(rowH, h); w = Math.max(w, x); });
    sec.resizeWithoutConstraints(w, y + rowH + 160); sec.x = 0; sec.y = jy;
  }
  figma.viewport.scrollAndZoomIntoView(journeysPage.children.slice(0, 1));
  const secs = Math.round((Date.now() - t0) / 1000);
  figma.closePlugin(`Done in ${secs}s: ${Object.keys(COMP).length} screens, ${STATS.frames} frames, ${STATS.text} text layers, ${STATS.auto} auto layout frames.`);
}
run().catch(e => figma.closePlugin('Import failed: ' + (e && e.message ? e.message : e)));
