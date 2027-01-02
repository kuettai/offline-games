// Pip Star Crew chapter frames (dev tool, not shipped): one palette and one small SVG per part (panel, slot, button)
// for each chapter, put on with CSS border-image. Writes games/rpg/scenario/star/css/frames.css (data only; how a
// frame is put on is in frames-base.css). Run: node tools/rpg-star-frames.js   (--check: exit 1 if the file is stale)
// Panel: 48 units, slice 16. Slot and button: 30 units, slice 10. Corner art sits in the corners; the middle of each
// edge repeats ('round', or 'stretch' for cut corners), so a frame fits any size. Light mode only (RPG-RULES 3).
'use strict';
const fs = require('fs');
const path = require('path');

function svg(w, body) {
  return "<svg xmlns='http://www.w3.org/2000/svg' width='" + w + "' height='" + w + "' viewBox='0 0 " + w + ' ' + w + "'>" + body + '</svg>';
}
// same art on all four sides: draw the top edge + top-left corner once, then turn it around the middle
function four(w, g) {
  const c = w / 2;
  return [0, 90, 180, 270].map((r) => "<g transform='rotate(" + r + ' ' + c + ' ' + c + ")'>" + g + '</g>').join('');
}
function uri(s) {
  return 'url("data:image/svg+xml,' + s.replace(/%/g, '%25').replace(/#/g, '%23').replace(/</g, '%3C').replace(/>/g, '%3E').replace(/"/g, "'") + '")';
}

// ch -> frame id, palette. bg: page; paper: panel fill; ink: text and outlines; a / b: frame colours; acc: main button
// fill (paper text on it); btn: button fill; mute: small notes. sel (= b) fills a picked button.
const CH = [
  { ch: 1, id: 'ember', town: 'Ember Dome', look: 'copper pipe, rivets, hard shadow',
    p: { bg: '#fbe4b4', paper: '#fff3df', ink: '#3b1d0e', a: '#c8642b', b: '#ffb27a', acc: '#a8461a', btn: '#ffd9a8', mute: '#634330' } },
  { ch: 2, id: 'well', town: 'Wellspring', look: 'pool ripple, palm-leaf corners, teal trim',
    p: { bg: '#f7ebcd', paper: '#fffaf0', ink: '#173632', a: '#2b9a99', b: '#9fd47a', acc: '#1d6f6d', btn: '#e2f3ee', mute: '#3b554f' } },
  { ch: 3, id: 'salt', town: 'Saltmarket', look: 'thin salt line, crystal corners',
    p: { bg: '#e6f1f8', paper: '#ffffff', ink: '#173a52', a: '#8ecbed', b: '#cfe4f1', acc: '#1f6d9e', btn: '#eef7fc', mute: '#3f5f75' } },
  { ch: 4, id: 'lab', town: 'Lab Camp', look: 'tent canvas stitch, pegs, lab-violet glow',
    p: { bg: '#f1e3c4', paper: '#fff7e8', ink: '#2b2142', a: '#8a6fd1', b: '#d9b27a', acc: '#5b3fb0', btn: '#efe9fb', mute: '#574a6b' } },
  { ch: 5, id: 'moon', town: 'Brindle Base', look: 'cut-corner hull plate',
    p: { bg: '#dde4f2', paper: '#fbfcff', ink: '#1d2440', a: '#6f86c8', b: '#b9c6e6', acc: '#3d55a3', btn: '#e8eefb', mute: '#3c446c' } },
  { ch: 6, id: 'drift', town: 'Drift Dock', look: 'ring hull, port lights, root sprouts',
    p: { bg: '#e3e7f5', paper: '#fbfcff', ink: '#1f2347', a: '#7d7ff7', b: '#a6d98a', acc: '#4a4cc2', btn: '#eceeff', mute: '#474c76' } }
];

const ART = {
  // copper pipe: thick pipe line with a light seam, rivets, collars near the corners, hard ink shadow
  ember: (p) => ({
    panel: svg(48, "<rect x='4' y='4' width='43' height='43' rx='10' fill='" + p.ink + "'/>" +
      "<rect x='3.5' y='3.5' width='39' height='39' rx='8' fill='" + p.paper + "' stroke='" + p.a + "' stroke-width='5'/>" +
      "<rect x='3.5' y='3.5' width='39' height='39' rx='8' fill='none' stroke='" + p.b + "' stroke-width='1.2'/>" +
      "<rect x='1' y='1' width='45' height='45' rx='10.5' fill='none' stroke='" + p.ink + "' stroke-width='1.5'/>" +
      four(48, "<circle cx='24' cy='3.5' r='1.5' fill='" + p.ink + "'/><rect x='12' y='0.5' width='2.6' height='6' rx='1' fill='" + p.acc + "' stroke='" + p.ink + "' stroke-width='.8'/>")),
    slot: svg(30, "<rect x='1.5' y='1.5' width='27' height='27' rx='6' fill='" + p.paper + "' stroke='" + p.a + "' stroke-width='2.5'/>" +
      four(30, "<circle cx='4.3' cy='4.3' r='1.3' fill='" + p.ink + "'/>")),
    btn: svg(30, "<rect x='3' y='3' width='26' height='26' rx='9' fill='" + p.ink + "'/>" +
      "<rect x='1.2' y='1.2' width='25.6' height='25.6' rx='9' fill='" + p.btn + "' stroke='" + p.ink + "' stroke-width='2'/>" +
      "<path d='M7 5h14' stroke='#fff' stroke-opacity='.7' stroke-width='1.6' stroke-linecap='round'/>"),
    rep: 'round'
  }),
  // oasis pool: rounded teal rim, a ripple line inside, a small palm leaf in each corner, soft ink shadow
  well: (p) => ({
    panel: svg(48, "<rect x='3' y='3' width='44' height='44' rx='12' fill='" + p.ink + "' opacity='.85'/>" +
      "<rect x='1.5' y='1.5' width='43' height='43' rx='12' fill='" + p.paper + "' stroke='" + p.a + "' stroke-width='3'/>" +
      four(48, "<path d='M16 7q2-1.6 4 0t4 0 4 0 4 0' fill='none' stroke='" + p.a + "' stroke-opacity='.6' stroke-width='1.1'/>" +
        "<path d='M3.5 10.5q1-6 7-7M3.5 10.5q4-1 5.5-5M3.5 10.5q-.5-4 2-6.5' fill='none' stroke='" + p.b + "' stroke-width='2' stroke-linecap='round'/>" +
        "<circle cx='3.6' cy='10.4' r='1.1' fill='" + p.ink + "'/>")),
    slot: svg(30, "<rect x='1.2' y='1.2' width='27.6' height='27.6' rx='8' fill='" + p.paper + "' stroke='" + p.a + "' stroke-width='2'/>" +
      "<path d='M4 25.5q2.5-1.6 5.5 0t5.5 0 5.5 0 5.5 0' fill='none' stroke='" + p.a + "' stroke-opacity='.45' stroke-width='1'/>"),
    btn: svg(30, "<rect x='2.6' y='2.6' width='26.4' height='26.4' rx='11' fill='" + p.ink + "' opacity='.85'/>" +
      "<rect x='1' y='1' width='26.4' height='26.4' rx='11' fill='" + p.btn + "' stroke='" + p.acc + "' stroke-width='2'/>"),
    rep: 'round'
  }),
  // salt crust: thin pale line, a tiny salt crystal on each edge, diamond crystals in the corners, no shadow
  salt: (p) => ({
    panel: svg(48, "<rect x='2' y='2' width='44' height='44' rx='3' fill='" + p.paper + "' stroke='" + p.a + "' stroke-width='2'/>" +
      "<rect x='6' y='6' width='36' height='36' rx='1.5' fill='none' stroke='" + p.b + "' stroke-width='1' stroke-dasharray='2 2'/>" +
      four(48, "<path d='M24 0.5l1.8 1.8-1.8 1.8-1.8-1.8z' fill='" + p.acc + "'/><path d='M6 0.5l5.5 5.5-5.5 5.5-5.5-5.5z' fill='" + p.paper + "' stroke='" + p.acc + "' stroke-width='1.2'/><path d='M6 3.5l2.5 2.5-2.5 2.5-2.5-2.5z' fill='" + p.a + "'/>")),
    slot: svg(30, "<rect x='1' y='1' width='28' height='28' rx='2' fill='" + p.paper + "' stroke='" + p.a + "' stroke-width='1.6'/>" +
      "<path d='M1 26.5h28' stroke='" + p.b + "' stroke-width='2'/>"),
    btn: svg(30, "<path d='M5 1h20l4 4v20l-4 4H5l-4-4V5z' fill='" + p.btn + "' stroke='" + p.acc + "' stroke-width='1.8'/>"),
    rep: 'round'
  }),
  // dig-camp canvas: tan canvas edge with a dark running stitch, a violet glow line inside, tent pegs in the corners
  lab: (p) => ({
    panel: svg(48, "<rect x='3.5' y='3.5' width='43' height='43' rx='5' fill='" + p.ink + "'/>" +
      "<rect x='2' y='2' width='42' height='42' rx='5' fill='" + p.paper + "' stroke='" + p.b + "' stroke-width='4'/>" +
      "<rect x='7' y='7' width='32' height='32' rx='2' fill='none' stroke='" + p.a + "' stroke-opacity='.75' stroke-width='1.4'/>" +
      "<rect x='0.8' y='0.8' width='44.4' height='44.4' rx='6' fill='none' stroke='" + p.ink + "' stroke-width='1.3'/>" +
      four(48, "<path d='M16 2h16' stroke='" + p.ink + "' stroke-width='1' stroke-dasharray='2.5 2'/>" +
        "<path d='M3 9l3-7 3 7z' fill='" + p.a + "' stroke='" + p.ink + "' stroke-width='.8' stroke-linejoin='round'/>")),
    slot: svg(30, "<rect x='1.2' y='1.2' width='27.6' height='27.6' rx='3' fill='" + p.paper + "' stroke='" + p.b + "' stroke-width='2.4'/>" +
      "<path d='M4 4.5h22' stroke='" + p.a + "' stroke-opacity='.55' stroke-width='1'/>"),
    btn: svg(30, "<rect x='3' y='3' width='26' height='26' rx='5' fill='" + p.ink + "'/>" +
      "<rect x='1' y='1' width='26' height='26' rx='5' fill='" + p.btn + "' stroke='" + p.ink + "' stroke-width='1.8'/>" +
      "<path d='M5 4.5h18' stroke='" + p.a + "' stroke-opacity='.7' stroke-width='1.6' stroke-linecap='round'/>"),
    rep: 'round'
  }),
  // moon hull: cut corners, a bolt on each cut, a frost line on top, a blue plate with a hard shadow
  moon: (p) => ({
    panel: svg(48, "<path d='M14 4h30l0 0v30l-10 10H4V14z' transform='translate(1.5 1.5)' fill='" + p.ink + "'/>" +
      "<path d='M12 2h34v32l-12 12H2V12z' fill='" + p.paper + "' stroke='" + p.a + "' stroke-width='3'/>" +
      "<path d='M12 2h34v32l-12 12H2V12z' fill='none' stroke='" + p.ink + "' stroke-width='1'/>" +
      "<path d='M13 6h29v27l-10 9H6V13z' fill='none' stroke='" + p.b + "' stroke-width='1'/>" +
      "<circle cx='7' cy='7' r='1.6' fill='" + p.ink + "'/><circle cx='41' cy='41' r='1.6' fill='" + p.ink + "'/>" +
      "<path d='M20 2.2l2 2.2 2-2.2 2 2.2 2-2.2' fill='none' stroke='#fff' stroke-width='1'/>"),
    slot: svg(30, "<path d='M7 1h22v21l-7 7H1V8z' fill='" + p.paper + "' stroke='" + p.a + "' stroke-width='2'/>"),
    btn: svg(30, "<path d='M8 3h21v18l-8 8H3V11z' fill='" + p.ink + "'/><path d='M7 1h21v18l-8 8H1V9z' fill='" + p.btn + "' stroke='" + p.ink + "' stroke-width='1.8'/>"),
    rep: 'stretch'
  }),
  // ring station hull: round capsule with a double periwinkle ring, a port light on each edge, a root sprout in the corners
  drift: (p) => ({
    panel: svg(48, "<rect x='1.5' y='1.5' width='45' height='45' rx='15' fill='" + p.paper + "' stroke='" + p.ink + "' stroke-width='1.4'/>" +
      "<rect x='3.5' y='3.5' width='41' height='41' rx='13' fill='none' stroke='" + p.a + "' stroke-width='2.6'/>" +
      "<rect x='7' y='7' width='34' height='34' rx='9.5' fill='none' stroke='" + p.a + "' stroke-opacity='.45' stroke-width='1'/>" +
      four(48, "<circle cx='24' cy='3.5' r='1.7' fill='" + p.paper + "' stroke='" + p.ink + "' stroke-width='.9'/>" +
        "<path d='M2.5 13q3-1 4-5' fill='none' stroke='" + p.ink + "' stroke-width='.9'/><path d='M6.5 8q-3-1.5-3.5-4.5 3 0 3.5 4.5z' fill='" + p.b + "' stroke='" + p.ink + "' stroke-width='.8'/>")),
    slot: svg(30, "<rect x='1' y='1' width='28' height='28' rx='10' fill='" + p.paper + "' stroke='" + p.a + "' stroke-width='2'/>" +
      "<circle cx='15' cy='26' r='1' fill='" + p.a + "'/><circle cx='11' cy='26' r='.8' fill='" + p.a + "' fill-opacity='.6'/><circle cx='19' cy='26' r='.8' fill='" + p.a + "' fill-opacity='.6'/>"),
    btn: svg(30, "<rect x='1' y='1' width='28' height='28' rx='12' fill='" + p.btn + "' stroke='" + p.a + "' stroke-width='2.2'/>" +
      "<rect x='.4' y='.4' width='29.2' height='29.2' rx='13' fill='none' stroke='" + p.ink + "' stroke-width='.8'/>"),
    rep: 'round'
  })
};

// A faint tile behind the screen, one per chapter. `marks` lists the colours and opacities drawn on bg (for contrast).
function tile(c) {
  const p = c.p;
  switch (c.id) {
    case 'ember': return { w: 64, s: "<svg xmlns='http://www.w3.org/2000/svg' width='64' height='64'><path d='M0 20h26a6 6 0 0 1 6 6v38' fill='none' stroke='" + p.a + "' stroke-opacity='.22' stroke-width='4'/><circle cx='50' cy='12' r='2' fill='" + p.a + "' fill-opacity='.3'/></svg>", marks: [[p.a, 0.22], [p.a, 0.3]] };
    case 'well': return { w: 60, s: "<svg xmlns='http://www.w3.org/2000/svg' width='60' height='60'><path d='M6 44q6-4 12 0t12 0' fill='none' stroke='" + p.a + "' stroke-opacity='.28' stroke-width='1.6'/><path d='M44 22q-2-8 6-10M44 22q3-6 10-4M44 22v10' fill='none' stroke='" + p.b + "' stroke-opacity='.4' stroke-width='1.6' stroke-linecap='round'/></svg>", marks: [[p.a, 0.28], [p.b, 0.4]] };
    case 'salt': return { w: 56, s: "<svg xmlns='http://www.w3.org/2000/svg' width='56' height='56'><path d='M14 10l3 3-3 3-3-3z M42 38l2 2-2 2-2-2z' fill='" + p.a + "' fill-opacity='.55'/><path d='M0 50q7-3 14 0t14 0 14 0 14 0' fill='none' stroke='" + p.a + "' stroke-opacity='.35'/></svg>", marks: [[p.a, 0.55], [p.a, 0.35]] };
    case 'lab': return { w: 64, s: "<svg xmlns='http://www.w3.org/2000/svg' width='64' height='64'><path d='M14 12v8l-6 12h16l-6-12v-8z' fill='none' stroke='" + p.a + "' stroke-opacity='.3' stroke-width='1.6' stroke-linejoin='round'/><path d='M40 50l6-10 6 10z' fill='" + p.b + "' fill-opacity='.35'/></svg>", marks: [[p.a, 0.3], [p.b, 0.35]] };
    case 'moon': return { w: 70, s: "<svg xmlns='http://www.w3.org/2000/svg' width='70' height='70'><circle cx='18' cy='20' r='6' fill='none' stroke='" + p.a + "' stroke-opacity='.25' stroke-width='2'/><circle cx='52' cy='50' r='1.4' fill='" + p.a + "' fill-opacity='.4'/><circle cx='58' cy='14' r='1' fill='" + p.a + "' fill-opacity='.4'/></svg>", marks: [[p.a, 0.25], [p.a, 0.4]] };
    default: return { w: 66, s: "<svg xmlns='http://www.w3.org/2000/svg' width='66' height='66'><ellipse cx='22' cy='24' rx='13' ry='5' fill='none' stroke='" + p.a + "' stroke-opacity='.28' stroke-width='1.6'/><circle cx='22' cy='24' r='3' fill='" + p.a + "' fill-opacity='.3'/><path d='M50 46l1 3 3 1-3 1-1 3-1-3-3-1 3-1z' fill='" + p.a + "' fill-opacity='.35'/></svg>", marks: [[p.a, 0.28], [p.a, 0.3], [p.a, 0.35]] };
  }
}

function parts(c) {
  const p = c.p, a = ART[c.id](p);
  return { panel: a.panel, slot: a.slot, btn: a.btn, rep: a.rep,
    go: ART[c.id](Object.assign({}, p, { btn: p.acc })).btn,
    sel: ART[c.id](Object.assign({}, p, { btn: p.b })).btn,
    off: ART[c.id](Object.assign({}, p, { paper: p.bg })).slot };
}

// One block per chapter, under .rp[data-frame="<id>"] (set by games/pipstarcrew/frames.js).
function css() {
  const out = ['/* Pip Star Crew chapter frames: one palette, tile and frame set per chapter. Made by tools/rpg-star-frames.js; do not edit by hand.',
    '   How a frame is put on: frames-base.css. Light mode only. */'];
  for (const c of CH) {
    const p = c.p, f = parts(c), t = tile(c), k = '.rp[data-frame="' + c.id + '"]';
    out.push('/* ch' + c.ch + ' ' + c.town + ': ' + c.look + ' */');
    out.push(k + '{--n:' + p.ink + ';--paper:' + p.paper + ';--fr-a:' + p.a + ';--fr-b:' + p.b + ';--fr-acc:' + p.acc + ';--fr-mute:' + p.mute + ';--fr-bg:' + p.bg +
      ';color:' + p.ink + ';background:' + p.bg + ' ' + uri(t.s) + ' 0 0/' + t.w + 'px ' + t.w + 'px repeat}');
    out.push(k + ' .rp-card{border-image-source:' + uri(f.panel) + ';border-image-repeat:' + f.rep + '}');
    out.push(k + ' .rp-card.rp-line{border-image-source:' + uri(f.slot) + ';border-image-repeat:' + f.rep + '}');
    out.push(k + ' .rp-card.rp-line.off{border-image-source:' + uri(f.off) + '}');
    out.push(k + ' .rp-btn{border-image-source:' + uri(f.btn) + '}');
    out.push(k + ' .rp-btn.sel{border-image-source:' + uri(f.sel) + '}');
    out.push(k + ' .rp-btn.go{border-image-source:' + uri(f.go) + '}');
  }
  return out.join('\n') + '\n';
}

// WCAG contrast
function lum(h) {
  h = h.replace('#', '');
  return [0, 2, 4].map((i) => { const c = parseInt(h.substr(i, 2), 16) / 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); })
    .reduce((s, c, i) => s + c * [0.2126, 0.7152, 0.0722][i], 0);
}
function ratio(a, b) { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
function mix(bg, fg, al) {
  const h = (s, i) => parseInt(s.replace('#', '').substr(i, 2), 16);
  return '#' + [0, 2, 4].map((i) => Math.round(h(bg, i) * (1 - al) + h(fg, i) * al).toString(16).padStart(2, '0')).join('');
}
// Every text / fill pair a frame puts text on. 'tile' rows: the darkest mark of the faint tile on the page colour.
function contrast(c) {
  const p = c.p, marks = tile(c).marks.map((m) => mix(p.bg, m[0], m[1]));
  const worst = (fg) => Math.min.apply(null, [p.bg].concat(marks).map((m) => ratio(fg, m)));
  return {
    'ink on panel': ratio(p.ink, p.paper), 'note on panel': ratio(p.mute, p.paper), 'ink on button': ratio(p.ink, p.btn),
    'ink on picked': ratio(p.ink, p.b), 'main button': ratio(p.paper, p.acc), 'note on locked row': ratio(p.mute, p.bg),
    'shop grey on panel': ratio('#6b6b6b', p.paper), 'shop red on panel': ratio('#b3261e', p.paper), 'shop green on panel': ratio('#187a3a', p.paper),
    'ink over tile': worst(p.ink), 'note over tile': worst(p.mute)
  };
}

const FILE = path.join(__dirname, '..', 'games', 'rpg', 'scenario', 'star', 'css', 'frames.css');
module.exports = { CH, css, contrast, ratio, FILE, ids: CH.map((c) => c.id) };

if (require.main === module) {
  const want = css();
  if (process.argv.includes('--check')) {
    const have = fs.existsSync(FILE) ? fs.readFileSync(FILE, 'utf8') : '';
    if (have !== want) { console.error('stale: run node tools/rpg-star-frames.js'); process.exit(1); }
    console.log('frames.css up to date');
  } else {
    fs.mkdirSync(path.dirname(FILE), { recursive: true });
    fs.writeFileSync(FILE, want);
    console.log('wrote ' + path.relative(process.cwd(), FILE) + ' ' + want.length + ' bytes');
  }
  for (const c of CH) {
    const r = contrast(c), v = Object.values(r);
    console.log('ch' + c.ch + ' ' + c.id + ' lowest ' + Math.min.apply(null, v).toFixed(2) + ' ' + Object.entries(r).map((e) => e[0] + '=' + e[1].toFixed(1)).join(', '));
  }
}
