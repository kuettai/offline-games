// The app's name lives in js/title.js (v1.202.0); the manifest, every page title and the home agree with it.
// Out of step? Run node tools/app-title.js. Run: node --test tests/logic-title.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const TITLE = require('../js/title.js');

const ROOT = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
const RUN = ' (run node tools/app-title.js)';

test('title: one name, and the manifest uses it', () => {
  assert.ok(TITLE.name && TITLE.short && TITLE.name.length <= 40 && TITLE.short.length <= 12, 'name and a short home-screen label');
  const m = JSON.parse(read('manifest.webmanifest'));
  assert.equal(m.name, TITLE.name, 'manifest name' + RUN);
  assert.equal(m.short_name, TITLE.short, 'manifest short_name' + RUN);
});

test('title: the home page title, hidden h1 and About; every page title ends in the name', () => {
  const home = read('index.html');
  assert.match(home, new RegExp('<title>' + TITLE.name + '</title>'), 'index.html <title>' + RUN);
  assert.match(home, new RegExp('<h1 class="vh" id="app-title">' + TITLE.name + '</h1>'), 'the hidden h1' + RUN);
  assert.match(home, new RegExp('<span id="about-name">' + TITLE.name + '</span>'), 'About' + RUN);
  assert.ok(home.indexOf('src="js/title.js"') > 0, 'the home loads js/title.js');
  const pages = ['credits.html', 'stats/index.html', 'whatsnew/index.html']
    .concat(fs.readdirSync(path.join(ROOT, 'games')).map((g) => 'games/' + g + '/index.html').filter((f) => fs.existsSync(path.join(ROOT, f))));
  for (const f of pages) {
    const t = (read(f).match(/<title>([^<]*)<\/title>/) || [])[1] || '';
    assert.ok(t.endsWith(' \u00b7 ' + TITLE.name), f + ': <title>' + t + '</title> ends in " \u00b7 ' + TITLE.name + '"' + RUN);
  }
});
