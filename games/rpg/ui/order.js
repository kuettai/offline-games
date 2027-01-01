// RPG UI: the Party order screen (rules.lineup; the Order button in the Gear / Book bar). The fight line seen from
// behind (left = place 1, who acts first), then one card per hero: tap two cards to swap them, or use the up / down
// arrows. Every change saves at once and holds for every fight until changed (engine/party.js RPG.setLineup).
(function (root) {
  'use strict';
  var RPG = root.RPG, ui = root.RPGUI, doc = root.document;
  var back = null, pick = null;

  function el() { return doc.querySelector('[data-scr="order"]'); }
  function render(focus) {
    var D = ui.D, S = ui.S, A = ui.art, n = S.party.length;
    var stage = '<div class="po-stage" aria-hidden="true">' + S.party.map(function (h, i) {
      return '<div class="po-fig' + (i === 0 ? ' first' : '') + (pick === h ? ' sel' : '') + '" data-fig="' + h + '">' + (A.hero[h] ? A.hero[h]() : '') + '<b>' + (i + 1) + '</b></div>';
    }).join('') + '</div>';
    var list = '<ol class="po-list" aria-label="Party order">' + S.party.map(function (h, i) {
      var H = D.heroes[h], nm = ui.esc(ui.name(h));
      return '<li class="rp-card po-row' + (pick === h ? ' sel' : '') + '" data-po="' + h + '">' +
        '<span class="po-no" aria-hidden="true">' + (i + 1) + '</span>' +
        '<span class="po-face" style="background-color:' + H.color + '">' + ui.portrait(h, 'smile') + '</span>' +
        '<button class="po-who" type="button" data-pick="' + h + '" aria-pressed="' + (pick === h) + '" aria-label="' + nm + ', place ' + (i + 1) + ' of ' + n + (pick && pick !== h ? '. Tap to swap with ' + ui.esc(ui.name(pick)) : '') + '">' +
        '<b>' + nm + '</b><small>' + ui.esc(H.role || '') + (i === 0 ? ' · acts first' : '') + (S.heroes[h].guest ? ' · guest' : '') + '</small></button>' +
        '<span class="po-mv"><button class="rp-btn sm" type="button" data-mv="' + h + ',-1" aria-label="Move ' + nm + ' up"' + (i === 0 ? ' disabled' : '') + '>&#9650;</button>' +
        '<button class="rp-btn sm" type="button" data-mv="' + h + ',1" aria-label="Move ' + nm + ' down"' + (i === n - 1 ? ' disabled' : '') + '>&#9660;</button></span></li>';
    }).join('') + '</ol>';
    var tip = pick ? 'Now tap the hero to swap with ' + ui.name(pick) + '.' : 'Place 1 stands on the left, acts first and takes most foe hits. Tap two heroes to swap them.';
    el().innerHTML = ui.top('Party order', 'Who stands where and acts first', 'Saved') + stage +
      '<p class="rp-note po-tip" id="po-tip">' + ui.esc(tip) + '</p>' + list +
      '<p class="rp-note po-tip">Every fight starts in this order. In a fight you can still swap turns; that lasts only that fight. Heroes who are away keep their place.</p>' +
      '<div class="rp-row rp-foot"><button class="rp-btn go" id="po-back" type="button">Back</button></div>';
    Array.prototype.forEach.call(el().querySelectorAll('[data-pick]'), function (b) { b.onclick = function () { tap(b.getAttribute('data-pick')); }; });
    Array.prototype.forEach.call(el().querySelectorAll('[data-mv]'), function (b) {
      b.onclick = function () { var p = b.getAttribute('data-mv').split(','); pick = null; if (RPG.lineupMove(D, S, p[0], +p[1])) done(ui.name(p[0]) + ' is now number ' + (S.party.indexOf(p[0]) + 1) + '.', '[data-mv="' + b.getAttribute('data-mv') + '"]'); };
    });
    ui.$('po-back').onclick = goBack;
    var f = focus && el().querySelector(focus);
    if (f && f.disabled) f = f.parentNode.querySelector('button:not([disabled])');
    if (f) f.focus();
  }
  function tap(h) {
    var S = ui.S;
    if (!pick || pick === h) { pick = pick === h ? null : h; render('[data-pick="' + h + '"]'); return; }
    var a = pick; pick = null;
    if (RPG.lineupSwap(ui.D, S, a, h)) done(ui.name(a) + ' and ' + ui.name(h) + ' swapped.', '[data-pick="' + h + '"]');
    else render();
  }
  function done(msg, focus) { ui.save(); ui.say(msg + ' Order saved.'); render(focus); }
  function goBack() {
    pick = null;
    if (back && back.back) ui.show(back.back, back.arg); else ui.show(typeof back === 'string' ? back : 'route');
  }
  ui.screens.order = { show: function (arg) { back = arg || 'route'; pick = null; if (ui.S.fight) return goBack(); render(); } };
})(typeof window !== 'undefined' ? window : globalThis);
