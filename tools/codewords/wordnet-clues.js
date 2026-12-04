// Short crossword clues from Princeton WordNet 3.0 (licence in LICENSES.md). Not shipped.
// const clueFor = require('./wordnet-clues.js')(<WordNet dict folder>, { isValid });
// clueFor('walked') -> 'Used one's feet to advance' | null
//
// How a clue is made:
//  1. Find the word's senses: the word itself, or its base form (cats -> cat,
//     walked -> walk, went -> go) from WordNet's own rules and exception lists.
//  2. Senses in order of use (index.sense tag counts, then WordNet's sense
//     order). Skip a sense whose gloss is crude or offensive, or that names a
//     person or place (a capitalised lemma), or that is marked slang.
//  3. Clue = the gloss up to the first ';', without a leading a/an/the. Over 40
//     characters: cut at a clause edge ("that", "which", a comma ...). Else the
//     sense's synonyms ("Large, big").
//  4. For a plural or a verb form, the clue is put in the same form (its head
//     noun made plural, its first verb made past / -ing / -s).
//  5. Never a clue that holds the answer or its stem (walking for WALKED).
const fs = require('fs');
const path = require('path');

const BAD = /\b(offensive|vulgar|obscene|derogatory|disparaging|slur|slang|sexual|sexually|sex|genital|genitals|penis|vagina|vulva|testicles?|copulat\w*|intercourse|prostitut\w*|masturbat\w*|orgasm|erotic|porn\w*|feces|faeces|excrement|urinat\w*|defecat\w*|buttocks|anus|rectum|breasts?|nipple|whore|bastard|damn|hell|crap|piss|semen|sperm|menstrua\w*|homosexual|lesbian|racial|ethnic|nigger|negro|jew|jewish|nazi|murder\w*|suicide|torture|contemptuous|insulting|stupid|idiot)\b/i;
const STOP_HEAD = new Set(['that', 'which', 'who', 'whose', 'where', 'when', 'usually', 'especially', 'typically', 'often', 'used', 'having', 'with', 'in', 'of', 'for', 'from', 'by', 'as', 'on', 'at', 'to', 'or', 'and', 'consisting', 'made', 'containing', 'such', 'into', 'like', 'between', 'about', 'without', 'under', 'over', 'resembling', 'being', 'found', 'native', 'growing', 'producing', 'belonging', 'designed', 'worn', 'served', 'considered', 'regarded', 'held', 'formed', 'than', 'through', 'within', 'around', 'against', 'across', 'along', 'among', 'after', 'before', 'during', 'up', 'down', 'out', 'off', 'together', 'chiefly', 'mainly', 'mostly', 'all', 'is', 'are', 'can', 'not']);
const WEAK_END = new Set(['two', 'three', 'four', 'usually', 'often', 'especially', 'typically', 'chiefly', 'mainly', 'mostly', 'also', 'etc', 'a', 'an', 'the', 'of', 'to', 'or', 'and', 'in', 'on', 'by', 'for', 'with', 'as', 'at', 'from', 'is', 'be', 'into', 'that', 'its', 'their', 'his', 'her', 'one', 'one\'s', 'some', 'any', 'very', 'more', 'most', 'than', 'not', 'no', 'so', 'such', 'are', 'was']);
// Clause edges, strongest first: the longest head that fits, from the first group that gives one.
const CUTS = [[';', ':', ',', ' consisting ', ' that ', ' which ', ' who ', ' whose ', ' where ', ' when ', ' usually ', ' especially ', ' typically ', ' often ', ' used ', ' having ', ' esp. '],
  [' with ', ' in ', ' for ', ' from ', ' by ', ' as ', ' between ', ' on ', ' at ', ' through ', ' into '], [' or ', ' and ', ' of ', ' to ']];
const MAX = 40;

// Irregular verbs a gloss often starts with: base -> [3rd, past, -ing].
const IRREG = {
  be: ['is', 'was', 'being'], have: ['has', 'had', 'having'], do: ['does', 'did', 'doing'], go: ['goes', 'went', 'going']
};
// Irregular past forms (base -> past) of verbs that start glosses and our clues.
const PAST = {};
('put put set set cut cut let let hit hit shut shut hurt hurt cost cost spread spread make made take took give gave get got ' +
  'come came keep kept hold held bring brought run ran see saw say said tell told feel felt find found leave left lose lost ' +
  'pay paid send sent sit sat stand stood throw threw break broke fall fell fly flew grow grew know knew eat ate sell sold ' +
  'think thought buy bought catch caught build built spend spent meet met lead led hear heard mean meant become became ' +
  'begin began draw drew drive drove write wrote speak spoke wear wore win won swim swam sing sang ride rode rise rose ' +
  'shake shook strike struck hang hung hide hid bite bit light lit freeze froze choose chose forget forgot stick stuck ' +
  'dig dug shoot shot sleep slept feed fed bend bent lend lent deal dealt bind bound tear tore steal stole wake woke ' +
  'blow blew lay laid lie lay swing swung sweep swept weep wept seek sought teach taught fight fought ring rang sink sank ' +
  'drink drank shine shone slide slid spin spun split split burst burst cast cast undergo underwent undertake undertook ' +
  'overcome overcame withdraw withdrew understand understood').split(' ').forEach(function (w, i, a) { if (i % 2 === 0) PAST[w] = a[i + 1]; });

module.exports = function wordnet(dir, opts) {
  const isValid = (opts && opts.isValid) || (() => true);
  const read = (f) => fs.readFileSync(path.join(dir, f), 'utf8').split('\n');
  const POS = { 1: 'n', 2: 'v', 3: 'a', 4: 'r', 5: 'a' };
  const FILE = { n: 'noun', v: 'verb', a: 'adj', r: 'adv' };
  const data = {};
  for (const p of ['n', 'v', 'a', 'r']) {
    const m = new Map();
    for (const l of read('data.' + FILE[p])) {
      if (!l || l[0] === ' ') continue;
      m.set(l.slice(0, 8), l);
    }
    data[p] = m;
  }
  // lemma -> [{ pos, off, num, tags }]
  const senses = new Map();
  for (const l of read('index.sense')) {
    if (!l) continue;
    const [key, off, num, tags] = l.split(' ');
    const lemma = key.slice(0, key.indexOf('%')), pos = POS[key[key.indexOf('%') + 1]];
    if (!senses.has(lemma)) senses.set(lemma, []);
    senses.get(lemma).push({ pos, off, num: +num, tags: +tags });
  }
  // Exception lists: form -> [base] per pos, and base -> [forms] for verbs / nouns.
  const exc = {}, back = { n: new Map(), v: new Map() };
  for (const p of ['n', 'v', 'a', 'r']) {
    exc[p] = new Map();
    for (const l of read(FILE[p] + '.exc')) {
      const [form, ...bases] = l.trim().split(' ');
      if (!form || !bases.length) continue;
      exc[p].set(form, bases);
      if (back[p]) for (const b of bases) { if (!back[p].has(b)) back[p].set(b, []); back[p].get(b).push(form); }
    }
  }
  const hasPos = (w, p) => (senses.get(w) || []).some((s) => s.pos === p);

  // Base forms of w: [{ lemma, pos, form }] where form is '', 'pl', 'v3', 'vd', 'vg', 'er', 'est'.
  function bases(w) {
    const out = [];
    const add = (lemma, pos, form) => { if (lemma !== w && hasPos(lemma, pos) && !out.some((o) => o.lemma === lemma && o.pos === pos)) out.push({ lemma, pos, form }); };
    (exc.n.get(w) || []).forEach((b) => add(b, 'n', 'pl'));
    if (/ies$/.test(w)) add(w.slice(0, -3) + 'y', 'n', 'pl');
    if (/(s|x|z|ch|sh)es$/.test(w)) add(w.slice(0, -2), 'n', 'pl');
    if (/men$/.test(w)) add(w.slice(0, -3) + 'man', 'n', 'pl');
    if (/[^s]s$/.test(w)) add(w.slice(0, -1), 'n', 'pl');
    const ve = exc.v.get(w) || [];
    ve.forEach((b) => add(b, 'v', /ing$/.test(w) ? 'vg' : 'vd'));
    if (/ies$/.test(w)) add(w.slice(0, -3) + 'y', 'v', 'v3');
    if (/es$/.test(w)) { add(w.slice(0, -2), 'v', 'v3'); add(w.slice(0, -1), 'v', 'v3'); }
    if (/[^s]s$/.test(w)) add(w.slice(0, -1), 'v', 'v3');
    if (/ied$/.test(w)) add(w.slice(0, -3) + 'y', 'v', 'vd');
    if (/ed$/.test(w)) {
      add(w.slice(0, -1), 'v', 'vd'); add(w.slice(0, -2), 'v', 'vd');
      if (/(.)\1ed$/.test(w)) add(w.slice(0, -3), 'v', 'vd');
    }
    if (/ing$/.test(w)) {
      add(w.slice(0, -3), 'v', 'vg'); add(w.slice(0, -3) + 'e', 'v', 'vg');
      if (/(.)\1ing$/.test(w)) add(w.slice(0, -4), 'v', 'vg');
      if (/ying$/.test(w)) add(w.slice(0, -4) + 'ie', 'v', 'vg');
    }
    (exc.a.get(w) || []).forEach((b) => add(b, 'a', /est$/.test(w) ? 'est' : 'er'));
    if (/ier$/.test(w)) add(w.slice(0, -3) + 'y', 'a', 'er');
    if (/iest$/.test(w)) add(w.slice(0, -4) + 'y', 'a', 'est');
    if (/er$/.test(w)) { add(w.slice(0, -2), 'a', 'er'); add(w.slice(0, -1), 'a', 'er'); if (/(.)\1er$/.test(w)) add(w.slice(0, -3), 'a', 'er'); }
    if (/est$/.test(w)) { add(w.slice(0, -3), 'a', 'est'); add(w.slice(0, -2), 'a', 'est'); if (/(.)\1est$/.test(w)) add(w.slice(0, -4), 'a', 'est'); }
    return out;
  }

  // ---- inflecting a clue ----
  function pick(cands, dflt) { return cands.find((c) => isValid(c)) || dflt; }
  const SAME = new Set(['deer', 'sheep', 'fish', 'moose', 'salmon', 'trout', 'cod', 'aircraft', 'series', 'species', 'swine', 'cattle']);
  function plural(n) {
    if (SAME.has(n)) return n;
    const ex = (back.n.get(n) || []).filter(isValid);
    if (ex.length) return ex.sort((a, b) => a.length - b.length)[0];
    return /[^aeiou]y$/.test(n) ? n.slice(0, -1) + 'ies' : /(s|x|z|ch|sh)$/.test(n) ? n + 'es' : n + 's';
  }
  function verbForm(v, form) {
    const k = { v3: 0, vd: 1, vg: 2 }[form];
    if (IRREG[v]) return IRREG[v][k];
    if (form === 'v3') {
      if (/[^aeiou]y$/.test(v)) return v.slice(0, -1) + 'ies';
      if (/(s|x|z|ch|sh|o)$/.test(v)) return v + 'es';
      return v + 's';
    }
    if (form === 'vd') {
      if (PAST[v]) return PAST[v];
      const ex = (back.v.get(v) || []).filter((f) => !/ing$/.test(f) && isValid(f)).sort((a, b) => /en$/.test(a) - /en$/.test(b));
      if (ex.length && !isValid(v + 'ed') && !isValid(v + 'd')) return ex[0];
      if (/e$/.test(v)) return v + 'd';
      if (/[^aeiou]y$/.test(v)) return v.slice(0, -1) + 'ied';
      return pick([v + v.slice(-1) + 'ed', v + 'ed'].filter((c, i) => i || /[^aeiou][aeiou][bdgklmnprt]$/.test(v)), v + 'ed');
    }
    if (/ie$/.test(v)) return v.slice(0, -2) + 'ying';
    if (/[^eoy]e$/.test(v)) return v.slice(0, -1) + 'ing';
    return pick([v + v.slice(-1) + 'ing', v + 'ing'].filter((c, i) => i || /[^aeiou][aeiou][bdgklmnprt]$/.test(v)), v + 'ing');
  }
  // The clue in the answer's form, or null when that is not safe to do by rule
  // (the caller then tags the base clue: "(pl.)", "(past)" ...).
  const TAG = { pl: ' (pl.)', v3: ' (-s)', vd: ' (past)', vg: ' (-ing)' };
  function pluralClue(text) {
    const t = text.split(' ');
    if (/^(it|you|what|where|how|they|this|something|someone|one|any|most|more)$/i.test(t[0])) return null;
    let h = t.findIndex((x, i) => i > 0 && STOP_HEAD.has(x.toLowerCase()));
    if (h < 0) h = t.length;
    const head = t[h - 1];
    if (h < t.length && /^(or|and)$/.test(t[h])) return null;
    if (!/^[a-z]+$/.test(head) || /ly$/.test(head) || /^(it|them|you|me|us|him|her|one|something)$/.test(head) || !hasPos(head, 'n')) return null;
    for (let i = 0; i < h - 1; i++) if (/[^a-zA-Z'-]/.test(t[i]) || /^(or|and|you|your|it|we|they|i)$/.test(t[i])) return null;
    if (h < t.length && /^(that|which|who)$/.test(t[h])) return null;
    t[h - 1] = plural(head);
    if (t[0] === 'a' || t[0] === 'an') t.shift();
    return t.join(' ');
  }
  function verbClue(text, form) {
    const parts = text.split(/(, | or | and )/);
    for (let k = 0; k < parts.length; k += 2) {
      const t = parts[k].split(' ');
      const ok = /^[a-z]+$/.test(t[0]) && hasPos(t[0], 'v');
      if (!ok) { if (k === 0) return null; continue; }
      t[0] = verbForm(t[0], form);
      parts[k] = t.join(' ');
    }
    return parts.join('');
  }
  function inflect(text, form, pos) {
    if (form === 'pl' && pos === 'n') return pluralClue(text);
    if ((form === 'v3' || form === 'vd' || form === 'vg') && pos === 'v') return verbClue(text, form);
    if (form === 'er') return 'More ' + text;
    if (form === 'est') return 'Most ' + text;
    return text;
  }
  function tagged(text, form) { return text + (TAG[form] || ''); }

  // ---- making the text ----
  function gloss(line) {
    let g = line.slice(line.indexOf('| ') + 2).trim();
    g = g.split(';')[0].replace(/\([^)]*\)/g, '').replace(/"[^"]*"/g, '').replace(/\s+/g, ' ').trim();
    g = g.replace(/^[a-z]+: */i, '').replace(/^(informal terms?|informal|slang|archaic|old-fashioned) (for )?/i, '').replace(/^(a|an|the) /i, '');
    return g.replace(/[,:]$/, '').trim();
  }
  function shorten(g) {
    if (g.length <= MAX) return g;
    for (const group of CUTS) {
      let best = '';
      for (const c of group) {
        let at = -1;
        while ((at = g.indexOf(c, at + 1)) >= 0) {
          const head = g.slice(0, at).trim().replace(/[,;:]+$/, '');
          const last = head.split(' ').pop();
          if (head.length <= MAX && head.length > best.length && head.length >= 8 && !WEAK_END.has(last) && !STOP_HEAD.has(last) && !/ing$/.test(last)) best = head;
        }
      }
      if (best) return best;
    }
    return '';
  }
  function words(line) {
    const f = line.split(' '), n = parseInt(f[3], 16), out = [];
    for (let i = 0; i < n; i++) out.push(f[4 + 2 * i].replace(/\(.*\)$/, ''));
    return out;
  }
  function stems(list) {
    const out = new Set();
    for (const x of list) {
      const s = x.toLowerCase();
      out.add(s.length >= 7 ? s.slice(0, s.length - 2) : s.length >= 5 ? s.slice(0, s.length - 1) : s.length === 4 && /e$/.test(s) ? s.slice(0, 3) : s);
    }
    return [...out];
  }
  function leaks(text, ws) {
    const st = stems(ws);
    return text.toLowerCase().split(/[^a-z']+/).some((t) => t.length >= 3 && st.some((s) => t.startsWith(s) || (t.length >= 4 && s.startsWith(t) && t.length >= s.length - 1)));
  }
  const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  // The answer's plain roots (funded -> fund, walking -> walk), so a clue never holds them.
  function roots(w) {
    const out = bases(w).map((x) => x.lemma);
    for (const e of ["ing", "ed", "es", "s", "d", "er", "est", "ly", "ness"]) if (w.endsWith(e) && w.length - e.length >= 3) out.push(w.slice(0, -e.length));
    return out;
  }
  function fromSense(w, b, s) {
    const line = data[s.pos].get(s.off);
    if (!line) return null;
    const wl = words(line);
    const me = wl.find((x) => x.toLowerCase() === b.lemma);
    if (me && /[A-Z]/.test(me)) return null;                 // a name sense (Paris, Jack)
    const full = line.slice(line.indexOf('| ') + 2);
    if (BAD.test(full)) return null;
    const avoid = [w, b.lemma].concat(roots(w));
    let g = shorten(gloss(line));
    if (g && !leaks(g, avoid) && !/\bterms?\b/.test(g)) {
      const t = inflect(g, b.form, s.pos) || tagged(g, b.form);
      if (t.length <= MAX + 4 && !leaks(t, avoid)) return cap(t);
    }
    const syn = wl.map((x) => x.replace(/_/g, ' ')).filter((x) => x.toLowerCase() !== b.lemma && !/[A-Z]/.test(x) && !leaks(x, avoid) && x.length <= 18);
    if (syn.length) {
      if (!/^(er|est)$/.test(b.form)) {
        const parts = syn.slice(0, 2).map((x) => (b.form && !x.includes(' ') ? inflect(x, b.form, s.pos) : x));
        const t = parts.every(Boolean) ? parts.join(', ') : tagged(syn.slice(0, 2).join(', '), b.form);
        if (t.length <= MAX + 4) return cap(t);
      }
    }
    return null;
  }

  function clueFor(word) {
    const w = String(word).toLowerCase();
    const direct = (senses.get(w) || []).map((s) => ({ b: { lemma: w, pos: s.pos, form: '' }, s }));
    const morph = [];
    for (const b of bases(w)) for (const s of senses.get(b.lemma)) if (s.pos === b.pos) morph.push({ b, s });
    const top = (l) => l.reduce((m, x) => Math.max(m, x.s.tags), 0);
    let all;
    if (direct.length && top(direct) * 2 >= top(morph)) all = direct.concat(morph);
    else all = morph.concat(direct);
    const order = { n: 0, v: 1, a: 2, r: 3 };
    // Parts of speech by how often their senses are used (SemCor tag counts); inside one,
    // WordNet's own sense order (most used first).
    const used = {};
    all.forEach((x) => { const k = x.b.lemma + x.s.pos; used[k] = (used[k] || 0) + x.s.tags; });
    const rank = (x) => used[x.b.lemma + x.s.pos];
    // Most-used sense first; WordNet's own order and pos breaks ties.
    const primary = all.filter((x) => (direct.length && top(direct) * 2 >= top(morph) ? x.b.form === '' : x.b.form !== ''));
    const rest = all.filter((x) => primary.indexOf(x) < 0);
    const sorter = (x, y) => rank(y) - rank(x) || x.s.num - y.s.num || order[x.s.pos] - order[y.s.pos];
    for (const x of primary.sort(sorter).concat(rest.sort(sorter))) {
      const c = fromSense(w, x.b, x.s);
      if (c) return c;
    }
    return null;
  };
  clueFor.bases = bases;
  clueFor.inflect = (text, form, pos) => {
    const t = inflect(text.charAt(0).toLowerCase() + text.slice(1), form, pos);
    return t ? cap(t) : null;
  };
  clueFor.tagged = tagged;
  clueFor.leaks = leaks;
  return clueFor;
};
