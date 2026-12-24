// Pip Swap items UI (v1.184.0, offline-apps-design/pipswap-items): the item buttons by the goals, the Bag line on the
// level card, "Use +3 Moves" on the Out of moves panel, and the toast when Pip Farm's mail lands. Rules are in items.js.
// pipswap-ui.js makes one with PSItemsUI(ctx); ctx gives what it needs from the play screen:
//   state(), save() (the bag object), persist(), busy(), calm(), levelMoves(), say(t), toast(t), tag(t),
//   refresh() (HUD, stars, grid, board after a use), afterOut() (focus and hint when a used item ends the panel),
//   recordEnd() (count the loss), overlay (the end panel element).
(function (root) {
  'use strict';
  var I = root.PipSwapItems;
  var ART = {
    moves3: '<svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="16" fill="#f0c060" stroke="#7a6a40" stroke-width="2"/><circle cx="18" cy="18" r="12.5" fill="none" stroke="#7a6a40" stroke-width="1.4" stroke-dasharray="2 2.4"/><text x="18" y="23.5" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="800" font-size="15" fill="#3a2f12">+3</text></svg>'
  };
  var GET_MORE = 'Get more in Pip Farm (Trade, 1 a day).';

  function PSItemsUI(ctx) {
    var bar = document.getElementById('items'), useBtn = document.getElementById('ov-use');
    // A level lost on moves with an item that can bring it back: the loss is counted only when the panel is left.
    var pending = false;

    // Pip Farm's mail: take it once on open, into this game's own save.
    function takeMail() {
      var got = {}, st = null;
      try { st = localStorage; } catch (e) { st = null; }
      got = I.takeMail(ctx.save(), st, root.OGMail);
      var ids = Object.keys(got);
      if (!ids.length) return;
      ctx.persist();
      setTimeout(function () {
        ctx.toast('Pip Farm sent ' + ids.map(function (id) { return got[id] + ' \u00d7 ' + I.itemOf(id).name; }).join(', ') + '. ' + (ids.length === 1 && got[ids[0]] === 1 ? 'It is' : 'They are') + ' in your bag.');
      }, 300);
    }
    // The bag on the level card: what you have, or where items come from.
    function bagLine() {
      var sv = ctx.save(), have = I.ITEMS.filter(function (it) { return I.count(sv, it.id); });
      if (!have.length) return '<p class="bag muted" id="lc-bag">' + ART.moves3 + '<span>Bag empty. Get +3 Moves in Pip Farm.</span></p>';
      return '<p class="bag" id="lc-bag">' + ART[have[0].id] + '<span>Bag: ' + have.map(function (it) { return '<b>' + it.name + ' \u00d7' + I.count(sv, it.id) + '</b>'; }).join(', ') + '. Use in the level.</span></p>';
    }
    // A button an item by the goals (levels only; the Daily has none).
    function build() {
      var S = ctx.state(), sv = ctx.save();
      bar.innerHTML = '';
      if (!S || S.id === 'daily') return;
      I.ITEMS.forEach(function (it) {
        var n = I.count(sv, it.id), b = document.createElement('button');
        b.type = 'button'; b.className = 'itm' + (n ? '' : ' none'); b.dataset.item = it.id;
        b.setAttribute('aria-label', n ? 'Use ' + it.name + ', ' + n + ' left. ' + it.about : it.name + ': none. ' + GET_MORE);
        b.innerHTML = ART[it.id] + '<span class="n" aria-hidden="true">' + n + '</span>';
        bar.appendChild(b);
      });
    }
    function use(id) {
      var S = ctx.state(), sv = ctx.save(), it = I.itemOf(id);
      if (!S || !it || ctx.busy()) return;
      if (S.id === 'daily') { ctx.say('Items are for levels, not the Daily.'); return; }
      if (!I.count(sv, id)) { ctx.say('No ' + it.name + '. ' + GET_MORE); ctx.toast('No ' + it.name + '. ' + GET_MORE); return; }
      var wasOver = !!S.over;
      if (!I.use(sv, S, id)) return;
      pending = false;
      if (wasOver) ctx.overlay.classList.remove('show');
      ctx.persist(); ctx.refresh(); build();
      var b = bar.querySelector('[data-item="' + id + '"]');
      if (b && !ctx.calm()) { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }
      ctx.tag(it.name);
      ctx.say(it.name + ': ' + S.moves + ' moves left. Stars still count from the level\u2019s own ' + ctx.levelMoves() + ' moves.');
      if (wasOver) ctx.afterOut();
    }
    bar.addEventListener('click', function (e) { var b = e.target.closest('[data-item]'); if (b) use(b.dataset.item); });
    useBtn.addEventListener('click', function () { use(this.dataset.item); });

    // After a move ends the level: true when the loss waits for the panel (an item can bring it back).
    function holdLoss() { var S = ctx.state(); pending = !!(S && S.over === 'lost' && I.usable(ctx.save(), S).length); return pending; }
    // Leaving the panel (Map, Again, Esc, Back) without using one counts the loss.
    function settle() { if (pending) { pending = false; ctx.recordEnd(); } }
    function reset() { pending = false; }
    // The Out of moves panel: the item button first. Returns the item offered, or null.
    function panel() {
      var S = ctx.state(), use1 = S && S.over === 'lost' ? I.usable(ctx.save(), S)[0] : null;
      useBtn.hidden = !use1;
      if (use1) { useBtn.innerHTML = ART[use1.id] + '<span>Use ' + use1.name + ' (' + I.count(ctx.save(), use1.id) + ' left)</span>'; useBtn.dataset.item = use1.id; }
      return use1 || null;
    }
    return { takeMail: takeMail, bagLine: bagLine, build: build, use: use, holdLoss: holdLoss, settle: settle, reset: reset, panel: panel, button: useBtn };
  }
  root.PSItemsUI = PSItemsUI;
  root.PSItemsUI.ART = ART;
})(window);
