// Pip Ember & Ribbon node entry: loads every data file in page order and returns the scenario def, the same one the
// page builds. Chapters are found, not listed: each chN/files.js that exists (ch1..ch7) adds its IDS file and FILES
// after the base files, in chapter order. So a chapter line adds its chN/ folder and never edits this file.
'use strict';
const fs = require('fs');
const path = require('path');
const BASE = ['heroes.js', 'skills.js', 'items.js', 'people.js', 'text.js'];
const CHAPTERS = [1, 2, 3, 4, 5, 6, 7].map((n) => 'ch' + n).filter((c) => fs.existsSync(path.join(__dirname, c, 'files.js')))
  .map((c) => require('./' + c + '/files.js'));
const IDS = ['ids.js'].concat(CHAPTERS.map((C) => C.IDS));
const FILES = BASE.concat(...CHAPTERS.map((C) => C.FILES));
// Art in page order: the look theme first (after games/rpg/art/kit.js + portrait.js), then the cast, then chapters.
const BASE_ART = ['art/theme.js', 'art/cast.js', 'art/heroes.js', 'art/places.js', 'art/cuts.js'];
const ART = BASE_ART.concat(...CHAPTERS.map((C) => C.ART || []));
const CUTS = [].concat(...CHAPTERS.map((C) => C.CUTS || []));
const ribbon = require('./ribbon.js');
const ids = ribbon.mergeIds(IDS.map((f) => require('./' + f)));
const parts = FILES.map((f) => require('./' + f));
module.exports = ribbon.build(parts, ids);
Object.defineProperty(module.exports, 'FILES', { value: FILES });
Object.defineProperty(module.exports, 'IDS', { value: IDS });
Object.defineProperty(module.exports, 'ART', { value: ART });
Object.defineProperty(module.exports, 'CUTS', { value: CUTS });
