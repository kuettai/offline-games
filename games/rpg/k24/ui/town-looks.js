// Pip Knights24 town looks (RPG-RULES.md rule 3): each town its own chapter-themed LAYOUT and PALETTE.
// K24UI.townLooks[place] = { ch, layout, palette: { bg, card, ink, accent, mute, a, b }, scene: inline SVG string,
//   note: one line of flavour, doors: { talk, shop, inn }: what each service is called here }.
// K24UI.townLook(place) -> that look, or the plain default look for an unknown place. Pure data, node-testable.
// The layouts themselves are drawn by ui/town-layouts.js; css/town-looks.css styles them from the palette vars.
(function (root) {
  'use strict';
  var K24UI = root.K24UI = root.K24UI || { screens: {} };
  // scene strips: 360 x 48, drawn with classes .tl-a / .tl-b / .tl-i / .tl-c (palette colours, css/town-looks.css)
  function svg(body) { return '<svg class="tl-scene-svg" viewBox="0 0 360 48" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">' + body + '</svg>'; }
  var LOOKS = {
    lowferry: { ch: 1, layout: 'crossing', note: 'A fen village on the river. The ferry waits at the landing.',
      palette: { bg: '#e6efe4', card: '#fbfdf7', ink: '#23332b', accent: '#35717d', mute: '#4c5f55', a: '#8fb8c4', b: '#b3a062' },
      doors: { talk: 'Landing bench', shop: "Pedlar's hut", inn: 'Ferry House' },
      scene: svg('<path class="tl-a" d="M0 34q15-6 30 0t30 0 30 0 30 0 30 0 30 0 30 0 30 0 30 0 30 0 30 0 30 0V48H0z"/>' +
        '<path class="tl-i" fill="none" stroke-width="2" d="M14 34V12M20 34V16M26 34V10M300 34V14M307 34V9M314 34V15"/>' +
        '<path class="tl-b" d="M11 12h6v6h-6zM23 10h6v7h-6zM304 9h6v7h-6z"/><path class="tl-c" d="M150 36h60l-8 6h-44z"/><path class="tl-i" stroke-width="2" d="M180 36V22"/>') },
    ringmoot: { ch: 2, layout: 'ring', note: 'The old ring wall. Three doors open on the round moot.',
      palette: { bg: '#e7e3dc', card: '#faf8f4', ink: '#2c2a33', accent: '#5f4584', mute: '#57535f', a: '#b3ab9e', b: '#7d8a5a' },
      doors: { talk: 'Moot stone', shop: 'Wall stall', inn: 'Gatehouse' },
      scene: svg('<path class="tl-a" d="M0 48V26h12v-6h10v6h12v-6h10v6h12v-6h10v6h12v-6h10v6h12v-6h10v6h20V14a26 26 0 0 1 52 0v12h20v-6h10v6h12v-6h10v6h12v-6h10v6h12v-6h10v6h12v-6h10v6H360V48z"/>' +
        '<path class="tl-c" d="M166 48V30a14 14 0 0 1 28 0v18z"/><path class="tl-b" d="M0 44h360v4H0z"/>') },
    coppersteps: { ch: 3, layout: 'steps', note: 'Terraces cut into the copper hill. Climb a step for each door.',
      palette: { bg: '#f3e2d3', card: '#fff8f1', ink: '#3a2216', accent: '#a84c22', mute: '#6a4633', a: '#c98a5a', b: '#5e8a86' },
      doors: { talk: 'Foot of the Steps', shop: 'Ore stall', inn: 'Copper Inn' },
      scene: svg('<path class="tl-a" d="M0 48V40h60v-8h60v-8h60v-8h60v-8h60V8h60v40z"/><path class="tl-b" d="M70 30h8v2h-8zM190 14h8v2h-8zM250 6h8v2h-8z"/>' +
        '<path class="tl-i" fill="none" stroke-width="2" d="M24 40l12-14M30 24l10 6"/>') },
    reedwick: { ch: 3, layout: 'stilts', note: 'Huts on stilts over the fen. Walk the planks between them.',
      palette: { bg: '#e4ebee', card: '#f8fbfc', ink: '#1f3340', accent: '#6e5029', mute: '#4a5e6a', a: '#9fc0cc', b: '#8a6a42' },
      doors: { talk: 'Net hut', shop: 'Trade hut', inn: 'Sleep hut' },
      scene: svg('<path class="tl-a" d="M0 38q20-4 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0 40 0V48H0z"/>' +
        '<path class="tl-b" d="M40 20l20-12 20 12zM250 18l18-10 18 10z"/><path class="tl-c" d="M44 20h32v10H44zM254 18h28v10h-28z"/>' +
        '<path class="tl-i" stroke-width="2" d="M48 30v12M72 30v12M258 28v14M278 28v14M76 26h178"/>') },
    milldowns: { ch: 4, layout: 'mill', note: 'Windmills on the downs. Each sail turns to a door.',
      palette: { bg: '#f4efd6', card: '#fffdf2', ink: '#33301b', accent: '#3f6e9e', mute: '#5e5c43', a: '#d9bb55', b: '#8fb86a' },
      doors: { talk: 'Miller\u2019s yard', shop: 'Flour store', inn: 'Mill loft' },
      scene: svg('<path class="tl-b" d="M0 48V34q60-16 120-4t120-6 120 4V48z"/><path class="tl-a" d="M0 48V40q90-10 180 0t180-2V48z"/>' +
        '<path class="tl-c" d="M284 30l4-16h8l4 16z"/><path class="tl-i" fill="none" stroke-width="2" d="M292 14l-12-10M292 14l12-10M292 14l-12 10M292 14l12 10"/>') },
    bramblewick: { ch: 4, layout: 'hive', note: 'The beekeepers\u2019 hedge village. Every door is a comb cell.',
      palette: { bg: '#fbf0cf', card: '#fffbee', ink: '#3a2a0c', accent: '#8f5806', mute: '#67511f', a: '#f0c24a', b: '#5d8a3c' },
      doors: { talk: 'Hedge gate', shop: 'Honey cell', inn: 'Hive house' },
      scene: svg('<path class="tl-b" d="M0 48V30a14 14 0 0 1 28-2 14 14 0 0 1 28 0 14 14 0 0 1 28 0 14 14 0 0 1 28 2 14 14 0 0 1 28 0 14 14 0 0 1 28-2 14 14 0 0 1 28 2 14 14 0 0 1 28 0 14 14 0 0 1 28 0 14 14 0 0 1 28 0 14 14 0 0 1 28 0 14 14 0 0 1 28 0 14 14 0 0 1 28 0V48z"/>' +
        '<circle class="tl-a" cx="120" cy="12" r="4"/><circle class="tl-a" cx="200" cy="8" r="4"/><circle class="tl-a" cx="260" cy="16" r="4"/>' +
        '<path class="tl-i" fill="none" stroke-width="1.5" d="M116 12h8M196 8h8M256 16h8"/>') },
    tallowmarket: { ch: 5, layout: 'stalls', note: 'The candle city\u2019s great market. Pick a stall under the awnings.',
      palette: { bg: '#f6e9e1', card: '#fffaf6', ink: '#3a1c1c', accent: '#a82d37', mute: '#6a4745', a: '#f2d27a', b: '#3e6e8e' },
      doors: { talk: 'Square well', shop: 'Chandler stall', inn: 'Guild rooms' },
      scene: svg('<path class="tl-c" d="M0 48V28l20-12 20 12v-6l24-14 24 14v8l18-10 18 10v-4l22-14 22 14v6l20-12 20 12v-8l24-14 24 14v8l20-12 20 12V48z"/>' +
        '<path class="tl-b" d="M60 30h8v8h-8zM150 28h8v8h-8zM240 30h8v8h-8z"/><path class="tl-a" d="M310 34h6v14h-6zM326 30h6v18h-6zM342 36h6v12h-6z"/>' +
        '<path class="tl-i" fill="none" stroke-width="1.5" d="M313 34v-4M329 30v-4M345 36v-4"/>') },
    fencauseway: { ch: 3, layout: 'tents', note: 'A Clasp camp on the causeway, taken. Its tents are yours now.',
      palette: { bg: '#ebe6d6', card: '#fbf9f1', ink: '#2d2b1f', accent: '#7d3b2a', mute: '#5a5644', a: '#c9bc92', b: '#6b7150' },
      doors: { talk: 'Camp fire', shop: 'Outpost Store', inn: 'Outpost Tents' },
      scene: svg('<path class="tl-b" d="M0 40h360v8H0z"/><path class="tl-a" d="M40 40l24-26 24 26zM150 40l30-32 30 32zM270 40l24-26 24 26z"/>' +
        '<path class="tl-i" fill="none" stroke-width="2" d="M64 40V14M180 40V8M294 40V14M180 8V0"/><path class="tl-c" d="M180 0h16l-4 4 4 4h-16z"/>') },
    mineroad: { ch: 6, layout: 'track', note: 'The mine road. Ride the cart rail to each stop.',
      palette: { bg: '#e4e2e0', card: '#f9f8f7', ink: '#26231f', accent: '#a8540f', mute: '#555049', a: '#8d8780', b: '#5a4a3a' },
      doors: { talk: 'Lamp post', shop: "Miners' Shop", inn: "Miners' bunks" },
      scene: svg('<path class="tl-a" d="M0 48V30l40-20 40 14 50-22 60 24 50-16 60 20 60-10V48z"/><path class="tl-c" d="M150 48V34a14 14 0 0 1 28 0v14z"/>' +
        '<path class="tl-b" d="M0 44h360v2H0zM10 42h4v6h-4zM40 42h4v6h-4zM70 42h4v6h-4zM100 42h4v6h-4zM200 42h4v6h-4zM230 42h4v6h-4zM260 42h4v6h-4zM290 42h4v6h-4zM320 42h4v6h-4z"/>') }
  };
  var PLAIN = { ch: 0, layout: 'plain', note: '', palette: null, doors: { talk: 'Talk', shop: 'Shop', inn: 'Inn' }, scene: '' };
  K24UI.townLooks = LOOKS;
  K24UI.townLook = function (place) { return LOOKS[place] || PLAIN; };
  // palette -> the css custom properties the town screen root gets (the shared --paper/--card/--ink/--red/--mute too,
  // so cards, buttons and the talk box all take the town's colours)
  K24UI.townVars = function (look) {
    var P = look && look.palette;
    if (!P) return {};
    return { '--paper': P.bg, '--card': P.card, '--ink': P.ink, '--red': P.accent, '--mute': P.mute, '--tl-a': P.a, '--tl-b': P.b };
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = K24UI;
})(typeof window !== 'undefined' ? window : globalThis);
