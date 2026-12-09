// Runs the whole plugin against a mock Figma API, to catch run-order bugs before Andre imports it.
//   node figma/smoke.js            (after node figma/export.js) file shaped like Andre's: WFM, "Page 4", Admin, Screen library
//   LIMIT3=1 node figma/smoke.js   a fresh file on a plan that refuses a fourth page
// The mock is strict where Figma is: appending to a removed node throws, as in the real API.
const fs = require('fs');
const path = require('path');
const vm = require('vm');

let ids = 0;
const all = [];
function node(type, props = {}) {
  const n = {
    id: '1:' + (++ids), type, name: type, parent: null, removed: false, children: [],
    x: 0, y: 0, width: 100, height: 100, fills: [], strokes: [], characters: '', fontSize: 12,
    appendChild(c) {
      if (n.removed) throw new Error('The node with id ' + n.id + ' has been removed');
      if (c.parent) c.parent.children.splice(c.parent.children.indexOf(c), 1);
      c.parent = n; n.children.push(c);
    },
    insertChild(i, c) { n.appendChild(c); n.children.splice(n.children.indexOf(c), 1); n.children.splice(i, 0, c); },
    remove() { if (n.parent) n.parent.children.splice(n.parent.children.indexOf(n), 1); n.parent = null; n.removed = true; },
    resize(w, h) { n.width = w; n.height = h; },
    resizeWithoutConstraints(w, h) { n.width = w; n.height = h; },
    findAll(f) { const out = []; (function w(m) { for (const c of m.children) { if (!f || f(c)) out.push(c); w(c); } })(n); return out; },
    findOne(f) { return n.findAll(f)[0] || null; },
    createInstance() { const i = node('INSTANCE'); i.mainComponent = n; i.width = n.width; i.height = n.height; place(i); return i; },
    swapComponent(c) { n.mainComponent = c; },
    setRangeFontName() {}, setRangeFontSize() {}, setRangeFills() {}, setRangeTextDecoration() {}, setRangeLetterSpacing() {}, setRangeLineHeight() {},
    getRangeFontName() { return { family: 'Inter', style: 'Regular' }; },
    ...props,
  };
  all.push(n);
  return n;
}
const root = node('DOCUMENT');
let current = null;
function place(n) { current.appendChild(n); }
function mk(type) { return () => { const n = node(type); place(n); return n; }; }

const figma = {
  root,
  get currentPage() { return current; },
  createPage() { if (process.env.LIMIT3 && root.children.length >= 3) throw new Error('Starter plan: 3 pages'); const p = node('PAGE'); root.appendChild(p); return p; },
  async setCurrentPageAsync(p) { current = p; },
  async loadFontAsync() {},
  notify() {},
  createImage() { return { hash: 'h' }; },
  base64Decode() { return new Uint8Array(); },
  createFrame: mk('FRAME'), createText: mk('TEXT'), createRectangle: mk('RECTANGLE'), createEllipse: mk('ELLIPSE'), createSection: mk('SECTION'),
  createNodeFromSvg() { const f = node('FRAME'); place(f); f.appendChild(node('VECTOR')); return f; },
  createComponentFromNode(f) {
    const c = node('COMPONENT'); const p = f.parent || current; p.appendChild(c);
    c.width = f.width; c.height = f.height; for (const k of f.children.slice()) c.appendChild(k); f.remove(); return c;
  },
  combineAsVariants(list, parent) { const s = node('COMPONENT_SET'); parent.appendChild(s); for (const c of list) s.appendChild(c); return s; },
  viewport: { scrollAndZoomIntoView() {} },
  closePlugin(msg) { result = msg; },
};
let result = null;
const start = process.env.LIMIT3 ? ['Page 1'] : ['WFM Analyst journeys', 'Page 4', 'Admin journeys', 'Screen library'];
for (const n of start) { const pg = node('PAGE'); pg.name = n; root.appendChild(pg); }
current = root.children[0];

const dir = __dirname;
const data = fs.readFileSync(path.join(dir, 'build', 'data.json'), 'utf8');
const code = fs.readFileSync(path.join(dir, 'layout.js'), 'utf8') + '\n' + fs.readFileSync(path.join(dir, 'builder.js'), 'utf8')
  + '\nconst DATA = ' + data + ';\n' + fs.readFileSync(path.join(dir, 'plugin-main.js'), 'utf8');
const ctx = { figma, console, setTimeout, Date, Math, JSON, Object, Array, String, Number, Map, Set, Promise, Error, module: {}, require: undefined };
vm.createContext(ctx);
vm.runInContext(code, ctx, { filename: 'code.js' });

(async function wait() {
  for (let i = 0; i < 600 && !result; i++) await new Promise(r => setTimeout(r, 50));
  const DATAj = JSON.parse(data);
  const pages = root.children.map(p => p.name);
  const [wfm, admin, lib, leads] = ['WFM Analyst journeys', 'Admin journeys', 'Screen library', 'Leads & HRBP journeys'].map(n => root.children.find(p => p.name === n));
  const secNames = pg => pg.children.filter(c => c.type === 'SECTION').map(c => c.name.split(' · ')[0]);
  const stray = wfm.children.filter(c => !['TEXT', 'SECTION'].includes(c.type) && !['Journey map', 'Design system'].includes(c.name)).map(c => c.name);
  const used = new Set(); for (const pg of [wfm, admin, leads].filter(Boolean)) for (const i of pg.findAll(x => x.type === 'INSTANCE' && x.mainComponent && x.mainComponent.type === 'COMPONENT' && /\//.test(x.mainComponent.name) && x.parent && x.parent.type === 'SECTION')) used.add(i.mainComponent.name);
  const comps = lib.findAll(x => x.type === 'COMPONENT' && x.parent && x.parent.type === 'SECTION' && x.parent.name !== 'DIRA PRO components (local)');
  const ids = r => DATAj.journeys.filter(j => r.includes(j.role)).map(j => j.id);
  const wantW = ids(['WFM']), wantL = ids(['Leads', 'HRBP']), wantA = leads ? ids(['Admin']) : ids(['Admin']).concat(wantL);
  console.log('closePlugin:', result);
  console.log('pages:', pages.join(' | '));
  console.log('WFM sections:', secNames(wfm).join(' '));
  console.log('Admin sections:', secNames(admin).join(' '));
  console.log('Leads & HRBP sections:', leads ? secNames(leads).join(' ') : '(no fourth page: on the Admin page)');
  console.log('library screen components:', comps.length, '· used in journeys:', used.size);
  console.log('stray top-level nodes on WFM page:', stray.length ? stray.join(', ') : 'none');
  const ok = result && result.startsWith('Done') && !/failed/.test(result) && !stray.length
    && JSON.stringify(secNames(wfm)) === JSON.stringify(wantW) && JSON.stringify(secNames(admin)) === JSON.stringify(wantA)
    && (!leads || JSON.stringify(secNames(leads)) === JSON.stringify(wantL)) && root.children.length === (process.env.LIMIT3 ? 3 : 4)
    && comps.length === DATAj.screens.length - 2 && used.size === comps.length;
  console.log(ok ? 'PASS' : 'FAIL');
  process.exitCode = ok ? 0 : 1;
})();
