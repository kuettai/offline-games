// RPG UI: the layered story scene player. Layer 1 a fixed background fades in; layer 2 actors move to their marks
// (slide, fade or bounce) and change face per line; layer 3 speech bubbles pop in one at a time with typed text
// (about 32 letters a second), the bubble before stays dimmed. Tap = next / finish the line; Skip ends; Auto moves on.
// Reduced motion or Effects off: each step shows at once (no slide, no typing). Text also goes to an aria-live line.
(function (root) {
  'use strict';
  var RPG = root.RPG, ui = root.RPGUI, doc = root.document;
  var sc = null, sp = null, id = null, timer = 0, auto = false, autoT = 0;
  var CPS = 32;

  // A big portrait: the scenario's portrait art when it has one (heroes), else its face art (guests, people).
  // 'mad' is a portrait pose; old faces show 'sad' for it.
  ui.portrait = function (id, pose) {
    var A = ui.art;
    if (A.portrait && A.portrait[id]) return A.portrait[id](pose);
    return A.face[id](pose === 'mad' ? 'sad' : pose);
  };
  function el() { return doc.querySelector('[data-scr="story"]'); }
  function stop() { clearInterval(timer); timer = 0; clearTimeout(autoT); }
  function render(enter) {
    var box = ui.$('st-stage'), A = ui.art, L = sc.lines[sp.i];
    // actors
    var on = RPG.sceneActors(sc, sp.i), act = ui.$('st-actors'), html = '';
    on.forEach(function (a) {
      var was = act.querySelector('[data-actor="' + a.id + '"]');
      html += '<div class="st-actor ' + (was || ui.calm() ? '' : 'in-' + a.enter) + (L.who === a.id ? ' talk' : '') + '" data-actor="' + a.id + '" data-pose="' + a.pose + '" style="left:' + Math.round(a.at * 100) + '%">' +
        ui.portrait(a.id, a.pose) + '</div>';
    });
    act.innerHTML = html;
    // bubbles: the one before stays, dimmed
    var bub = ui.$('st-bubbles'), prev = sp.i > 0 ? sc.lines[sp.i - 1] : null;
    var mk = function (line, cls, text) {
      var who = ui.D.heroes[line.who] || (ui.D.people && ui.D.people[line.who]), at = sc.actors[line.who] ? sc.actors[line.who].at : 0.5;
      return '<div class="st-bub ' + cls + (line.who === 'say' ? ' cap' : '') + '" style="--at:' + Math.round(at * 100) + '%">' +
        (who ? '<span class="st-name" style="background:' + who.color + '">' + ui.esc(who.name) + '</span>' : '') +
        '<span class="st-text">' + ui.esc(text) + '</span><span class="st-ghost" aria-hidden="true">' + ui.esc(line.text.slice(text.length)) + '</span>' +
        (line.who === 'say' ? '' : '<i class="st-tail" aria-hidden="true"></i>') + '</div>';
    };
    bub.innerHTML = (prev ? mk(prev, 'old', prev.text) : '') + mk(L, 'now' + (enter && !ui.calm() ? ' pop' : ''), L.text.slice(0, sp.typed));
    place();
    box.setAttribute('data-line', sp.i);
    ui.$('st-count').textContent = (sp.i + 1) + ' / ' + sc.lines.length;
  }
  // Put each bubble over its speaker, with its tail right above them. The untyped rest of a line sits in an
  // invisible ghost span, so the bubble has its final size while it types and nothing moves.
  function place() {
    var bub = ui.$('st-bubbles'), stage = ui.$('st-stage');
    if (!bub || !stage) return;
    var W = bub.clientWidth, bl = bub.getBoundingClientRect().left;
    Array.prototype.forEach.call(bub.querySelectorAll('.st-bub'), function (b) {
      var line = sc.lines[sp.i - (b.classList.contains('old') ? 1 : 0)];
      if (!line || line.who === 'say') return;
      var a = doc.querySelector('#st-actors [data-actor="' + line.who + '"]'), sx;
      if (a) { var r = a.getBoundingClientRect(); sx = r.left + r.width / 2 - bl; }
      else sx = (sc.actors[line.who] ? sc.actors[line.who].at : 0.5) * stage.clientWidth - (bl - stage.getBoundingClientRect().left);
      b.style.marginLeft = '0px';
      var w = b.offsetWidth, left = Math.max(0, Math.min(W - w, sx - w * 0.35)), tx = Math.max(18, Math.min(w - 18, sx - left));
      b.style.marginLeft = Math.round(left) + 'px';
      b.style.setProperty('--tx', Math.round(tx) + 'px');
    });
  }
  if (root.addEventListener) root.addEventListener('resize', function () { if (ui.cur === 'story' && sc && sp) place(); });
  function typeOn() {
    stop();
    if (ui.calm()) { sp.typed = sc.lines[sp.i].text.length; render(true); done(); return; }
    render(true);
    timer = setInterval(function () {
      RPG.sceneType(sc, sp, 1);
      var t = doc.querySelector('#st-bubbles .now .st-text');
      if (t) { t.textContent = sc.lines[sp.i].text.slice(0, sp.typed); t.nextSibling.textContent = sc.lines[sp.i].text.slice(sp.typed); }
      if (!RPG.sceneTyping(sc, sp)) { clearInterval(timer); timer = 0; done(); }
    }, 1000 / CPS);
  }
  function done() {
    var L = sc.lines[sp.i], who = ui.D.heroes[L.who] || (ui.D.people && ui.D.people[L.who]);
    ui.say((who ? who.name + ': ' : '') + L.text);
    if (auto) autoT = setTimeout(tap, ui.calm() ? 1200 : 1400);
  }
  function tap() {
    var r = RPG.sceneTap(sc, sp);
    if (r === 'finish') { stop(); render(false); done(); }
    else if (r === 'next') typeOn();
    else if (r === 'end') finish();
  }
  // An event scene ends with a fixed choice (unless it was already made): buttons over the stage.
  function finish() {
    stop(); auto = false;
    if (sc.choice && !ui.S.seen[id]) return choose();
    ui.afterScene(id);
  }
  function choose() {
    var st = ui.$('st-stage'), D = ui.D, S = ui.S;
    if (ui.$('st-choice')) return;
    sp.i = sc.lines.length - 1; sp.typed = sc.lines[sp.i].text.length; render(false);   // the last line, every actor on stage
    sp.done = true;
    var box = doc.createElement('div'); box.className = 'st-choice'; box.id = 'st-choice';
    box.innerHTML = sc.choice.map(function (C, i) { return '<button class="rp-btn' + (C.cost ? ' go' : '') + '" data-choice="' + i + '" type="button">' + ui.esc(C.label) + (C.note ? '<small>' + ui.esc(C.note) + '</small>' : '') + '</button>'; }).join('');
    st.appendChild(box);
    ui.$('st-next').disabled = true; ui.$('st-skip').disabled = true; ui.$('st-auto').disabled = true;
    ui.say('Choose: ' + sc.choice.map(function (C) { return C.label; }).join(' or '));
    Array.prototype.forEach.call(box.querySelectorAll('[data-choice]'), function (b) {
      b.onclick = function (e) {
        e.stopPropagation();
        var r = RPG.sceneChoose(D, S, id, +b.getAttribute('data-choice'));
        S.pending = null; ui.save();
        if (!r) return ui.show('route');
        var g = r.got || {};
        if ((g.items && g.items.length) || g.gold || g.exp) return ui.loot({ title: sc.title || 'Found', note: r.say + (r.lost ? ' Everyone lost ' + r.lost + '% HP.' : ''), loot: g, exp: g.exp, ups: g.ups, then: 'route', src: { kind: 'find' } });
        ui.toast(r.say || 'You go on.'); ui.show('route');
      };
    });
    box.querySelector('button').focus({ preventScroll: true });
  }

  ui.screens.story = { show: function (sceneId) {
    id = sceneId; sc = ui.D.scenes[id]; sp = RPG.sceneStart(); auto = false;
    el().innerHTML = '<div class="st-stage' + (ui.calm() ? '' : ' in') + '" id="st-stage" role="button" tabindex="0" aria-label="Story: tap for the next line">' +
      '<div class="st-bg">' + ui.art.bg[sc.bg]() + '</div><div class="st-actors" id="st-actors"></div><div class="st-bubbles" id="st-bubbles"></div>' +
      '<span class="st-title">' + ui.esc(sc.title || '') + '</span></div>' +
      '<div class="rp-row st-ctl"><button class="rp-btn" id="st-auto" type="button" aria-pressed="false">Auto</button><span id="st-count" class="st-count"></span>' +
      '<button class="rp-btn" id="st-skip" type="button">Skip</button><button class="rp-btn go" id="st-next" type="button">Next</button></div>';
    var stage = ui.$('st-stage');
    stage.onclick = tap;
    stage.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(); } };
    ui.$('st-next').onclick = tap;
    ui.$('st-skip').onclick = function () { RPG.sceneSkip(sc, sp); finish(); };
    ui.$('st-auto').onclick = function () { auto = !auto; this.setAttribute('aria-pressed', auto); if (auto && !timer) autoT = setTimeout(tap, 300); };
    // A scene with a cut-scene (sc.cut, ui/cuts.js) plays it first, then the panels.
    if (sc.cut && ui.cutPlay) ui.cutPlay(sc.cut, function () { if (ui.cur === 'story' && sc === ui.D.scenes[sceneId]) typeOn(); });
    else setTimeout(typeOn, ui.calm() ? 0 : 450);
  } };
})(typeof window !== 'undefined' ? window : globalThis);
