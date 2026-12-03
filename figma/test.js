// Checks the auto layout plan against the browser: every node must land within 2px of
// where Chromium drew it.  node figma/test.js   (after node figma/export.js)
const fs = require('fs');
const path = require('path');
const { planTree, simulate } = require('./layout.js');
const data = JSON.parse(fs.readFileSync(path.join(__dirname, 'build', 'data.json'), 'utf8'));
let worst = 0, bad = 0, total = 0, frames = 0, abs = 0, syn = 0;
const report = [];
for (const s of data.screens) {
  const before = new Map();
  (function walk(n, ox, oy) { before.set(n, [ox, oy, n.w, n.h]); (n.c || []).forEach(c => walk(c, ox + c.x, oy + c.y)); })(s.tree, 0, 0);
  planTree(s.tree);
  const after = simulate(s.tree, 0, 0, new Map());
  let sw = 0, sb = 0;
  for (const [n, b] of before) {
    const a = after.get(n); total++;
    const e = Math.max(Math.abs(a.x - b[0]), Math.abs(a.y - b[1]));
    if (e > 2) { sb++; if (report.length < 15 && e > (process.env.MIN || 1)) report.push(`${s.key} ${n.n || n.t} off by ${e.toFixed(1)} (${b[0]},${b[1]})→(${a.x},${a.y})`); }
    sw = Math.max(sw, e);
  }
  (function cnt(n) { if (n.t === 'F') { frames++; if (n.syn) syn++; } if (n.ab) abs++; (n.c || []).forEach(cnt); })(s.tree);
  worst = Math.max(worst, sw); bad += sb;
}
console.log(`${data.screens.length} screens, ${total} nodes: ${bad} off by more than 2px (worst ${worst.toFixed(1)}px)`);
console.log(`${frames} frames, all auto layout; ${syn} added Row/Column/Spacer/Offset frames; ${abs} absolutely positioned decorations`);
report.forEach(r => console.log('  ' + r));
process.exitCode = bad ? 1 : 0;
