// RPG cut-scene player (shared, scenario-agnostic). Readable source, data format and rules: the rpg-cutscenes skill
// (~/.kiro/skills/rpg-cutscenes: assets/cut-player.js, references/scene-format.md). This is its stripped copy; edit there, re-strip.
(function (root) {
'use strict';
var FPS = 24, N = '#1f1c4d';
function rnd(i) { var x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
function io(p) { return p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2; }
function art(id) {
var A = root.RPGCut.artRoot || root.RPGStarArt, k = id.split(':'), p = k[0].split('.'), f = A[p[0]][p[1]];
return f(k[1]);
}
function pose(keys, t) {
var o = {};
for (var i = 0; i < keys.length && keys[i][0] <= t; i++) for (var n in keys[i][1]) o[n] = keys[i][1][n];
return o;
}
function cam(keys, t) {
var a = keys[0], b = null;
for (var i = 0; i < keys.length; i++) { if (keys[i][0] <= t) a = keys[i]; else { b = keys[i]; break; } }
if (!b || !b[4]) return a;
var p = io((t - a[0]) / (b[0] - a[0]));
return [t, a[1] + (b[1] - a[1]) * p, a[2] + (b[2] - a[2]) * p, a[3] + (b[3] - a[3]) * p];
}
function steam(g, e, t, c, S) {
var n = Math.floor((Math.min(t, e.to) - e.from) * e.rate), pass, i;
for (pass = 0; pass < 2; pass++) {
g.fillStyle = pass ? (e.col || '#fff') : N;
g.beginPath();
for (i = Math.max(0, n - e.rate * e.life); i <= n; i++) {
var age = t - (e.from + i / e.rate);
if (age < 0 || age > e.life) continue;
var q = age / e.life, sp = e.spread || 0;
var wx = e.x + (rnd(i) - 0.5) * sp + e.vx * age + Math.sin(i + age * 2) * 6;
var wy = e.y + (rnd(i + 9) - 0.5) * sp + e.vy * age;
var r = e.r * (0.5 + q) * (1 - q * q) * (0.7 + rnd(i + 3) * 0.6);
var x = (wx - c[1] * (e.par || 1)) * c[3] + S.w / 2, y = (wy - c[2] * (e.par || 1)) * c[3] + S.h / 2;
if (e.screen) { x = wx; y = wy; }
var rr = (e.screen ? r : r * c[3]) + (pass ? 0 : 2.4);
if (rr > 0.5) { g.moveTo(x + rr, y); g.arc(x, y, rr, 0, 6.2832); }
}
g.fill();
}
}
function lines(g, e, t, S) {
var k = Math.floor(t * 12);
g.strokeStyle = e.col || '#fff'; g.lineCap = 'round';
for (var i = 0; i < e.n; i++) {
var a = e.ang + (rnd(i + k * 7) - 0.5) * e.fan, d0 = 60 + rnd(i * 3 + k) * 90, d1 = d0 + 80 + rnd(i + k * 5) * 160;
g.lineWidth = 2 + rnd(i + k) * 4;
g.beginPath(); g.moveTo(e.x + Math.cos(a) * d0, e.y + Math.sin(a) * d0); g.lineTo(e.x + Math.cos(a) * d1, e.y + Math.sin(a) * d1); g.stroke();
}
}
var FX = { steam: steam, lines: function (g, e, t, c, S) { lines(g, e, t, S); } };
function play(stage, sc, o) {
o = o || {};
var S = sc, doc = stage.ownerDocument, boxes = {}, cvs = [], dpr = Math.min(2, root.devicePixelRatio || 1);
var inner = doc.createElement('div'); inner.className = 'cs-in';
S.layers.forEach(function (L) {
var el;
if (L.fx) {
el = doc.createElement('canvas'); el.width = S.w * dpr; el.height = S.h * dpr; el.className = 'cs-fx';
cvs.push({ el: el, g: el.getContext('2d'), L: L });
} else {
el = doc.createElement('div'); el.className = 'cs-l' + (L.flat ? ' flat' : '') + (L.cls ? ' ' + L.cls : '');
if (L.clip) el.style.clipPath = 'polygon(' + L.clip + ')';
el.style.width = L.w + 'px'; el.style.height = L.h + 'px';
var ids = [L.art]; (L.keys || []).forEach(function (k) { if (k[1].art && ids.indexOf(k[1].art) < 0) ids.push(k[1].art); });
var hasSmear = (L.keys || []).some(function (k) { return k[1].smear; });
var html = ids.map(function (id, i) { return '<div class="cs-d" data-i="' + i + '">' + art(id) + '</div>'; }).join('');
el.innerHTML = (hasSmear ? '<div class="cs-g">' + art(L.art) + '</div><div class="cs-g">' + art(L.art) + '</div>' : '') + html;
boxes[L.id] = { el: el, ids: ids, L: L, last: '' };
}
inner.appendChild(el);
});
var dip = doc.createElement('div'); dip.className = 'cs-dip';
var say = doc.createElement('div'); say.className = 'cs-say'; say.setAttribute('aria-live', 'polite');
inner.appendChild(dip); inner.appendChild(say); stage.appendChild(inner);
var spoken = -1;
var stop = o.style === 'stop';
function render(t, calm) {
if (stop && !calm) t = Math.floor(t * 8) / 8;
var jf = Math.floor(t * 8);
var c = cam(S.cam, Math.floor(t * FPS) / FPS), ta = Math.floor(t * 12) / 12, k;
if (calm) ta = t;
for (k in boxes) {
var B = boxes[k], L = B.L, par = L.par == null ? 1 : L.par;
var p = pose(L.keys || [], L.ones && !calm ? Math.floor(t * FPS) / FPS : ta);
var x = L.x + (p.x || 0), y = L.y + (p.y || 0), z = L.screen ? 1 : c[3], sx, sy, ox = L.ox || 0, oy = L.oy || 0;
if (L.screen) { sx = x; sy = y; } else { sx = (x - c[1] * par) * z + S.w / 2; sy = (y - c[2] * par) * z + S.h / 2; }
var on = p.o == null ? 1 : p.o, sm = calm || stop ? null : p.smear, rr = p.r || 0;
if (stop && !L.flat) { var h = k.length * 13 + k.charCodeAt(0); sx += (rnd(jf + h) - 0.5) * 2.4; sy += (rnd(jf + h + 1) - 0.5) * 2.4; rr += (rnd(jf + h + 2) - 0.5) * 1.4; }
var tf = 'translate(' + sx.toFixed(1) + 'px,' + sy.toFixed(1) + 'px) scale(' + z.toFixed(3) + ') translate(' + ox + 'px,' + oy + 'px) rotate(' + rr.toFixed(2) +
'deg) scale(' + (p.sx || 1) + ',' + (p.sy || 1) + ') translate(' + -ox + 'px,' + -oy + 'px)';
var key = tf + on + (p.art || '') + (sm || '') + (p.dim ? 1 : 0);
if (key === B.last) continue;
B.last = key;
B.el.style.transform = tf;
B.el.style.opacity = on; B.el.classList.toggle('dim', !!p.dim);
var ai = B.ids.indexOf(p.art || L.art), kids = B.el.querySelectorAll('.cs-d');
for (var j = 0; j < kids.length; j++) kids[j].style.opacity = j === ai ? 1 : 0;
var gh = B.el.querySelectorAll('.cs-g');
for (j = 0; j < gh.length; j++) gh[j].style.transform = sm ? 'translate(' + sm[0] * (j + 1) / 3 + 'px,' + sm[1] * (j + 1) / 3 + 'px)' : '';
for (j = 0; j < gh.length; j++) gh[j].style.opacity = sm ? 1 : 0;
}
var tf1 = Math.floor(t * FPS) / FPS, sh = [0, 0];
cvs.forEach(function (C) {
var g = C.g; g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, S.w, S.h);
(C.L.fx || []).forEach(function (e) {
var tt = calm ? (e.still == null ? t : e.still) : tf1;
if (calm && !(t >= e.from && t <= e.to)) return;
if (tt < e.from || tt > e.to + (e.life || 0)) return;
g.save();
FX[e.type](g, e, tt, c, S, calm);
g.restore();
});
});
if (!calm) (S.shake || []).forEach(function (s) {
if (tf1 >= s[0] && tf1 < s[0] + s[1]) { var f = Math.floor(tf1 * FPS); sh = [(rnd(f) - 0.5) * 2 * s[2], (rnd(f + 5) - 0.5) * 2 * s[2]]; }
});
if (stop && !calm) { sh[0] += (rnd(jf * 3) - 0.5) * 3; sh[1] += (rnd(jf * 3 + 1) - 0.5) * 3; stage.style.setProperty('--grain', (jf % 4) * 37 + 'px ' + (jf % 3) * 23 + 'px'); }
inner.style.transform = 'translate(' + sh[0] + 'px,' + sh[1] + 'px)';
var d = 0, dc = N;
(S.dips || []).forEach(function (q) {
if (t > q[0] - 0.25 && t < q[0]) { d = (t - q[0] + 0.25) / 0.25; d *= d; dc = q[1]; }
else if (t >= q[0] && t < q[0] + 0.4) { d = 1 - Math.max(0, t - q[0] - 0.05) / 0.35; dc = q[1]; }
});
if (S.out && t > S.len - S.out) { d = Math.max(d, (t - S.len + S.out) / S.out); dc = N; }
if (calm) d = 0;
dip.style.opacity = Math.min(1, d).toFixed(2); dip.style.background = dc;
var ln = -1;
(S.say || []).forEach(function (q, i) { if (t >= q.at && t < (q.until || S.len)) ln = i; });
if (ln >= 0) {
var q = S.say[ln], u = calm ? 1 : Math.min(1, (t - q.at) / 0.4);
if (spoken !== ln) { say.innerHTML = (q.name ? '<b style="background:' + q.col + '">' + q.name + '</b>' : '') + '<span>' + q.text + '</span>'; spoken = ln; }
say.style.opacity = u; say.style.transform = 'translateY(' + (24 * (1 - u)).toFixed(1) + 'px)';
} else { say.style.opacity = 0; spoken = -1; say.textContent = ''; }
}
var t0 = 0, raf = 0, done = false, lastF = -1, still = 0;
function end() { if (done) return; done = true; cancelAnimationFrame(raf); render(S.len, true); dip.style.opacity = 1; dip.style.background = N; if (o.onEnd) o.onEnd(); }
function frame(now) {
if (!t0) t0 = now;
var t = (now - t0) / 1000;
if (t >= S.len) { render(S.len, false); return end(); }
var f = Math.floor(t * FPS);
if (f !== lastF) { lastF = f; render(t, false); }
raf = requestAnimationFrame(frame);
}
function showStill(i) { still = i; render(S.stills[i], true); if (o.onStill) o.onStill(i, S.stills.length); }
return {
render: render,
start: function (calm) {
done = false; t0 = 0; lastF = -1; cancelAnimationFrame(raf);
if (calm) showStill(0); else raf = requestAnimationFrame(frame);
},
tap: function (calm) {
if (done) return false;
if (calm) { if (still + 1 < S.stills.length) showStill(still + 1); else end(); } else end();
return true;
},
stop: function () { cancelAnimationFrame(raf); }
};
}
function grain(doc) {
var cv = doc.createElement('canvas'), g = cv.getContext('2d'), d, i;
cv.width = cv.height = 96; d = g.createImageData(96, 96);
for (i = 0; i < d.data.length; i += 4) { var v = 120 + rnd(i) * 135; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 40; }
g.putImageData(d, 0, 0); return 'url(' + cv.toDataURL() + ')';
}
root.RPGCut = { play: play, fx: FX, rnd: rnd, grain: grain };
})(typeof window !== 'undefined' ? window : globalThis);
