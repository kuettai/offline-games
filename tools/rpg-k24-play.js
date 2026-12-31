// Knights24 tool: rewrite games/pipknights24/play.html's k24 script tags from games/rpg/k24/files.js (all folders, page order).
// node tools/rpg-k24-play.js [repoRoot]
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(process.argv[2] || path.join(__dirname, ".."));
const P = path.join(ROOT, 'games/pipknights24/play.html');
for (const k of Object.keys(require.cache)) if (k.includes('/games/rpg/k24/')) delete require.cache[k];
const { FILES } = require(path.join(ROOT, 'games/rpg/k24/files.js'));
let h = fs.readFileSync(P, 'utf8');
const lines = h.split('\n'), out = [];
let done = false;
for (const l of lines) {
  if (/<script defer src="\.\.\/rpg\/k24\//.test(l)) {
    if (!done) { for (const f of FILES) out.push(`  <script defer src="../rpg/k24/${f}"></script>`); done = true; }
    continue;
  }
  out.push(l);
}
fs.writeFileSync(P, out.join('\n'));
console.log('play.html k24 tags:', FILES.length);
