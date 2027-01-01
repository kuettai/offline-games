// RPG engine part 11: words and looks for the fight screen, as pure functions the ui and tests share.
// The battle log line for each fight event, foe labels (two of a kind get A / B), the HP colour band,
// which animation an action gets, and the Gear page's card for a tech or skill. Names come from the data only.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.RPG;

  function nm(D, id) { var x = D.heroes[id] || (D.people && D.people[id]) || D.techs[id] || D.items[id] || D.gear[id] || D.foes[id]; return x ? x.name : String(id); }
  // A foe's name for the log and its bar: "Sand Crab", or "Sand Crab A" / "Sand Crab B" when the fight has two.
  RPG.foeLabel = function (D, b, uid) {
    var f = RPG.foeByUid(b, uid);
    if (!f) return 'foe';
    var same = b.foes.filter(function (o) { return o.id === f.id; });
    return D.foes[f.id].name + (same.length > 1 ? ' ' + 'ABCDEFGH'.charAt(same.indexOf(f)) : '');
  };
  function dmg(n, crit) { return n + ' damage' + (crit ? ' (crit!)' : '') + '.'; }
  function guard(e) { return e.shield ? ' The shield soaks most of it.' : ''; }
  // The core of a calmed boss (the Hush Heart) goes quiet; it is not beaten.
  function quiet(D, b, uid) { var f = RPG.foeByUid(b, uid); return !!f && !!D.foes[f.id].core && !!RPG.calmWin && RPG.calmWin(D, b); }
  function els(list) { return list.map(function (k) { return k.charAt(0).toUpperCase() + k.slice(1); }).join(', '); }
  // One log line for a fight event, or '' (events with no words, like an EN spend).
  RPG.logLine = function (D, b, e) {
    var H = function (id) { return nm(D, id); }, F = function (uid) { return RPG.foeLabel(D, b, uid); };
    switch (e.t) {
      case 'hit':
        if (e.immune) return H(e.hero) + (e.tech ? ' uses ' + H(e.tech) + ' on ' : ' hits ') + F(e.foe) + ': no effect.';
        if (e.shrug) return H(e.hero) + (e.tech ? ' uses ' + H(e.tech) + ' on ' : ' hits ') + F(e.foe) + ': it shrugs it off. Try a tech.';
        if (e.miss) return H(e.hero) + (e.tech ? ' uses ' + H(e.tech) + ' on ' : ' swings at ') + F(e.foe) + ': miss.';
        return H(e.hero) + (e.tech ? ' uses ' + H(e.tech) + ' on ' : ' hits ') + F(e.foe) + ': ' + dmg(e.dmg, e.crit) + guard(e);
      case 'tech': return H(e.hero) + ' uses ' + H(e.tech) + ' on ' + F(e.foe) + ': ' + (e.immune ? 'no effect.' : dmg(e.dmg) + guard(e));
      case 'area': return D.combos[e.id].name + ' hits ' + F(e.foe) + ': ' + (e.immune ? 'no effect.' : dmg(e.dmg) + guard(e));
      case 'peek': return H(e.hero) + ' scans ' + F(e.foe) + ': ' + e.hp + '/' + e.max + ' HP' + (e.weak.length ? '. Weak: ' + els(e.weak) : '') + (e.resist.length ? '. Resists: ' + els(e.resist) : '') + (e.next ? '. Next: ' + e.next : '') + (e.hits ? '. Attacks: ' + els(e.hits) : '') + '.';
      case 'powerdown': return H(e.hero) + ' uses ' + H(e.tech) + ': ' + (e.n ? e.n + ' machine' + (e.n > 1 ? 's power' : ' powers') + ' down.' : 'nothing powers down.');
      case 'shieldoff': return e.text || 'The shield is down!';
      case 'regrow': return e.text || F(e.foe) + ' grows back!';
      case 'grow': return e.again ? F(e.foe) + ' grows back!' : '';
      case 'form': return D.bosses[e.boss].name + ' is not done yet!';
      case 'useon': return H(e.hero) + ' uses ' + H(e.item) + ' on ' + F(e.foe) + '!';
      case 'raise': return H(e.hero) + ' uses ' + H(e.tech || e.item) + ' on ' + H(e.target) + ': up again with ' + e.hp + ' HP.';
      case 'debuff': return (e.hero && e.tech ? H(e.hero) + ' uses ' + H(e.tech) + ' on ' + F(e.foe) : F(e.foe)) + ': ' + RPG.modWords(e.mods) + ' for ' + e.rounds + ' round' + (e.rounds > 1 ? 's' : '') + '.';
      case 'sleep': return H(e.hero) + ' uses ' + H(e.tech) + ' on ' + F(e.foe) + ': ' + (e.ok ? 'it falls asleep and drifts off.' : e.why === 'boss' ? 'it is too big to lull.' : 'it stays awake.');
      case 'unshell': return H(e.hero) + ' uses ' + H(e.tech) + ' on ' + F(e.foe) + ': ' + (e.ok ? 'its shell is off for ' + e.rounds + ' rounds!' : 'it has no shell.');
      case 'reshell': return F(e.foe) + ' is hard again.';
      case 'dive': return e.text || F(e.foe) + ' dives out of reach!';
      case 'phase': return e.text || F(e.foe) + ' gets angry!';
      case 'combo':
        if (e.green) return (e.first ? 'New combo! ' : '') + D.combos[e.id].name + ': every hero is healed, gets EN and DEF up.';
        if (e.haven) return (e.first ? 'New combo! ' : '') + D.combos[e.id].name + ': every hero is healed and shielded.';
        if (e.sleep != null) return (e.first ? 'New combo! ' : '') + D.combos[e.id].name + ': ' + (e.sleep ? e.sleep + ' foe' + (e.sleep > 1 ? 's fall' : ' falls') + ' asleep and leave' + (e.sleep > 1 ? '' : 's') + '.' : 'no foe can sleep here.');
        return (e.first ? 'New combo! ' : '') + D.combos[e.id].name + ' on ' + F(e.foe) + ': ' + (e.immune ? 'no effect.' : dmg(e.dmg) + guard(e));
      case 'heal': if (e.combo) return H(e.target) + ': +' + e.n + ' HP.';
        return H(e.hero) + ' uses ' + H(e.tech || e.item) + ' on ' + H(e.target) + ': +' + e.n + ' HP.';
      case 'en': return H(e.target) + ' gets +' + e.n + ' EN.';
      case 'cure': return H(e.hero) + ' is free of ' + D.status[e.status].name + '.';
      case 'buff': if (e.combo) return H(e.target) + ': DEF up for ' + e.rounds + ' rounds.';
        return H(e.hero) + ' uses ' + H(e.tech) + ' on ' + H(e.target) + (e.buff === 'cover' ? ': ' + H(e.hero) + ' takes the hits.' : e.buff === 'cut' ? ': less damage for ' + e.rounds + ' rounds.' : e.buff === 'quick' ? ': one slot sooner next round.' : e.buff === 'def' ? ': DEF up for ' + e.rounds + ' rounds.' : ': half damage this round.');
      case 'cover': return H(e.hero) + ' steps in front of ' + H(e.ally) + '!';
      case 'guard': return H(e.hero) + ' guards.';
      case 'skip':
        if (e.hero) return H(e.hero) + (e.why === 'daze' ? ' is Dazed and skips.' : e.why === 'en' ? ' is out of EN.' : e.why === 'self' ? ' can only cover a friend.' : e.why === 'dive' ? ' has nothing to hit.' : e.why === 'quiet' ? ' is Hushed: no techs.' : e.why === 'nomachine' ? ' finds no machine to hit.' : ' cannot do that.');
        return F(e.foe) + (e.why === 'frozen' ? ' is frozen solid.' : e.why === 'wait' ? ' uses ' + e.move + '.' : e.why === 'dive' ? ' is out of reach.' : ' is Dazed and skips.');
      case 'fhit':
        if (e.boss) return e.move + ' hits ' + H(e.hero) + ': ' + dmg(e.dmg);
        if (e.counter) return F(e.foe) + ' hits back at ' + H(e.hero) + ': ' + (e.miss ? H(e.hero) + ' dodges.' : dmg(e.dmg, e.crit));
        return F(e.foe) + ' uses ' + e.move + ' on ' + H(e.hero) + ': ' + (e.miss ? H(e.hero) + ' dodges.' : dmg(e.dmg, e.crit)) + (e.resist && !e.miss ? ' ' + els([e.el]) + (e.resist < 1 ? ' cut by gear.' : ' hurts more: gear.') : '');
      case 'status': return (e.hero ? H(e.hero) : F(e.foe)) + ' is ' + D.status[e.status].name + '!';
      case 'burn': return H(e.hero) + ' burns: ' + dmg(e.dmg);
      case 'thaw': return F(e.foe) + ' thaws out.';
      case 'ko': return e.left ? '' : F(e.foe) + (quiet(D, b, e.foe) ? ' goes quiet.' : ' is beaten.');
      case 'break': return F(e.foe) + (quiet(D, b, e.foe) ? ' goes quiet.' : ' breaks off!');
      case 'ground': return e.text || F(e.foe) + ' is grounded!';
      case 'down': return H(e.hero) + ' is down!';
      case 'big': return e.name + '!';
      case 'spawn': return e.text || 'A ' + D.foes[e.id].name + ' joins the fight!';
      case 'run': return 'The crew runs off.';
      case 'win': return e.held ? 'You held on!' : RPG.calmWin && RPG.calmWin(D, b) ? 'Quiet at last.' : 'Victory!';
      case 'lose': return 'The crew is down...';
    }
    return '';
  };
  // A mod list as words: { atk: -20, dodge: -10 } -> 'ATK -20%, DODGE -10'.
  RPG.modWords = function (mods) {
    return RPG.keys(mods).map(function (k) { var v = mods[k]; return k.toUpperCase() + ' ' + (v > 0 ? '+' : '') + v + (RPG.FLAT_MODS && RPG.FLAT_MODS[k] ? '' : '%'); }).join(', ');
  };
  // HP colour band by % left: 'g' over 50, 'y' over 25, 'o' over 10, else 'r' (0 HP is 'r').
  RPG.hpBand = function (hp, max) {
    var p = max ? hp * 100 / max : 0;
    return p > 50 ? 'g' : p > 25 ? 'y' : p > 10 ? 'o' : 'r';
  };
  // Which animation an event gets: slash (Hits, foe moves), shot (multi-hit skills), bonk (one-hit skills),
  // burst (techs that hurt), heal, shield, combo, or '' (none). A tech or foe move may set its own `look`.
  RPG.LOOKS = ['slash', 'bite', 'shot', 'bonk', 'beam', 'burst', 'heal', 'shield', 'combo'];
  RPG.actLook = function (D, e) {
    var T = e.tech && D.techs[e.tech];
    if (e.t === 'combo') return 'combo';
    if (e.t === 'big') return 'beam';
    if (e.t === 'fhit') return e.boss ? '' : e.look || 'slash';
    if (e.t === 'heal' || e.t === 'raise') return 'heal';
    if (e.t === 'area') return 'burst';
    if (e.t === 'peek' || e.t === 'powerdown') return (T && T.look) || 'beam';
    if (e.t === 'debuff' || e.t === 'sleep' || e.t === 'unshell') return (T && T.look) || 'burst';
    if (e.t === 'buff') return 'shield';
    if (e.t === 'tech') return (T && T.look) || 'burst';
    if (e.t === 'hit') return T ? T.look || ((T.hits || 1) > 1 ? 'shot' : 'bonk') : 'slash';
    return '';
  };
  // The Gear page card for a tech or skill: { name, kind, text, rows: [[label, value]] }.
  RPG.techInfo = function (D, st, hero, id) {
    var T = D.techs[id], rows = [], H = st && st.heroes[hero];
    if (!T) return null;
    rows.push(['Cost', T.cost ? T.cost + ' EN' : T.uses ? T.uses + ' uses a rest' + (H ? ' (' + (H.uses[id] || 0) + ' left)' : '') : 'free']);
    rows.push(['Target', T.target === 'hero' ? (T.raise ? 'one fallen hero' : 'one hero') : T.target === 'heroes' ? 'every hero' : T.target === 'foes' ? 'every foe' : T.target === 'machines' ? 'every machine foe' : 'one foe']);
    if (T.power) rows.push(['Power', String(T.power)]);
    if (T.hits) rows.push(['Hits', T.hits + (T.mult && T.mult !== 1 ? ' x ' + Math.round(T.mult * 100) + '% of a Hit' : ' Hit')]);
    if (T.heal) rows.push(['Heals', RPG.healAmount(T.heal, H ? H.lv : 1) + ' HP']);
    if (T.buff === 'cover') rows.push(['Effect', 'takes the hits meant for ' + (T.all ? 'every ally' : 'one ally') + ', ' + (T.rounds || 1) + ' round' + ((T.rounds || 1) > 1 ? 's' : '')]);
    if (T.buff === 'half') rows.push(['Effect', 'half damage for ' + (T.rounds || 1) + ' round' + ((T.rounds || 1) > 1 ? 's' : '')]);
    if (T.cure) rows.push(['Cures', RPG.cureNames ? RPG.cureNames(D, T.cure).join(', ') : 'Daze and Burn']);
    if (T.raise) rows.push(['Raises', (T.target === 'heroes' ? 'every fallen hero' : 'a fallen hero') + ' at ' + T.raise + '% HP']);
    if (T.en) rows.push(['EN', '+' + T.en + ' each']);
    if (T.buff === 'cut') rows.push(['Effect', T.cut + '% less damage for ' + (T.rounds || 1) + ' rounds']);
    if (T.buff === 'quick') rows.push(['Effect', 'one slot sooner next round, even past a fast foe']);
    if (T.debuff) rows.push(['Effect', RPG.modWords(T.debuff) + ' for ' + (T.rounds || 1) + ' rounds']);
    if (T.leave) rows.push(['Effect', T.leave + '% the foe falls asleep and leaves (not bosses)']);
    if (T.unshell) rows.push(['Effect', 'a boss part loses its shell for ' + T.unshell + ' rounds']);
    if (T.buff === 'def') rows.push(['Effect', 'DEF +' + T.pct + '% for ' + (T.rounds || 1) + ' rounds']);
    if (T.peek) rows.push(['Effect', T.peekWords || 'shows HP, weak spots and the next move']);   // peekWords: a scenario's own line
    if (T.powerdown) rows.push(['Effect', 'machines power down and leave (not bosses or elites)']);
    if (T.field) rows.push(['Use', T.field === 'light' ? 'out of fights (route map)' : 'out of fights (dungeon screen)']);
    if (T.el) rows.push(['Element', T.el.charAt(0).toUpperCase() + T.el.slice(1)]);
    if (T.status) rows.push(['May cause', D.status[T.status].name + ' (' + T.base + '% base)']);
    if (!T.cost && !T.uses) rows[0] = ['Cost', 'free, no limit'];
    rows.push(['Can miss', T.kind === 'tech' || T.sure || !(T.hits || T.mult) ? 'never misses' : T.hit ? 'yes: ' + T.hit + '% to hit, always' : 'yes, each hit']);
    var parts = !RPG.combosOn(D) ? [] : RPG.keys(D.combos).filter(function (c) { return D.combos[c].parts.indexOf(id) >= 0; });
    parts.forEach(function (c) {
      var known = st && st.book[c];
      rows.push(['Combo', known ? D.combos[c].name + ' (' + D.combos[c].parts.map(function (p) { return nm(D, p); }).join(' + ') + ')' : 'part of a combo you have not found']);
    });
    return { name: T.name, kind: T.kind === 'skill' ? 'Skill' : 'Tech', text: T.info || T.text || '', rows: rows };
  };
  // The cards for the two moves every hero has.
  RPG.BASIC = {
    hit: { name: 'Hit', kind: 'Move', text: 'A plain attack with your weapon.', rows: [['Cost', 'free'], ['Target', 'one foe'], ['Can miss', 'yes; can crit (AIM helps)'], ['Frozen foe', 'double damage, no DEF']] },
    guard: { name: 'Guard', kind: 'Move', text: 'Brace for this round.', rows: [['Cost', 'free'], ['Effect', 'half damage this round'], ['Note', 'some big boss moves go through']] }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
