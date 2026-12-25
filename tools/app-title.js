// Write the app's name from js/title.js (TITLE) into every place a page or the install shows it (v1.202.0).
// Rename: edit TITLE in js/title.js, then run: node tools/app-title.js [--dry]
// The old name is the one in manifest.webmanifest. It changes: the manifest name and short_name, every page
// <title> ("Sudoku · <name>", the home "<name>"), the home's hidden h1, About and apple-mobile-web-app-title,
// the What's new intro, and the names in tests and page tools that check a page title.
// tests/logic-title.test.js fails while any of them is out of step.
'use strict';
const fs = require('fs');
const path = require('path');
const TITLE = require('../js/title.js');

const ROOT = path.join(__dirname, '..');
const MANIFEST = path.join(ROOT, 'manifest.webmanifest');
const SKIP = new Set(['node_modules', '.git', 'img', 'icons']);

// Every page, plus the js / test files that spell the name.
function files() {
  const out = [];
  (function walk(d) {
    for (const f of fs.readdirSync(d)) {
      if (SKIP.has(f)) continue;
      const p = path.join(d, f), st = fs.statSync(p);
      if (st.isDirectory()) walk(p);
      else if (/\.(html|js)$/.test(f) && p !== path.join(ROOT, 'js', 'title.js') && p !== __filename) out.push(p);
    }
  })(ROOT);
  return out;
}
function esc(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

function main() {
  const dry = process.argv.includes('--dry');
  const m = JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));
  const oldName = m.name, oldShort = m.short_name;
  const changed = [];
  if (oldName !== TITLE.name || oldShort !== TITLE.short) {
    m.name = TITLE.name; m.short_name = TITLE.short;
    const src = fs.readFileSync(MANIFEST, 'utf8')
      .replace(/("name":\s*)"[^"]*"/, '$1' + JSON.stringify(TITLE.name)).replace(/("short_name":\s*)"[^"]*"/, '$1' + JSON.stringify(TITLE.short));
    if (!dry) fs.writeFileSync(MANIFEST, src);
    changed.push('manifest.webmanifest');
  }
  for (const f of files()) {
    let s = fs.readFileSync(f, 'utf8'), t = s;
    if (oldName !== TITLE.name) t = t.replace(new RegExp(esc(oldName), 'g'), TITLE.name);
    t = t.replace(/(<meta name="apple-mobile-web-app-title" content=")[^"]*"/, '$1' + TITLE.short + '"');
    if (t !== s) { if (!dry) fs.writeFileSync(f, t); changed.push(path.relative(ROOT, f)); }
  }
  console.log((dry ? 'would change: ' : 'changed: ') + (changed.length ? changed.join(', ') : 'nothing, all say ' + TITLE.name));
}

if (require.main === module) main();
