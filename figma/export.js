// Renders every page with Chromium and writes the Figma import plugin.
//   node figma/export.js            -> figma/plugin/code.js (+ manifest.json)
//   node figma/export.js login.html -> only that page, to figma/build/<name>.json (for testing)
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { serializePage } = require('./serialize.js');

const ROOT = path.resolve(__dirname, '..');
const REG = JSON.parse(fs.readFileSync(path.join(__dirname, 'registry.json'), 'utf8'));

function journeys() {
  const html = fs.readFileSync(path.join(ROOT, 'docs/journey-map.html'), 'utf8');
  const src = html.split('const J = ')[1].split(';\n\nconst esc')[0];
  return Function('return ' + src)();
}

// Shrink the data: icons go in a shared table, default text values are dropped.
const SVGS = [], SVG_IDX = new Map();
function compact(n) {
  if (n.t === 'S') { if (!SVG_IDX.has(n.svg)) { SVG_IDX.set(n.svg, SVGS.length); SVGS.push(n.svg); } n.v = SVG_IDX.get(n.svg); delete n.svg; }
  if (n.t === 'T') for (const s of n.s) { if (!s.ls) delete s.ls; if (!s.td) delete s.td; if (!s.it) delete s.it; if (s.ff === 'Proxima Nova') delete s.ff; if (s.fw === 400) delete s.fw; }
  (n.c || []).forEach(compact);
  return n;
}

async function main() {
  const only = process.argv[2];
  const pages = only ? [{ file: only, label: only }] : [
    ...REG.map(r => ({ file: 'pages/' + r.file, key: r.file, label: r.label, group: r.group, note: r.note })),
    { file: 'design-system.html', key: 'design-system', label: 'Design system', group: 'Cover' },
    { file: 'docs/journey-map.html', key: 'journey-map', label: 'Journey map', group: 'Cover' },
  ];
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const fn = serializePage.toString();
  const screens = [];
  const images = {};
  for (const p of pages) {
    const file = p.file.startsWith('pages/') || p.file.includes('/') || p.file.endsWith('.html') && !p.file.startsWith('login') ? p.file : 'pages/' + p.file;
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('file://' + path.join(ROOT, file));
    await page.waitForTimeout(250);
    const h = await page.evaluate(() => document.documentElement.scrollHeight);
    await page.setViewportSize({ width: 1440, height: h });
    await page.waitForTimeout(150);
    const out = await page.evaluate(`(${fn})('body')`);
    for (const src of out.imgs) {
      const abs = path.resolve(path.dirname(path.join(ROOT, file)), src);
      const key = path.relative(ROOT, abs);
      if (!images[key]) images[key] = fs.readFileSync(abs).toString('base64');
      // rewrite src to the repo-relative key
      const fix = n => { if (n.t === 'I' && n.src === src) n.src = key; (n.c || []).forEach(fix); };
      fix(out.tree);
    }
    screens.push({ key: p.key || p.file, label: p.label, group: p.group, note: p.note, tree: compact(out.tree) });
    process.stdout.write('.');
  }
  await browser.close();
  console.log('\n' + screens.length + ' screens');
  if (only) {
    fs.mkdirSync(path.join(__dirname, 'build'), { recursive: true });
    const name = path.join(__dirname, 'build', only.replace(/[/.]/g, '_') + '.json');
    fs.writeFileSync(name, JSON.stringify({ screens, images, svgs: SVGS }));
    console.log(name, fs.statSync(name).size);
    return;
  }
  const data = { screens, images, svgs: SVGS, journeys: journeys() };
  fs.mkdirSync(path.join(__dirname, 'build'), { recursive: true });
  fs.writeFileSync(path.join(__dirname, 'build', 'data.json'), JSON.stringify(data)); // for figma/test.js
  const builder = fs.readFileSync(path.join(__dirname, 'layout.js'), 'utf8') + '\n' + fs.readFileSync(path.join(__dirname, 'builder.js'), 'utf8');
  const main = fs.readFileSync(path.join(__dirname, 'plugin-main.js'), 'utf8');
  fs.mkdirSync(path.join(__dirname, 'plugin'), { recursive: true });
  fs.writeFileSync(path.join(__dirname, 'plugin', 'code.js'), builder + '\nconst DATA = ' + JSON.stringify(data) + ';\n' + main);
  console.log('plugin/code.js', fs.statSync(path.join(__dirname, 'plugin', 'code.js')).size);
}
main();
