// Pip Parade code structure (v1.190.0): every script and style file stays small (page scripts under 40 KB, any file under
// 80 KB), every one is precached by sw.js, and index.html loads the page scripts in their order with no inline script.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const DIR = path.join(__dirname, '..', 'games', 'pipparade');
const SW = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');
const HTML = fs.readFileSync(path.join(DIR, 'index.html'), 'utf8');
const PAGE = ['ui.js', 'ui-world.js', 'ui-fight.js', 'ui-feel.js', 'ui-hard.js', 'ui-chute.js', 'ui-keep.js', 'ui-end.js'];

test('pipparade files: sizes, precache, load order', () => {
  const files = fs.readdirSync(DIR).filter((f) => /\.(js|css)$/.test(f));
  files.forEach((f) => {
    const kb = fs.statSync(path.join(DIR, f)).size / 1024;
    assert.ok(kb < 80, f + ' is ' + kb.toFixed(1) + ' KB (80 KB max)');
    if (PAGE.includes(f)) assert.ok(kb < 40, f + ' is ' + kb.toFixed(1) + ' KB (page scripts under 40 KB)');
    assert.ok(SW.includes("'./games/pipparade/" + f + "'"), f + ' is precached');
    assert.ok(HTML.includes(/\.css$/.test(f) ? 'href="' + f + '"' : 'src="' + f + '"'), f + ' is loaded by index.html');
  });
  const at = PAGE.map((f) => HTML.indexOf('src="' + f + '"'));
  assert.ok(at.every((x, i) => x > 0 && (!i || x > at[i - 1])), 'page scripts load in order');
  assert.ok(!/<script>(?!\s*<\/script>)|<style>/.test(HTML), 'no inline script or style');
});
