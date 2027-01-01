// RPG UI: fight effects. Plays a round's events one at a time: the action's animation (ui/fight-anim.js), then
// at contact a number pop, the hurt shake + flash on whatever took damage (a miss: "Miss", no shake), the HP bar
// draining to the event's HP (colour band by % left), EN bars on use, banners for combos and big moves.
// Every line goes to the battle log that stays (S.fight.log; the panel shows the last 3, tap for all).
// Tap the stage to skip the rest of the round. Reduced motion or Effects off: still flashes, no motion.
// Effects only: it reads no rules (words and looks come from engine/words.js).
(function (root) {
  'use strict';
  var RPG = root.RPG, ui = root.RPGUI, doc = root.document;
  ui.fx = {};
  var LOG_MAX = 60;
  ui.fx.text = function (e, b) { return RPG.logLine(ui.D, b, e); };

  // ---- the battle log panel ----
  var open = false;
  ui.fx.logHtml = function () {
    var L = (ui.S.fight && ui.S.fight.log) || [], show = open ? L : L.slice(-3);
    return '<button class="fg-log' + (open ? ' open' : '') + '" id="fg-log" type="button" aria-expanded="' + open + '" aria-label="Battle log, tap to ' + (open ? 'close' : 'see all') + '">' +
      '<span class="k"><span>Battle log</span><span>' + (L.length > 3 || open ? (open ? 'Tap to close' : 'Tap for all ' + L.length) : '') + '</span></span><ol>' +
      (show.length ? show.map(function (l, i) { var r = l.charAt(0) === '-'; return '<li class="' + (r ? 'r' : i === show.length - 1 ? 'new' : '') + '">' + ui.esc(r ? l.slice(2) : l) + '</li>'; }).join('') : '<li>Pick moves, then GO.</li>') +
      '</ol></button>';
  };
  ui.fx.logWire = function () {
    var el = ui.$('fg-log');
    if (!el) return;
    el.onclick = function () { open = !open; el.outerHTML = ui.fx.logHtml(); ui.fx.logWire(); var n = ui.$('fg-log'); if (n) { n.focus(); var ol = n.querySelector('ol'); if (ol) ol.scrollTop = ol.scrollHeight; } };
  };
  ui.fx.logReset = function () { open = false; };
  function addLog(t) {
    var F = ui.S.fight; if (!F || !t) return;
    F.log = F.log || []; F.log.push(t);
    if (F.log.length > LOG_MAX) F.log.splice(0, F.log.length - LOG_MAX);
    var el = ui.$('fg-log');
    if (el) { el.outerHTML = ui.fx.logHtml(); ui.fx.logWire(); if (open) { var ol = ui.$('fg-log').querySelector('ol'); if (ol) ol.scrollTop = ol.scrollHeight; } }
    ui.say(t);
  }
  ui.fx.addLog = addLog;

  // ---- parts on the stage ----
  function q(s) { return doc.querySelector('#fg-stage ' + s); }
  function foeEl(uid) { return q('[data-foe="' + uid + '"]'); }
  function heroEl(h) { return q('[data-hero="' + h + '"]'); }
  function card(h) { return doc.querySelector('[data-pc="' + h + '"]'); }
  function setBar(bar, v, max, hp) {
    if (!bar) return;
    var p = max ? Math.max(0, Math.min(100, Math.round(v * 100 / max))) : 0;
    if (hp) bar.className = 'rp-bar hp b-' + RPG.hpBand(v, max);
    bar.firstChild.style.width = p + '%';
  }
  function heroBars(h, hp, en) {
    var c = card(h); if (!c) return;
    var s = RPG.heroStats(ui.D, ui.S, h), bars = c.querySelectorAll('.rp-bar'), sm = c.querySelector('small'), H = ui.S.heroes[h];
    if (hp != null) setBar(bars[0], hp, s.hp, true);
    if (en != null) setBar(bars[1], en, s.en);
    var hn = sm && sm.querySelector('.hpn'), enn = sm && sm.querySelector('.enn');
    if (hn) { if (hp != null) hn.textContent = hp + ' HP'; if (en != null && enn) enn.textContent = en + ' EN'; }
    else if (sm) { var t = sm.textContent.split(' · '); if (hp != null) t[0] = hp + ' HP'; if (en != null) t[1] = en + ' EN'; sm.textContent = t.join(' · '); }
    return H;
  }
  function foeBar(b, uid, hp) {
    var f = RPG.foeByUid(b, uid), el = foeEl(uid);
    if (!f || !el || ui.D.foes[f.id].untouchable) return;
    setBar(el.querySelector('.fg-hp .rp-bar'), hp, f.max, true);
    var nm = el.querySelector('.fg-nm');
    if (nm && ui.D.foes[f.id].part) nm.textContent = RPG.foeLabel(ui.D, b, uid) + ' ' + hp + '/' + f.max;
  }
  function pop(t, txt, cls) {
    var layer = ui.$('fg-fx'), stage = ui.$('fg-stage');
    if (!t || !layer || !txt) return;
    var r = t.getBoundingClientRect(), R = stage.getBoundingClientRect(), p = doc.createElement('span');
    p.className = 'fx-pop ' + (cls || '');
    p.textContent = txt;
    p.style.left = (r.left - R.left + r.width / 2) + 'px';
    p.style.top = (r.top - R.top + r.height * 0.3) + 'px';
    layer.appendChild(p);
    setTimeout(function () { p.remove(); }, 900);
  }
  function banner(text) {
    var layer = ui.$('fg-fx'); if (!layer) return;
    var d = doc.createElement('div'); d.className = 'fx-ban'; d.textContent = text; layer.appendChild(d);
    setTimeout(function () { d.remove(); }, 1100);
  }
  // At contact: what a damage / heal event shows.
  function contact(e, b) {
    var D = ui.D;
    if (e.t === 'hit' || e.t === 'tech' || e.t === 'combo' || e.t === 'area') {
      var fe = foeEl(e.foe);
      if (e.miss) return pop(fe, 'Miss', 'miss');
      if (e.shrug || e.immune) return pop(fe, 'No effect', 'miss');
      ui.anim.hurt([fe], e.crit);
      pop(fe, String(e.dmg), e.crit ? 'crit' : '');
      if (e.hp != null) foeBar(b, e.foe, e.hp);
    } else if (e.t === 'fhit' || e.t === 'burn') {
      var he = heroEl(e.hero);
      if (e.miss) return pop(he, 'Miss', 'miss');
      ui.anim.hurt([he, card(e.hero)], e.crit);
      pop(he, String(e.dmg), 'ouch' + (e.crit ? ' crit' : ''));
      if (e.resist) pop(he, RPG.resistTag(e.el, e.resist), 'resist' + (e.resist > 1 ? ' more' : ''));   // worn gear cut (or raised) an element hit
      if (e.hp != null) heroBars(e.hero, e.hp);
    } else if (e.t === 'raise') {
      var rh = heroEl(e.target); if (rh) rh.classList.remove('down');
      pop(rh, 'Up!', 'heal'); heroBars(e.target, e.hp);
    } else if (e.t === 'debuff' || e.t === 'sleep' || e.t === 'unshell') {
      pop(foeEl(e.foe), e.t === 'debuff' ? RPG.modWords(e.mods) : e.t === 'sleep' ? (e.ok ? 'Zzz' : 'Awake') : (e.ok ? 'Shell off' : 'No shell'), 'miss');
    } else if (e.t === 'peek') {
      pop(foeEl(e.foe), e.hp + '/' + e.max, 'miss');
      var sf = RPG.foeByUid(b, e.foe), sn = foeEl(e.foe) && foeEl(e.foe).querySelector('.fg-nm');
      if (sf && sn) sn.textContent = RPG.foeLabel(D, b, e.foe) + ' ' + e.hp + '/' + e.max;
    } else if (e.t === 'grow') {
      var gf = foeEl(e.foe); if (gf) gf.classList.remove('down');
      pop(gf, 'Back!', 'miss'); foeBar(b, e.foe, e.hp);
    } else if (e.t === 'useon') {
      pop(foeEl(e.foe), ui.D.items[e.item] ? ui.D.items[e.item].name : '', 'miss');
    } else if (e.t === 'heal') {
      pop(heroEl(e.target), e.shaded ? 'No heal' : '+' + e.n, e.shaded ? 'miss' : 'heal');
      heroBars(e.target, e.hp);
    } else if (e.t === 'cheer' && e.foe) {   // a cheer helper's act (engine/cheer.js)
      var cf = foeEl(e.foe); ui.anim.hurt([cf]); pop(cf, String(e.dmg), ''); if (e.hp != null) foeBar(b, e.foe, e.hp);
    } else if (e.t === 'knot' || e.t === 'tie' || e.t === 'retie') {   // Knots (engine/knots.js): a rope pip cut or tied
      var kb = knotBadge(e.foe, e.left);
      if (e.t === 'tie' || !kb) pop(foeEl(e.foe), (e.t === 'knot' ? 'Knot -' : 'Knot +') + e.n, 'miss');
      else if (e.t === 'knot' && ui.fknots) ui.fknots.cut(kb, ui.anim.col(e.el));
    } else if (e.t === 'undone') {
      var uf = foeEl(e.foe);
      if (uf && ui.fknots) { uf.classList.add('und'); plateUndone(e.foe); ui.fknots.undo(uf); }   // the banner says it
      else pop(uf, 'Undone!', 'crit');
    } else if (e.t === 'weakfound') {   // a weak kind found: its icon turns up on the plate
      var wi = q('[data-kp="' + e.foe + '"] .fg-weak[data-k="' + e.kind + '"]');
      if (wi && ui.fsteps) { wi.className = 'fg-weak k-' + e.kind + ' flip'; wi.innerHTML = ui.fsteps.icon(e.kind); if (ui.fknots) ui.fknots.reveal(wi); }
      pop(foeEl(e.foe), 'Weak!', 'crit');
    } else if (e.t === 'skip' && e.why === 'undone') {
      pop(foeEl(e.foe), 'Skips!', 'miss');
    }
    void D;
  }
  ui.fx.banner = banner;
  // The Knot plate (ui/fight-steps.js) during a round: the count, UNDONE, and back to a count on retie.
  function knotBadge(uid, left) {
    var kp = q('[data-kp="' + uid + '"]');
    if (!kp) return null;
    var kn = kp.querySelector('.fg-kn');
    if (!kn) { kp.classList.remove('und'); var u = kp.querySelector('.fg-und'); if (!u) return null; kn = doc.createElement('span'); kn.className = 'fg-kn'; kn.innerHTML = ((ui.fsteps && ui.fsteps.rope) || '') + '<b></b>'; u.replaceWith(kn); var fe = foeEl(uid); if (fe) fe.classList.remove('und'); }
    kn.setAttribute('data-left', left); kn.setAttribute('aria-label', left + ' Knots left');
    kn.querySelector('b').textContent = left;
    kn.classList.remove('cut'); void kn.offsetWidth; kn.classList.add('cut');
    return kn;
  }
  function plateUndone(uid) {
    var kp = q('[data-kp="' + uid + '"]'), kn = kp && kp.querySelector('.fg-kn');
    if (!kn) return;
    var u = doc.createElement('span'); u.className = 'fg-und'; u.textContent = 'UNDONE x' + (((ui.D.rules || {}).undone || {}).mult || 2);
    kn.replaceWith(u); kp.classList.add('und');
  }
  function wait(ms) { return ui.anim.fast ? Promise.resolve() : ui.wait(ms); }
  // One event: its animation, then the pause after it. A combo first plays its burst cut-scene (ui/cuts.js), then
  // its own effect (ui/combo-fx.js, when the scenario has one): that effect stands in for the combo's ring and for
  // the looks of the events it covers (its area hits, heals, buffs).
  var drew = {};
  function one(e, b, ev, i) {
    if (e.t !== 'combo' || !ui.comboCut) return oneNow(e, b, drew.fx && ui.comboFxRule.covered(e, drew));
    return ui.comboCut(e.id).then(function () { return ui.comboFx ? ui.comboFx(e, ev, i) : false; })
      .then(function (ok) { if (ok) { drew[e.id] = true; drew.fx = true; } return oneNow(e, b, ok); });
  }
  function oneNow(e, b, quiet) {
    var D = ui.D, look = quiet ? '' : RPG.actLook(D, e), t = ui.fx.text(e, b);
    if (e.t === 'spend') { heroBars(e.hero, null, e.en); return Promise.resolve(); }
    if (e.t === 'en') { heroBars(e.target, null, e.en); addLog(t); return wait(300); }
    if (e.t === 'combo' && !quiet) banner(D.combos[e.id].name + '!');
    if (e.t === 'big') banner(e.name + '!');
    if (e.t === 'shieldoff' || e.t === 'regrow' || e.t === 'form' || e.t === 'undone' || e.t === 'shaded' || e.t === 'quietcut') banner(t.length > 34 ? t.split('!')[0] + '!' : t);
    var from = null, to = null;
    if (e.t === 'hit' || e.t === 'tech') { from = heroEl(e.hero); to = foeEl(e.foe); }
    else if (e.t === 'combo') { from = heroEl(e.heroes[0]); to = foeEl(e.foe); }
    else if (e.t === 'area') { to = foeEl(e.foe); }
    else if (e.t === 'peek' || e.t === 'useon') { from = heroEl(e.hero); to = foeEl(e.foe); }
    else if (e.t === 'cheer' || e.t === 'knot' || e.t === 'tie' || e.t === 'undone') { to = foeEl(e.foe); }
    else if (e.t === 'weakfound' || e.t === 'retie' || (e.t === 'skip' && e.why === 'undone')) { to = foeEl(e.foe); }
    else if (e.t === 'debuff' || e.t === 'sleep' || e.t === 'unshell') { from = e.hero ? heroEl(e.hero) : null; to = foeEl(e.foe); }
    else if (e.t === 'raise') { from = heroEl(e.hero); to = heroEl(e.target); }
    else if (e.t === 'fhit') { from = e.boss ? null : foeEl(e.foe); to = heroEl(e.hero); }
    else if (e.t === 'heal' || e.t === 'buff') { from = heroEl(e.hero); to = heroEl(e.target); }
    var el = e.el || (e.tech && D.techs[e.tech] && D.techs[e.tech].el) || (e.id && D.combos[e.id] && D.techs[D.combos[e.id].parts[0]].el);
    return ui.anim.play({ look: look, from: from, to: to, el: el, foe: e.t === 'fhit', crit: e.crit, hit: function () {
      contact(e, b);
      if (e.t === 'ko' || e.t === 'break') { var f = foeEl(e.foe); if (f) f.classList.add('down'); }
      if (e.t === 'down') { var h = heroEl(e.hero); if (h) h.classList.add('down'); }
      addLog(t);
    } }).then(function () { return wait(look ? 140 : (e.t === 'big' ? 700 : e.t === 'undone' ? 760 : t ? 380 : 0)); });
  }
  ui.fx.play = function (ev, b) {
    ui.anim.reset();
    ui.anim.attach(ui.$('fg-stage'));
    addLog('- Round ' + ev.round);
    var i = 0;
    drew = {};
    return new Promise(function (done) {
      (function step() {
        if (i >= ev.length) { ui.anim.reset(); return setTimeout(done, ui.calm() ? 0 : 200); }
        one(ev[i], b, ev, i++).then(step);
      })();
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
