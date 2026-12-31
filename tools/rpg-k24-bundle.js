// Pip Knights24 preview bundle (KI dev tool, not shipped): writes ONE self-contained HTML file that plays the preview
// by double-click (every script and style sheet inlined, @imports resolved, the icon as a data URI, no outside requests).
// node tools/rpg-k24-bundle.js <out.html>
'use strict';
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), PAGE = path.join(ROOT, 'games/pipknights24/play.html');
const out = process.argv[2] || path.join(process.env.KIROCREW_SCRATCH || ROOT, 'pipknights24-preview.html');
const rd = (f) => fs.readFileSync(f, 'utf8');
function css(file, seen) {
  seen = seen || {}; if (seen[file]) return ''; seen[file] = true;
  return rd(file).replace(/@import\s+url\(["']?([^"')]+)["']?\);?/g, (m, u) => css(path.resolve(path.dirname(file), u), seen));
}
let h = rd(PAGE);
// a page opened from a file has no 'self' origin: drop the CSP meta (the bundle loads nothing from outside anyway)
h = h.replace(/\s*<meta http-equiv="Content-Security-Policy"[^>]*>/, '');
h = h.replace(/<link rel="icon" href="([^"]+)"[^>]*>/, (m, u) => '<link rel="icon" href="data:image/svg+xml;base64,' + fs.readFileSync(path.resolve(path.dirname(PAGE), u)).toString('base64') + '">');
h = h.replace(/<link rel="stylesheet" href="([^"]+)">/g, (m, u) => '<style>\n' + css(path.resolve(path.dirname(PAGE), u)) + '\n</style>');
h = h.replace(/<script defer src="([^"]+)"><\/script>/g, (m, u) => '<script>\n' + rd(path.resolve(path.dirname(PAGE), u)).replace(/<\/script/gi, '<\\/script') + '\n</script>');
// scripts now run inline as they load; the page start hook waits for DOMContentLoaded, which still fires after them
if (/\s(src|href)="(?!data:)[^"#]+"/.test(h.replace(/<script>[\s\S]*?<\/script>/g, '').replace(/<style>[\s\S]*?<\/style>/g, ''))) console.warn('warning: a src/href is left');
fs.writeFileSync(out, h);
console.log('wrote', out, Math.round(h.length / 1024) + ' KB');
