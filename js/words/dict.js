// The shared dictionary (Middle Letter, Codewords, Word Hunt). Reads the packed
// lists in words-data.js in place: one sorted string per word length, so a
// lookup is a binary search and nothing is split at load.
//   Dict.isCommon(w)  an everyday word (answers)
//   Dict.isValid(w)   any accepted word (common or extra)
//   Dict.each(kind, min, max, fn)  fn(word) for every word, kind 'common' | 'extra' | 'valid'
//   Dict.scan(kind, len, test)     test(str, at, len) on the raw packed string, no allocation
//   Dict.list(kind, len)           the words of one length as an array (cached)
(function (root) {
  'use strict';
  var D = root.WordData || (typeof require === 'function' ? require('./words-data.js') : null);
  var cache = {};

  function find(packed, w) {
    var n = w.length, s = packed[n];
    if (!s) return false;
    var lo = 0, hi = s.length / n - 1;
    while (lo <= hi) {
      var mid = (lo + hi) >> 1, at = mid * n, c = 0;
      for (var i = 0; i < n; i++) {
        var d = s.charCodeAt(at + i) - w.charCodeAt(i);
        if (d) { c = d; break; }
      }
      if (!c) return true;
      if (c < 0) lo = mid + 1; else hi = mid - 1;
    }
    return false;
  }
  function norm(w) { return String(w == null ? '' : w).toLowerCase(); }
  function isCommon(w) { return find(D.common, norm(w)); }
  function isValid(w) { w = norm(w); return find(D.common, w) || find(D.extra, w); }

  function kinds(kind) { return kind === 'valid' ? [D.common, D.extra] : [D[kind]]; }
  function scan(kind, len, test) {
    kinds(kind).forEach(function (p) {
      var s = p[len];
      if (!s) return;
      for (var at = 0; at < s.length; at += len) test(s, at, len);
    });
  }
  function list(kind, len) {
    var k = kind + len;
    if (cache[k]) return cache[k];
    var out = [];
    scan(kind, len, function (s, at, n) { out.push(s.substr(at, n)); });
    if (kind === 'valid') out.sort();
    return (cache[k] = out);
  }
  function each(kind, min, max, fn) {
    for (var n = min; n <= max; n++) list(kind, n).forEach(fn);
  }

  // Small helpers the three games share: a seeded random, the local date, a string hash.
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function dateKey(date) {
    var d = date || new Date();
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate());
  }
  function hash(s) {
    var h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
    return h;
  }
  function pad5(n) { return ('0000' + n).slice(-5); }

  var Dict = { isCommon: isCommon, isValid: isValid, scan: scan, list: list, each: each, MAX: 15,
    rng: rng, dateKey: dateKey, hash: hash, pad5: pad5 };
  if (typeof module !== 'undefined' && module.exports) module.exports = Dict;
  else root.Dict = Dict;
})(typeof window !== 'undefined' ? window : globalThis);
