// Pip Star Crew art: a small icon for every weapon, armor and charm (Outline Pop: thick navy outline, one bright fill,
// a white shine). art.gearIcon(id) returns an SVG string (viewBox 0 0 32 32); the ui shows it in Gear, shops and loot.
// Gear with no entry here gets its slot's icon. Owner: story art job. No outside images, light mode only.
(function (root) {
  'use strict';
  var A = root.RPGStarArt = root.RPGStarArt || {};
  var N = '#1f2433', W = 'stroke="' + N + '" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"';
  function svg(body) { return '<svg class="gi" viewBox="0 0 32 32" aria-hidden="true">' + body + '</svg>'; }
  var KIND = {
    blaster: function (c) { return '<path d="M5 13h17l3-3h3v8h-3l-2-2h-3l-2 8h-5l1-8H5z" fill="' + c + '" ' + W + '/><path d="M8 15h8" stroke="#fff" stroke-width="2" stroke-linecap="round"/>'; },
    wrench: function (c) { return '<path d="M20 4a6 6 0 0 0-5 8L5 22a3 3 0 0 0 5 5l10-10a6 6 0 0 0 8-5l-4 2-3-3 2-4a6 6 0 0 0-3-3z" fill="' + c + '" ' + W + '/><path d="M8 24l2-2" stroke="#fff" stroke-width="2" stroke-linecap="round"/>'; },
    fists: function (c) { return '<path d="M7 12a3 3 0 0 1 6 0v-1a3 3 0 0 1 6 0 3 3 0 0 1 6 1v8a7 7 0 0 1-7 7h-4a7 7 0 0 1-7-7z" fill="' + c + '" ' + W + '/><path d="M13 12v4M19 12v4" ' + W + '/>'; },
    staff: function (c) { return '<path d="M9 28L21 12" ' + W + ' stroke-width="4"/><path d="M9 28L21 12" stroke="#c98a4b" stroke-width="1.6" stroke-linecap="round"/><circle cx="23" cy="9" r="5" fill="' + c + '" ' + W + '/><circle cx="21.5" cy="7.5" r="1.4" fill="#fff"/>'; },
    vest: function (c) { return '<path d="M10 5l6 4 6-4 5 4-2 6v12H7V15L5 9z" fill="' + c + '" ' + W + '/><path d="M16 9v18" ' + W + '/>'; },
    coat: function (c) { return '<path d="M11 4h10l6 6-3 3v15H8V13l-3-3z" fill="' + c + '" ' + W + '/><path d="M16 6v22M12 4l4 6 4-6" ' + W + ' fill="none"/>'; },
    mail: function (c) { return '<path d="M6 7l10-3 10 3v9c0 6-5 10-10 12C11 26 6 22 6 16z" fill="' + c + '" ' + W + '/><path d="M11 12h10M11 17h10" stroke="#fff" stroke-width="2" stroke-linecap="round"/>'; },
    robe: function (c) { return '<path d="M12 4h8l3 6 4 18H5l4-18z" fill="' + c + '" ' + W + '/><path d="M12 4l4 5 4-5M10 20h12" ' + W + ' fill="none"/>'; },
    cloak: function (c) { return '<path d="M16 4c-7 0-9 8-11 24h22C25 12 23 4 16 4z" fill="' + c + '" ' + W + '/><path d="M12 14c2 2 6 2 8 0" ' + W + ' fill="none"/>'; },
    charm: function (c) { return '<path d="M11 4c0 4 10 4 10 0" ' + W + ' fill="none"/><circle cx="16" cy="18" r="9" fill="' + c + '" ' + W + '/><circle cx="13" cy="15" r="2" fill="#fff"/>'; },
    lens: function (c) { return '<circle cx="13" cy="13" r="8" fill="' + c + '" ' + W + '/><path d="M19 19l8 8" ' + W + ' stroke-width="4"/><path d="M10 10l2-2" stroke="#fff" stroke-width="2" stroke-linecap="round"/>'; },
    cog: function (c) { return '<path d="M14 3h4l1 4 3 1 3-2 3 3-2 3 1 3 4 1v4l-4 1-1 3 2 3-3 3-3-2-3 1-1 4h-4l-1-4-3-1-3 2-3-3 2-3-1-3-4-1v-4l4-1 1-3-2-3 3-3 3 2 3-1z" fill="' + c + '" ' + W + '/><circle cx="16" cy="16" r="4" fill="#fff" ' + W + '/>'; },
    ribbon: function (c) { return '<path d="M16 15L6 8v12zM16 15l10-7v12zM14 16l-4 12 4-2 2 3 1-12z" fill="' + c + '" ' + W + '/><circle cx="16" cy="15" r="3" fill="#fff" ' + W + '/>'; },
    boots: function (c) { return '<path d="M8 4h9v14l9 4v6H6V20z" fill="' + c + '" ' + W + '/><path d="M8 10h9" stroke="#fff" stroke-width="2" stroke-linecap="round"/>'; }
  };
  // gear id -> [kind, fill]
  var ICON = {
    pea: ['blaster', '#7ee0a1'], brass: ['blaster', '#f5c542'], coil: ['blaster', '#6ec6ff'], arcblaster: ['blaster', '#b28cff'], c3_harpoon: ['blaster', '#4fe3ec'],
    wrench: ['wrench', '#c9ced6'], heavywrench: ['wrench', '#9aa3b0'], pipewrench: ['wrench', '#ff9f43'], hookwrench: ['wrench', '#ff6b8b'], c3_anchorwrench: ['wrench', '#5aa0ff'],
    knuckles: ['fists', '#f5c542'], ironfists: ['fists', '#9aa3b0'], kitegaunt: ['fists', '#ff6b8b'], c3_tidefists: ['fists', '#4fe3ec'],
    c3_reedstaff: ['staff', '#a8e063'], c3_coralstaff: ['staff', '#ff8a80'], c3_brinestaff: ['staff', '#4fe3ec'],
    vest: ['vest', '#7ee0a1'], ridervest: ['vest', '#ff9f43'], coat: ['coat', '#ffffff'], dunecoat: ['coat', '#f2d28b'], captaincoat: ['coat', '#5aa0ff'], c3_sailcoat: ['coat', '#e7fbff'],
    rustplate: ['mail', '#d9824b'], dunemail: ['mail', '#f2d28b'], c3_saltmail: ['mail', '#f4f1ea'], mothcloak: ['cloak', '#b28cff'], c3_robe: ['robe', '#6ec6ff'],
    lampcharm: ['charm', '#f5c542'], windcharm: ['charm', '#a8e063'], c3_impcharm: ['charm', '#ff8a80'], c3_pearlcharm: ['charm', '#fdf6ff'],
    pumpgear: ['cog', '#ff9f43'], frostlens: ['lens', '#4fe3ec'], kiteribbon: ['ribbon', '#ff6b8b'], burrowboots: ['boots', '#d9824b'], c3_brineboots: ['boots', '#5aa0ff'],
    sandscarf: ['ribbon', '#f2d28b'], c3_eelcharm: ['charm', '#f5e663'], c5_warmstone: ['charm', '#ff9f43'],
    c3_kelpwrap: ['robe', '#5fbf7a'], c5_heatcoat: ['coat', '#ff8a5c'], c6_insulsuit: ['mail', '#f5e663']
  };
  var SLOT = { weapon: ['blaster', '#c9ced6'], armor: ['vest', '#c9ced6'], charm: ['charm', '#c9ced6'] };
  // The icon for a gear id (slot: the gear's slot, for gear with no entry).
  A.gearIcon = function (id, slot) {
    var k = ICON[id] || SLOT[slot] || null;
    return k ? svg(KIND[k[0]](k[1])) : '';
  };
  A.gearIconIds = function () { return Object.keys(ICON); };
})(typeof window !== 'undefined' ? window : globalThis);
