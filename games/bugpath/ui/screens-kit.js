// Bug Path UI, screens part 4 of 5: the loadout (kit), marks, bans, tags, and the win and loss panels.
(function () {
  'use strict';
  var priv = window.BugPathScreens;   // names shared between the screens parts (CODE-STRUCTURE.md)
  var scr = priv.st;
  var $ = priv.$, BP = priv.BP, STAR = priv.STAR, STAR0 = priv.STAR0, UI = priv.UI, drawIcs = priv.drawIcs,
      esc = priv.esc, goBtn = priv.goBtn, ic = priv.ic, mapsEl = priv.mapsEl, pnText = priv.pnText,
      reducedMotion = priv.reducedMotion, tell = priv.tell, toast = priv.toast, towerIc = priv.towerIc;
  function plural() { return priv.plural.apply(this, arguments); }   // in a later part
  priv.kitView = kitView; priv.lossBox = lossBox; priv.winBox = winBox;
  // ---- the loadout: with more than 6 towers you take 6 into a stage. The world's required towers
  // (BP.REQUIRED) sit first with a pin and cannot be taken off; you pick the rest.
  UI.kitFor = 0; UI.kitPick = []; UI.mkPick = 0;
  // v1.129.0 Swarm marks (design bug-path-2/swarm): an icon a mark, the world's real numbers, the best-marks badge.
  var MK_SVG = {
    hide: '<svg class="mki" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 15c0-5 3.6-9 8-9s8 4 8 9z" fill="#5d8fd6" stroke="#1d3a66" stroke-width="2" stroke-linejoin="round"/><path d="M12 6v9M8 8l1.5 7M16 8l-1.5 7" stroke="#1d3a66" stroke-width="1.6"/><path d="M3 15h18v2H3z" fill="#1d3a66"/></svg>',
    swarm: '<svg class="mki" viewBox="0 0 24 24" aria-hidden="true"><g fill="#3d2a10"><ellipse cx="6" cy="14" rx="3" ry="2.2"/><ellipse cx="12" cy="9" rx="3" ry="2.2"/><ellipse cx="18" cy="14" rx="3" ry="2.2"/></g></svg>',
    call: '<svg class="mki" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="#e0a800" stroke-width="2.6"/><path d="M12 6.5l1.7 3.6 3.9.4-2.9 2.6.9 3.9L12 15l-3.5 2 .9-3.9-2.9-2.6 3.9-.4z" fill="#e0a800" stroke="#5a3d00" stroke-width="1"/></svg>',
    feet: '<svg class="mki" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 6l6 6-6 6M12 6l6 6-6 6" fill="none" stroke="#c0392b" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    purse: '<svg class="mki" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="#f2c230" stroke="#5a3d00" stroke-width="2"/><path d="M5 19L19 5" stroke="#5a3d00" stroke-width="2.6" stroke-linecap="round"/></svg>'
  };
  function markSay(k, wid) {
    var M = BP.markSize(wid), p = function (v) { return UI.num(Math.round(v * 1000) / 10) + '%'; };
    if (k === 'hide') return 'Bugs +' + p(M.hp) + ' health (bosses too)';
    if (k === 'swarm') return '+' + p(M.more) + ' more bugs a wave (not bosses). The extra bugs pay no gold';
    if (k === 'call') return '+' + M.e + ' Elite' + (M.l ? ' and +' + M.l + ' Leader' : '') + ' per 20 bugs from wave 6, at plain gold';
    if (k === 'feet') return 'Bugs walk ' + p(M.sp) + ' faster';
    return p(M.gold) + ' less gold from bugs and waves';
  }
  // the best-marks badge: a diamond with the number; 0 = dashed; 5 = dark red with a gold ring
  function markBadge(n) { return '<span class="mkd' + (n ? '' : ' zero') + (n >= 5 ? ' max' : '') + '" aria-hidden="true">\u25c6' + (n || '') + '</span>'; }
  UI.markBadge = markBadge; UI.markSay = markSay; UI.MK_SVG = MK_SVG;
  // v1.136.0 kit aid (design bug-path-2/kit-aid): a chip a threat this stage has (BP.kitAid), green when a pick answers
  // it. Colour is never alone: a tick, an '!' or a dash, and the words in aria-label. Not a lock: Start still works.
  var KA_IC = { fly: 'wing', shell: 'shell', hide: 'eye', fast: 'snail', heal: 'heart', boss: 'crown', fboss: 'crown', web: 'web', stink: 'stink', click: 'jolt', gnaw: 'gnaw', spray: 'spray' };
  var KA_DIS = { web: 1, stink: 1, click: 1, gnaw: 1, spray: 1 };   // v1.149.0 a trouble-bug chip shows only on a stage that has that bug
  function kaName(w) { return w.indexOf('base:') === 0 ? BP.BASES[w.slice(5)].name + ' base' : BP.TOWERS[w].name; }   // 'Magnifier base': why Hidden is green with no Lamp
  function kitAidRow(kit) {
    var rows = BP.kitAid(UI.save, UI.kitFor, kit, UI.mkPick || 0).filter(function (r) { return !KA_DIS[r.k] || r.n; }), bad = rows.filter(function (r) { return r.st === 'no'; }).map(function (r) { return r.name; }), yet = rows.filter(function (r) { return r.st === 'none'; }).map(function (r) { return r.name; });
    return '<div class="kaid"><p class="kah">This stage <small>' + (bad.length ? bad.join(', ') + ': nothing answers' : yet.length ? 'your picks answer every threat they can' : 'your picks answer every threat') + (yet.length ? ' \u00b7 ' + yet.join(', ') + ': no tower yet' : '') + '</small></p><div class="kar" role="list" aria-label="Threats on this stage">' +
      rows.map(function (r) {
        var say = r.name + ': ' + (r.st === 'off' ? 'none on this stage' : r.n + ' on this stage, ' + (r.st === 'none' ? 'no tower for it yet' : r.who.length ? 'answered by ' + r.who.map(kaName).join(', ') : 'nothing in your picks answers them'));
        return '<span class="ka ' + r.st + '" role="listitem" data-k="' + r.k + '" aria-label="' + esc(say) + '"><i aria-hidden="true">' + (r.st === 'ok' ? '\u2713' : r.st === 'no' ? '!' : r.st === 'none' ? '?' : '\u2013') + '</i>' +
          '<span aria-hidden="true">' + ic('{' + KA_IC[r.k] + '}') + '</span><b aria-hidden="true">' + r.name + '</b>' + (r.n ? '<small aria-hidden="true">' + r.n + '</small>' : '') + (r.st === 'none' ? '<em aria-hidden="true">no tower yet</em>' : '') + '</span>';
      }).join('') + '</div>' + (bad.length && UI.kitFor && fillNow() ? '<button class="btn kafill" id="kafill" type="button">Fill gaps<small>swap in a tower for ' + esc(bad.join(', ')) + '</small></button>' : '') + '</div>';
  }
  // Bug Path review fix 13: Fill gaps (BP.fillGaps) on the loadout's picks
  function fillNow() { var req = BP.required(BP.worldOf(UI.kitFor).id, BP.owned(UI.save)); return BP.fillGaps(UI.save, UI.kitFor, UI.kitPick.filter(function (k) { return req.indexOf(k) < 0; }), UI.mkPick || 0); }
  function fillGaps() {
    var f = fillNow(); if (!f) return;
    var req = BP.required(BP.worldOf(UI.kitFor).id, BP.owned(UI.save)), nm = function (ks) { return ks.map(function (k) { return BP.TOWERS[k].name; }).join(', '); };
    UI.kitPick = UI.kitPick.filter(function (k) { return req.indexOf(k) >= 0; }).concat(f.pick);
    var m = (f.dropped.length ? 'Swapped ' + nm(f.dropped) + ' for ' + nm(f.added) : 'Added ' + nm(f.added)) + '.';
    kitView(); toast(m); tell(m + ' ' + ($('kafill') ? 'Some threats still have no answer.' : 'Every threat has an answer.'));
    var b = mapsEl.querySelector('.kitb[data-k="' + f.added[0] + '"]'); if (b) b.focus({ preventScroll: true });
  }
  // v1.143.0 tower bans (design bug-path-2/bans): the reason line ("Pin. Try a Slingshot: it hits flyers") and a lock.
  var BAN_LOCK = '<svg class="bnl" viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="7" width="10" height="7" rx="1.5" fill="currentColor"/><path d="M5.2 7V5.2a2.8 2.8 0 0 1 5.6 0V7" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>';
  function banTry(b) { return b.t ? 'Try ' + BP.TOWERS[b.t].name + (b.why ? ': ' + b.why : '') + '.' : ''; }
  function banSay(b) { return BP.TOWERS[b.k].name + ' is banned on this stage.' + (b.t ? ' ' + banTry(b) : ''); }
  UI.banSay = banSay;
  // v1.176.0 the tag filter (design bug-path-2/tower-filter): a chip a tag (BP.TAGS, tags.js) that a tower to take has;
  // more than one = AND; a count, Clear; small tag icons on each card. Kept for this visit (UI.kitTags), not saved.
  UI.kitTags = [];
  function tagIcs(k) {
    var ts = BP.towerTags(k), on = {};
    BP.TAGS.forEach(function (t) { on[t.id] = t; });
    return ts.length ? '<span class="ktg" aria-hidden="true">' + ts.map(function (id) { return '<i class="' + (UI.kitTags.indexOf(id) >= 0 ? 'on' : '') + '">' + ic('{' + on[id].ic + '}') + '</i>'; }).join('') + '</span>' +
      '<span class="sr-only">, ' + ts.map(function (id) { return on[id].name; }).join(', ') + '</span>' : '';
  }
  function tagCount(n) { return n + (n === 1 ? ' tower' : ' towers'); }
  function tagRow(pool, shown, hid) {
    var ts = BP.TAGS.filter(function (t) { return pool.some(function (k) { return BP.towerTags(k).indexOf(t.id) >= 0; }); });
    if (!ts.length) return '';
    return '<div class="tfl"><p class="kith"><span>Filter</span><small id="tf-n">' + (UI.kitTags.length ? shown.length + ' of ' + pool.length + ' towers' : 'all ' + tagCount(pool.length)) + (hid ? ' \u00b7 ' + hid + ' picked hidden' : '') + '</small></p>' +
      '<div class="tfr" role="group" aria-label="Filter towers by tag. Pick more than one: towers with all of them.">' + ts.map(function (t) {
        var on = UI.kitTags.indexOf(t.id) >= 0;
        return '<button class="btn tfc' + (on ? ' on' : '') + '" type="button" data-tag="' + t.id + '" aria-pressed="' + on + '" title="' + esc(t.say) + '">' + ic('{' + t.ic + '}') + '<b>' + t.name + '</b></button>';
      }).join('') + (UI.kitTags.length ? '<button class="btn tfc tfx" type="button" data-clear="1" aria-label="Clear the filter">\u2715 Clear</button>' : '') + '</div></div>';
  }
  function tagTap(id) {
    var i = UI.kitTags.indexOf(id);
    if (!id) UI.kitTags = []; else if (i >= 0) UI.kitTags.splice(i, 1); else UI.kitTags.push(id);
    kitView();
    var f = mapsEl.querySelector(id ? '.tfc[data-tag="' + id + '"]' : '.tfc'); if (f) f.focus({ preventScroll: true });
    var n = mapsEl.querySelectorAll('#kitg-pick .kitb').length, nm = UI.kitTags.map(function (x) { return BP.TAGS.filter(function (t) { return t.id === x; })[0].name; });
    tell(nm.length ? tagCount(n) + ' with ' + nm.join(' and ') + '.' + (n ? '' : ' Clear a tag to see more.') : 'Filter cleared: all towers shown.');
  }
  function kitView() {
    mapsEl.className = 'maps kit';
    var own = BP.owned(UI.save), bans = BP.bansOf(UI.save, UI.kitFor), bk = bans.map(function (b) { return b.k; });
    var req = BP.required(BP.worldOf(UI.kitFor).id, own), free = BP.KIT - req.length;
    var btn = function (k) {
      var r = req.indexOf(k) >= 0, bn = bk.indexOf(k) >= 0, b = bans[bk.indexOf(k)];
      if (bn) return '<button class="btn kitb ban" type="button" data-k="' + k + '" aria-pressed="false" aria-disabled="true" aria-label="' + esc(BP.TOWERS[k].name + ': banned on this stage.' + (b.t ? ' Try ' + BP.TOWERS[b.t].name + '.' : '')) + '">' +
        towerIc(k) + '<span class="kn">' + BP.TOWERS[k].name + '</span>' + tagIcs(k) + BAN_LOCK + '<span class="bnt" aria-hidden="true">Banned</span></button>';
      return '<button class="btn kitb' + (r ? ' req' : '') + '" type="button" data-k="' + k + '" aria-pressed="' + (r || UI.kitPick.indexOf(k) >= 0) + '"' +
        (r ? ' aria-disabled="true" aria-label="' + BP.TOWERS[k].name + ': must come"' : '') + '>' + towerIc(k) + '<span class="kn">' + BP.TOWERS[k].name + '</span>' + tagIcs(k) + (r ? '<span class="pinr" aria-hidden="true"></span>' : '') + '</button>';
    };
    var banBox = bans.length ? '<div class="bnn" role="note"><p class="bnh">' + BAN_LOCK + 'Banned on this stage <small>' + bans.length + (bans.length === 1 ? ' tower' : ' towers') + '</small></p>' +
      bans.map(function (b) { return '<p class="bnr" data-k="' + b.k + '"><b>' + BP.TOWERS[b.k].name + '.</b>' + (b.t ? ' ' + banTry(b) : '') + '</p>'; }).join('') + '</div>' : '';
    var picked = UI.kitPick.filter(function (k) { return req.indexOf(k) < 0; }).length;
    // the tag filter: the towers to take that have every picked tag (a tag no tower here has is dropped)
    var pool = own.filter(function (k) { return req.indexOf(k) < 0; });
    UI.kitTags = UI.kitTags.filter(function (id) { return pool.some(function (k) { return BP.towerTags(k).indexOf(id) >= 0; }); });
    var shown = BP.filterTags(pool, UI.kitTags), hid = UI.kitPick.filter(function (k) { return req.indexOf(k) < 0 && shown.indexOf(k) < 0; }).length;
    // the pick rule (How to play said it until v1.151.0): when the loadout comes, what always comes, that the pick is kept
    var rule = '<p class="kitr">You own ' + own.length + ' towers, so you take ' + BP.KIT + ' into each stage.' + (req.length ? ' ' + BP.worldOf(UI.kitFor).name + '\u2019s own ' + (req.length === 1 ? 'tower' : 'towers') + ' always ' + (req.length === 1 ? 'comes' : 'come') + '.' : '') +
      ' Your pick is kept for the next stage.' + (bans.length ? ' A banned tower sits out; its Try tower takes its slot.' : '') + '</p>';
    mapsEl.innerHTML = (UI.chCard ? UI.chCard(UI.kitFor) : '') + rule + kitAidRow(req.concat(UI.kitPick.filter(function (k) { return req.indexOf(k) < 0; }))) + (req.length ? '<p class="kith">Must take <small>this world\u2019s towers</small></p><div class="kitg" role="group" aria-label="Towers that must come">' + req.map(btn).join('') + '</div>' +
      '<p class="kith">Pick ' + free + ' <small>' + picked + ' of ' + free + ' picked</small></p>' : '') +
      tagRow(pool, shown, hid) + banBox + '<div class="kitg" role="group" aria-label="Towers to take" id="kitg-pick">' + shown.map(btn).join('') + '</div>' +
      (shown.length ? '' : '<p class="tf0">No tower has all of these. <button class="btn tfc tfx" type="button" data-clear="1">Clear</button></p>');
    drawIcs(mapsEl); if (UI.chWire) UI.chWire();   // v1.140.0 the Challenge card's button
    if ($('kafill')) $('kafill').onclick = fillGaps;
    mapsEl.querySelectorAll('.tfc').forEach(function (b) { b.onclick = function () { tagTap(b.dataset.tag || ''); }; });
    pnText.textContent = 'Take ' + BP.KIT + ' towers into ' + BP.MAPS[UI.kitFor].name + (req.length ? ', ' + req.length + ' must come: ' + picked + ' of ' + free : ': ' + UI.kitPick.length + ' of ' + BP.KIT) + ' picked.' +
      (bans.length ? ' Banned here: ' + bans.map(function (b) { return BP.TOWERS[b.k].name; }).join(', ') + '.' : '');
    goBtn.disabled = !UI.kitPick.length || UI.kitPick.length > BP.KIT;
    var wid = BP.worldOf(UI.kitFor).id, mo = BP.marksOpen(UI.save, wid);
    goBtn.textContent = 'Start';
    if (mo) {   // v1.129.0 Swarm marks under the towers
      var n = BP.markCount(UI.mkPick), best = (UI.save.mk && UI.save.mk[UI.kitFor]) || 0;
      mapsEl.insertAdjacentHTML('beforeend', '<p class="kith">Swarm marks <small>' + markBadge(best) + ' best here</small></p><div class="mkg" role="group" aria-label="Swarm marks">' +
        BP.MARKS.map(function (x) {
          var on = !!(UI.mkPick & x.bit);
          return '<button class="btn mkb' + (on ? ' on' : '') + '" type="button" data-bit="' + x.bit + '" aria-pressed="' + on + '">' + MK_SVG[x.k] +
            '<span class="mkt"><b>' + x.name + '</b><small>' + markSay(x.k, wid) + '</small></span><span class="mkc">+' + Math.round(BP.MARK_CR * 100) + '%</span><span class="tog" aria-hidden="true"><i></i></span></button>';
        }).join('') + '</div><p class="mksum" role="status">Crumbs this run x' + UI.num(1 + BP.MARK_CR * n) + ' \u00b7 ' + (n ? n + (n === 1 ? ' mark' : ' marks') + '. ' + (n > best ? 'Win to set a new best here (best: ' + best + '): +' + BP.markBest(UI.kitFor, n - best) + ' crumbs, once.' : 'Best here: ' + best + '.') : 'No marks: a plain run.') + '</p>');
      if (n) goBtn.textContent = 'Start \u00b7 ' + n + (n === 1 ? ' mark' : ' marks');
      pnText.textContent += ' ' + (n ? n + (n === 1 ? ' mark' : ' marks') + ' on, Crumbs x' + UI.num(1 + BP.MARK_CR * n) + '.' : 'No marks on.');
      mapsEl.querySelectorAll('.mkb').forEach(function (b) {
        b.onclick = function () {
          UI.mkPick = (UI.mkPick || 0) ^ +b.dataset.bit; kitView();
          var f = mapsEl.querySelector('.mkb[data-bit="' + b.dataset.bit + '"]'); if (f) f.focus({ preventScroll: true });
          var k2 = BP.markCount(UI.mkPick); tell(k2 + (k2 === 1 ? ' mark' : ' marks') + ' on. Crumbs x' + UI.num(1 + BP.MARK_CR * k2) + '.');
        };
      });
    }
    mapsEl.querySelectorAll('.kitb').forEach(function (b) {
      b.onclick = function () {
        var k = b.dataset.k, i = UI.kitPick.indexOf(k);
        if (req.indexOf(k) >= 0) { tell(BP.TOWERS[k].name + ' must come to ' + BP.worldOf(UI.kitFor).name + '.'); return; }
        if (bk.indexOf(k) >= 0) { toast(banSay(bans[bk.indexOf(k)])); return; }   // v1.143.0 a banned tile: the reason
        if (i >= 0) UI.kitPick.splice(i, 1); else if (UI.kitPick.length < BP.KIT) UI.kitPick.push(k);
        kitView();
      };
    });
  }

  // ---- v1.123.0 the win panel (design bug-path-2/stars-air section 1): 3 big stars, the new ones tagged NEW; a box
  // Win + n waves held / +k new stars / Crumbs (total). Motion: the new stars pop in turn and 3 crumbs fly from each
  // to the total, which counts up (critical damping, never past). Reduced motion: the end state at once.
  function winBox(n, cr, st, mb) {
    mb = mb || { n: 0, crumbs: 0 };
    var old = n - st.n, tot = cr + st.crumbs + mb.crumbs;
    mapsEl.className = 'maps winb';
    mapsEl.innerHTML = '<div class="wstars" aria-hidden="true">' + [0, 1, 2].map(function (i) {
      return '<span class="ws' + (i < n ? ' on' : '') + (i >= old && i < n ? ' new' : '') + '" style="--d:' + (i - old) + '">' + (i < n ? STAR : STAR0) + (i >= old && i < n ? '<i class="newt">NEW</i>' : '') + '</span>';
    }).join('') + '</div><div class="crbox" role="group" aria-label="Crumbs">' +
      '<p><span>Win \u00b7 ' + UI.s.waves + ' waves held</span><b>+' + cr + '</b></p>' +
      (st.n ? '<p class="sl"><span>+' + st.n + ' new ' + (st.n === 1 ? 'star' : 'stars') + '</span><b>+' + st.crumbs + '</b></p>' : '') +
      (mb.crumbs ? '<p class="ml"><span>New best: ' + mb.to + (mb.to === 1 ? ' mark' : ' marks') + '</span><b>+' + mb.crumbs + '</b></p>' : '') +   // review fix 6
      '<p class="tot"><span>Crumbs</span><b id="cr-tot">+' + tot + '</b></p></div>';
    mapsEl.dataset.say = n + (n === 1 ? ' star' : ' stars') + (st.n ? ', ' + st.n + ' new' : '') + '. ' + (mb.crumbs ? 'New best: ' + mb.to + (mb.to === 1 ? ' mark' : ' marks') + '. ' : '') + tot + ' crumbs.';
    UI.winFly = 0;
    if (!st.n || reducedMotion()) return;
    var totEl = $('cr-tot'), shown = cr + mb.crumbs, t0 = 0, arrive = [];
    totEl.textContent = '+' + shown;
    mapsEl.querySelectorAll('.ws.new').forEach(function (sEl, j) {
      var at = 700 + 450 * j + 250, per = Math.round(st.crumbs / st.n) + (j === st.n - 1 ? st.crumbs - Math.round(st.crumbs / st.n) * st.n : 0);
      arrive.push([at + 600, per]);
      setTimeout(function () {
        if (!document.contains(sEl)) return;
        var a = sEl.getBoundingClientRect(), b = totEl.getBoundingClientRect();
        for (var k = 0; k < 3; k++) {
          var c = document.createElement('i'); c.className = 'crfly'; c.innerHTML = CRUMB_SVG;
          c.style.left = (a.left + a.width / 2 - 6) + 'px'; c.style.top = (a.top + a.height / 2 - 6) + 'px';
          document.body.appendChild(c); UI.winFly++;
          var dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
          var an = c.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(' + dx * 0.5 + 'px,' + (dy * 0.5 - 30) + 'px)', offset: 0.5 }, { transform: 'translate(' + dx + 'px,' + dy + 'px)' }], { duration: 600, delay: k * 70, easing: 'ease-in', fill: 'both' });
          an.onfinish = function (el) { return function () { el.remove(); }; }(c);
        }
      }, at);
    });
    // the total counts up as each star's crumbs land (critical damping toward the next target, tau 0.16 s)
    var target = cr + mb.crumbs;
    function tick(now) {
      if (!document.contains(totEl)) return;
      if (!t0) t0 = now;
      var t = now - t0;
      while (arrive.length && t >= arrive[0][0]) { target += arrive.shift()[1]; totEl.classList.remove('pulse'); void totEl.offsetWidth; totEl.classList.add('pulse'); }
      shown += (target - shown) * (1 - Math.exp(-(1000 / 60) / 160));
      if (target - shown < 0.5) shown = target;
      totEl.textContent = '+' + Math.min(target, Math.round(shown));
      if (arrive.length || shown < target) requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }
  // Bug Path review fix 4: the loss card, from the run's bite log (BP.lossTip): the bug that bit most, and the towers
  // you own that answer it: "Most bites: Moths, 9 lives. Try Slingshot, Lamp." A tower in this run's kit: build more.
  function names(ks) { var n = ks.map(function (k) { return BP.TOWERS[k].name; }); return n.length < 2 ? n.join('') : n.slice(0, -1).join(', ') + ' or ' + n[n.length - 1]; }
  function lossSay(L) {
    var bug = plural(BP.BUGS[L.k].name, 2), had = L.had.slice(0, 2), more = L.more.slice(0, 3);
    if (!L.threat) return 'Build more towers by the road early, and upgrade them.';
    var tr = more.length ? 'Try ' + names(more) + (L.base ? ', or a ' + BP.BASES[L.base].name + ' base' : '') + '.' : L.base && !had.length ? 'Try a ' + BP.BASES[L.base].name + ' base.' : '';
    if (had.length) return (more.length ? tr + ' ' : '') + 'Your ' + names(had) + ' ' + (had.length > 1 ? 'answer' : 'answers') + ' ' + L.name.toLowerCase() + ': build more, nearer the store, or upgrade.';
    return tr || 'Nothing you own answers ' + bug + ' yet.';
  }
  UI.lossSay = lossSay;
  function lossBox() {
    var L = BP.lossTip(UI.save, UI.s); if (!L) return;
    var kinds = (L.had.length ? L.more.slice(0, 3).concat(L.had.slice(0, 2)) : L.more.slice(0, 3));
    var tip = lossSay(L), bite = plural(BP.BUGS[L.k].name, 2) + ', ' + L.n + (L.n === 1 ? ' life' : ' lives');
    mapsEl.className = 'maps lossb';
    mapsEl.innerHTML = '<div class="lsb" role="group" aria-label="Why you lost"><canvas class="lsbug" width="80" height="80" data-k="' + L.k + '" aria-hidden="true"></canvas>' +
      '<p class="lsh"><b>Most bites:</b> ' + esc(bite) + '</p><p class="lst">' + esc(tip) + '</p>' +
      (kinds.length ? '<div class="lsk" aria-hidden="true">' + kinds.map(function (k) { return towerIc(k, 26); }).join('') + '</div>' : '') + '</div>';
    drawIcs(mapsEl);
    var bc = mapsEl.querySelector('canvas.lsbug'); if (bc && window.BugPathLib && BugPathLib.icon) BugPathLib.icon(bc, 'bug', L.k);
    mapsEl.dataset.say = 'Most bites: ' + bite + '. ' + tip;
  }
  var CRUMB_SVG = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M2 4l4-2.5 4.5 2L10 9l-5 1.5L1.5 8z" fill="#b8863b" stroke="#3d2a10" stroke-width="1.2" stroke-linejoin="round"/></svg>';

})();
