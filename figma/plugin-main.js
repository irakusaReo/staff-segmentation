// Plugin entry: builds the whole Staff Segmentation file from DATA.
// Pages: WFM Analyst journeys (with the cover) · Admin journeys · Leads & HRBP journeys · Screen library.
// If the plan refuses a fourth page, the Leads & HRBP journeys go on the Admin page.
const note = (m, o) => { try { figma.notify(m, o); } catch (e) { /* not available */ } };
const FAILED = [];
async function run() {
  const t0 = Date.now();
  SVG_TABLE = DATA.svgs;
  const IMG = {};
  for (const [k, b64] of Object.entries(DATA.images)) IMG[k] = figma.createImage(figma.base64Decode(b64)).hash;
  note('Loading fonts…', { timeout: 4000 });
  await loadFonts(DATA.screens.map(s => s.tree).concat([{ t: 'T', s: [{ fw: 700 }, { fw: 600 }, { fw: 400 }] }]));

  const want = ['WFM Analyst journeys', 'Admin journeys', 'Screen library', 'Leads & HRBP journeys'];
  const byName = n => figma.root.children.find(p => p.name === n);
  for (const n of want) {
    if (byName(n)) continue;
    // reuse a page none of ours is using (e.g. "Page 4"), else make one; the 4th page is optional
    const spare = figma.root.children.find(p => !want.includes(p.name));
    if (spare) { spare.name = n; continue; }
    try { figma.createPage().name = n; } catch (e) { if (n !== want[3]) throw e; }
  }
  const [wfmPage, adminPage, library] = want.slice(0, 3).map(byName);
  const leadsPage = byName(want[3]) || null;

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
  // DIRA PRO parts and icons become local components, collected here while the screens build
  const compSec = figma.createSection(); compSec.name = 'DIRA PRO components (local)'; library.appendChild(compSec);
  const staging = figma.createFrame(); staging.name = 'Staging'; staging.fills = []; compSec.appendChild(staging);
  COMP_HOME = staging;
  let sy = 0;
  const groups = {};
  for (const s of DATA.screens) if (s.group !== 'Cover') (groups[s.group] = groups[s.group] || []).push(s);
  let done = 0;
  for (const [g, list] of Object.entries(groups)) {
    const sec = figma.createSection(); sec.name = g; library.appendChild(sec);
    let x = 120, y = 160, rowH = 0, maxW = 0;
    for (const [i, s] of list.entries()) {
      if (i && i % PER_ROW === 0) { x = 120; y += rowH + GAP; rowH = 0; }
      let f;
      try { f = build(s.tree, IMG); fitPass(f); } catch (e) { FAILED.push(`${s.key}: ${e && e.message ? e.message : e}`); if (f) f.remove(); continue; }
      const c = figma.createComponentFromNode(f);
      c.name = `${g} / ${s.label}`;
      c.description = `${s.key}${s.note ? ' · ' + s.note : ''}. Generated from the HTML in irakusaReo/staff-segmentation.`;
      sec.appendChild(c); c.x = x; c.y = y;
      x += c.width + GAP; rowH = Math.max(rowH, c.height); maxW = Math.max(maxW, x);
      COMP[s.key] = c;
      done++;
      if (done % 8 === 0) { note(`Built ${done} of ${DATA.screens.length - 2} screens…`, { timeout: 3000 }); await new Promise(r => setTimeout(r, 0)); }
    }
    sec.resizeWithoutConstraints(maxW + 120 - GAP, y + rowH + 160);
    sec.x = 0; sec.y = sy; sy += sec.height + 400;
  }

  // ---- Cover frames (journey map, design system) are built now, while the staging frame
  // still exists: any DIRA PRO part they add (e.g. the persona Avatar) must land in it,
  // never on the page root.
  const COVER = [];
  for (const key of ['journey-map', 'design-system']) {
    const s = DATA.screens.find(z => z.key === key); if (!s) continue;
    let f;
    try { f = build(s.tree, IMG); fitPass(f); f.name = s.label; COVER.push(f); }
    catch (e) { FAILED.push(`${key}: ${e && e.message ? e.message : e}`); if (f && !f.removed) f.remove(); }
  }

  // ---- Components: variant sets per DIRA PRO part, then the icons
  for (const c of staging.children.slice()) fitPass(c);
  const board = figma.createFrame(); board.name = 'DIRA PRO parts'; board.fills = [];
  board.layoutMode = 'VERTICAL'; board.itemSpacing = 80;
  board.paddingTop = board.paddingBottom = board.paddingLeft = board.paddingRight = 120;
  board.primaryAxisSizingMode = 'AUTO'; board.counterAxisSizingMode = 'AUTO';
  compSec.appendChild(board);
  const sets = finishComponents(board);
  for (const c of sets) if (c.parent !== board) board.appendChild(c);
  const iconBox = figma.createFrame(); iconBox.name = 'Icons'; iconBox.fills = [paint('#FFFFFF')];
  iconBox.layoutMode = 'HORIZONTAL'; iconBox.layoutWrap = 'WRAP'; iconBox.itemSpacing = 32; iconBox.counterAxisSpacing = 32;
  iconBox.paddingTop = iconBox.paddingBottom = iconBox.paddingLeft = iconBox.paddingRight = 32;
  iconBox.primaryAxisSizingMode = 'FIXED'; iconBox.counterAxisSizingMode = 'AUTO'; iconBox.resize(2400, 100);
  board.appendChild(iconBox);
  for (const c of [...ICONS.values()].sort((a, b) => a.name.localeCompare(b.name))) iconBox.appendChild(c);
  staging.remove();
  COMP_HOME = board; // anything built after this point still goes to the parts board
  compSec.resizeWithoutConstraints(board.width, board.height);
  compSec.x = -(board.width + 600); compSec.y = 0;

  // ---- Journeys: WFM Analyst on one page, Admin on another. Each journey is a section:
  // title and meta, the happy path left to right, then its branches and states below.
  const keyOf = fr => fr.replace(/^pages\//, '');
  const labelOf = k => { const c = COMP[k]; return c ? c.name.split(' / ').slice(1).join(' / ') : k; };
  const frameName = (id, k) => { const parts = labelOf(k).split(' · '); return `${id} ${parts[0]} / ${parts.slice(1).join(' · ') || 'Default'}`; };
  const KIND = { alt: ['Alternate', '#175CD3'], stop: ['Error', '#D92D20'], state: ['State', '#B54708'] };
  const place = (sec, k, id, cap1, cap2, x, y, kind) => {
    const c = COMP[keyOf(k)]; if (!c) return 0;
    let top = y;
    if (kind) { const tag = text(KIND[kind][0].toUpperCase(), 22, 'Bold', KIND[kind][1]); sec.appendChild(tag); tag.x = x; tag.y = top; top += tag.height + 6; }
    const a = text(id + ' · ' + cap1, 32, 'Semi Bold', '#181D27', 1440); sec.appendChild(a); a.x = x; a.y = top;
    const b = text(cap2 + '   ·   ' + keyOf(k), 24, 'Regular', '#535862', 1440); sec.appendChild(b); b.x = x; b.y = top + a.height + 8;
    const inst = c.createInstance(); inst.name = frameName(id, keyOf(k)); sec.appendChild(inst); inst.x = x; inst.y = b.y + b.height + 32;
    return inst.y + inst.height - y;
  };
  const journeySections = (page, list, startY) => {
    let jy = startY;
    for (const j of list) {
      const sec = figma.createSection(); sec.name = `${j.id} · ${j.name}`; page.appendChild(sec);
      const h1 = text(`${j.id} · ${j.name}`, 56, 'Bold'); sec.appendChild(h1); h1.x = 120; h1.y = 120;
      const meta = text(`${j.role === 'Admin' ? 'Admin' : 'WFM Analyst'} · ${j.stage}\nGoal: ${j.goal}\nTrigger: ${j.trigger}\nRule: ${j.rule}${j.handoff ? '\nHand-off: ' + j.handoff : ''}`, 28, 'Regular', '#414651', 2400);
      sec.appendChild(meta); meta.x = 120; meta.y = 210;
      let y = meta.y + meta.height + 100;
      const hp = text('Happy path', 40, 'Semi Bold', '#1E7B22'); sec.appendChild(hp); hp.x = 120; hp.y = y; y += 90;
      let x = 120, rowH = 0;
      j.steps.forEach((s, i) => { const h = place(sec, s[2], `${j.id}.${i + 1}`, s[0], s[1], x, y); x += 1440 + 200; rowH = Math.max(rowH, h); });
      let w = x;
      if (j.branches.length) {
        y += rowH + 200; x = 120; rowH = 0;
        const lab = text('Branches and states', 40, 'Semi Bold', '#B54708'); sec.appendChild(lab); lab.x = 120; lab.y = y; y += 90;
        const seen = {};
        j.branches.forEach((b, i) => {
          if (i && i % 6 === 0) { x = 120; y += rowH + 200; rowH = 0; }
          seen[b[1]] = (seen[b[1]] || 0) + 1; const id = b[1] + 'abcdefghij'[seen[b[1]] - 1];
          const h = place(sec, b[4], id, b[2], b[3], x, y, b[0]); x += 1440 + 200; rowH = Math.max(rowH, h); w = Math.max(w, x);
        });
      }
      sec.resizeWithoutConstraints(Math.max(w - 80, 2600), y + rowH + 160);
      sec.x = 0; sec.y = jy; jy += sec.height + 400;
    }
  };

  // WFM Analyst page: cover (title, journey map, design system) above the journeys
  await figma.setCurrentPageAsync(wfmPage);
  for (const n of wfmPage.children.slice()) n.remove();
  const n = Object.keys(COMP).length;
  const title = text('Staff Segmentation · WFM Analyst & Admin', 64, 'Bold');
  const sub = text(`CX Intranet on DIRA PRO. ${n} screens generated from irakusaReo/staff-segmentation, including loading, empty, error and validation states. WFM Analyst journeys are on this page, Admin journeys on "Admin journeys", Leads and HRBP journeys on "Leads & HRBP journeys", and every screen is a component on "Screen library". Font is Inter until Proxima Nova is available.`, 24, 'Regular', '#535862', 1800);
  wfmPage.appendChild(title); wfmPage.appendChild(sub); title.x = 0; title.y = -260; sub.x = 0; sub.y = -170;
  let cx = 0, coverH = 0;
  for (const f of COVER) { wfmPage.appendChild(f); f.x = cx; f.y = 0; cx += f.width + 240; coverH = Math.max(coverH, f.height); }
  journeySections(wfmPage, DATA.journeys.filter(j => j.role === 'WFM'), coverH + 600);

  // Admin page
  await figma.setCurrentPageAsync(adminPage);
  for (const n of adminPage.children.slice()) n.remove();
  const at = text('Admin journeys', 64, 'Bold'); adminPage.appendChild(at); at.x = 0; at.y = -260;
  const as = text('A1–A5 and A11–A13 are Admin-only work. A6–A10 are the screens Admin shares with the WFM Analyst, shown with the Admin navigation. Admin changes apply directly and are audited.', 24, 'Regular', '#535862', 1800);
  adminPage.appendChild(as); as.x = 0; as.y = -170;
  journeySections(adminPage, DATA.journeys.filter(j => j.role === 'Admin'), 0);

  // Leads & HRBP page (or below the Admin journeys if there is no fourth page)
  const scoped = DATA.journeys.filter(j => j.role === 'Leads' || j.role === 'HRBP');
  const lt = 'Team, Chapter and Tribe Lead journeys (L1–L6) and HR Business Partner journeys (H1–H5). They see their scope, view only, and propose updates; WFM Admin verifies each proposal (A13).';
  if (leadsPage) {
    await figma.setCurrentPageAsync(leadsPage);
    for (const n of leadsPage.children.slice()) n.remove();
    const h = text('Leads & HRBP journeys', 64, 'Bold'); leadsPage.appendChild(h); h.x = 0; h.y = -260;
    const d = text(lt, 24, 'Regular', '#535862', 1800); leadsPage.appendChild(d); d.x = 0; d.y = -170;
    journeySections(leadsPage, scoped, 0);
  } else {
    const bottom = Math.max(...adminPage.children.filter(n => n.type === 'SECTION').map(n => n.y + n.height)) + 800;
    const h = text('Leads & HRBP journeys', 64, 'Bold'); adminPage.appendChild(h); h.x = 0; h.y = bottom;
    const d = text(lt, 24, 'Regular', '#535862', 1800); adminPage.appendChild(d); d.x = 0; d.y = bottom + 90;
    journeySections(adminPage, scoped, bottom + 400);
  }

  await figma.setCurrentPageAsync(wfmPage);
  figma.viewport.scrollAndZoomIntoView(wfmPage.children.slice(0, 4));
  const secs = Math.round((Date.now() - t0) / 1000);
  let over = 0; for (const c of Object.values(COMP)) over += overflowCheck(c);
  figma.closePlugin(`Done in ${secs}s: ${Object.keys(COMP).length} of ${DATA.screens.length - 2} screens${FAILED.length ? ' (' + FAILED.length + ' failed: ' + FAILED.slice(0, 3).join('; ') + ')' : ''}, all auto layout. ${STATS.components} DIRA PRO components and icons, used ${STATS.instances} times. Fit check: ${FIT.grown} boxes widened for Figma's text, ${over} layers overflowing.`);
}
run().catch(e => figma.closePlugin('Import failed: ' + (e && e.message ? e.message : e)));
