// Pip Parade Keepsakes (v1.195.0; design offline-apps-design/pipparade/cq-mechanics 3.11). Pure, no DOM, no stats: small
// trophies for odd things a player does. Found ones stay on the shelf for good (save.keep = { id: 'YYYY-MM-DD' }).
// PQKeep.afterRun(keep, S, won, ctx, day) checks a finished run; PQKeep.find(keep, id, day) for a page secret.
// Returns the ids found now. ctx = { charmsWon: { charm: 1 } } (which charms have won a stage, kept in save.keepc).
(function (root) {
  'use strict';
  var LIST = [
    { id: 'spool', name: 'Ribbon Spool', hint: 'Fire your first Relay.', says: 'A spool of teal ribbon from the first time one hero passed the hit to another.' },
    { id: 'relay5', name: 'Relay Baton', hint: 'Fire 5 Relays in one fight.', says: 'Passed hand to hand five times in one fight and never dropped.' },
    { id: 'guard5', name: 'Dented Thimble', hint: 'Guard 5 big hits in one fight.', says: 'Five big hits, five blocks. The dents are the proof.' },
    { id: 'clock', name: 'Pocket Watch', hint: 'Push big hits back 10 s in one fight.', says: 'It runs a little slow, which is how you like it.' },
    { id: 'trick', name: 'Silver Button', hint: 'Fire a Trick.', says: 'Shiny, and it does the work of three.' },
    { id: 'late', name: 'Late Bloomers', hint: 'Win a stage with Tuff, Nip and Zap.', says: 'A pressed flower for the three who came last and won anyway.' },
    { id: 'nosnap', name: 'Cheese Rind', hint: 'Win a Hard stage without a single snap.', says: 'The Mousetrap never got its cheese.' },
    { id: 'hard3', name: 'Purple Ribbon', hint: 'Win a Hard stage with 3 stars.', says: 'Three stars on the hard side of the house.' },
    { id: 'gaunt4', name: 'Tin Crown', hint: 'Beat all four bosses of the Gauntlet.', says: 'Four bosses in a row. It is only tin, but it fits.' },
    { id: 'chute10', name: 'Odd Sock', hint: 'Reach the bottom of the Laundry Chute.', says: 'Every pair has one. This one waited at the bottom of the chute.' },
    { id: 'charms', name: 'Charm Bracelet', hint: 'Win a stage with each of the 6 charms.', says: 'One little charm for every kind of trouble.' },
    { id: 'owl', name: 'Night Owl', hint: 'A secret on the Home page.', says: 'Someone was looking very hard at the title.' }
  ];
  var BY = {}; LIST.forEach(function (k) { BY[k.id] = k; });
  function fix(keep) { var o = {}; if (keep && typeof keep === 'object') for (var id in keep) if (BY[id] && typeof keep[id] === 'string') o[id] = keep[id]; return o; }
  function find(keep, id, day) { if (!BY[id] || keep[id]) return []; keep[id] = day || ''; return [id]; }
  function afterRun(keep, S, won, ctx, day) {
    var got = [], has = function (id) { return S.party.indexOf(id) >= 0; }, add = function (id, ok) { if (ok) got = got.concat(find(keep, id, day)); };
    add('spool', (S.relays | 0) >= 1);
    add('relay5', (S.relays | 0) >= 5);
    add('guard5', (S.blocks | 0) >= 5);
    add('clock', (S.ticked || 0) >= 10);
    add('trick', (S.tricks | 0) >= 1);
    add('late', won && has('tuff') && has('nip') && has('zap'));
    add('nosnap', won && S.hard && S.gk == null && !(S.snaps | 0));
    add('hard3', won && S.hard && S.gk == null && S.stars === 3);
    add('gaunt4', won && S.gk === 3);
    add('chute10', won && S.cf != null && (S.cf % 10) === 9);
    if (won && ctx && ctx.charmsWon) { ctx.charmsWon[S.charm] = 1; add('charms', ['light', 'bottle', 'fort', 'cube', 'salts', 'key'].every(function (c) { return ctx.charmsWon[c]; })); }
    return got;
  }
  var PQKeep = { LIST: LIST, BY: BY, fix: fix, find: find, afterRun: afterRun };
  if (typeof module !== 'undefined' && module.exports) module.exports = PQKeep; else root.PQKeep = PQKeep;
})(this);
