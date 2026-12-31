// Pip Knights24 duels (K3): the 11 story duels (DESIGN 6.4) with fixed tells, scripts and bluffs (15.4 flag D.rules.duelBluffs).
// Contract: { grit, script: [move], tells: { cut, guard, lunge }, bluff: { from, tic } | null, rounds, win: 'grit'|'points'|'guard' }.
// Added: who, chapter, poses { cut, guard, lunge } (pose tells; Odrec has poses only), bluff.at (1-based exchanges that lie:
//   the line said is the tell of the move that the real move BEATS, plus the drawn tic), guards (win 'guard': blocked Lunges
//   to win), late (a rematch: { bluff }), hint ({ who, text } after 2 losses), kin ({ hero, tell }: with that hero in the
//   party one more line is marked in the Duel Book), lines: { intro, win, lose, yield } (one bubble each), either (story goes
//   on win or lose). The script repeats from the start. Renames (cast): du_banwick (was du_banwick), du_hask (was du_hask).
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('../k24.js') : root.RPG;
  var ODREC_POSES = { lunge: 'tilts the helm', guard: 'shifts the chain', cut: 'goes very still' };
  RPG.k24Add('duels', {
    du_brask: { who: 'brask', chapter: 'ch1', grit: 5, script: ['guard', 'guard', 'lunge'], rounds: 0, win: 'grit', bluff: null,
      tells: { guard: 'Steady, steady...', lunge: 'HRAAH! Here it comes!', cut: 'Quick jab, boy!' }, poses: null,
      hint: { who: 'hedda', text: 'Brask always says "Steady" before he guards.' },
      lines: { intro: 'In the name of the Marshal! Hand over that seed!', win: 'Ow. My plume. You again?!',
        lose: 'Ha! Go home, ferry boy.', yield: 'I yield! ...Me again, next time.' } },
    du_rook: { who: 'rook', chapter: 'ch2', grit: 7, script: ['lunge', 'cut', 'guard', 'guard', 'lunge'], rounds: 0, win: 'grit', bluff: null,
      tells: { lunge: 'Too slow, ferry boy.', cut: 'Watch my hands.', guard: 'Come on, then.' }, poses: null,
      late: { bluff: { from: 3, tic: 'winks', at: [3, 5] } },
      hint: { who: 'hedda', text: '"Come on, then." He hides behind that one. Hit hard.' },
      kin: { hero: 'tansy', tell: 'guard' },
      lines: { intro: 'Nice seed. Shame if someone borrowed it.', win: 'Fine! Fine. You read me like a book.',
        lose: 'Borrowed. Not stolen. Bye now!', yield: 'I yield. Can I come with you? I\'m bored of reeds.' } },
    du_banwick: { who: 'banwick', chapter: 'ch3', grit: 8, script: ['guard', 'guard', 'cut', 'guard', 'lunge'], rounds: 0, win: 'grit', bluff: null,
      tells: { guard: 'I hold.', cut: 'Step closer, then.', lunge: 'Enough holding!' }, poses: ODREC_POSES,
      hint: { who: 'ewan', text: 'He tilts his helm before a Lunge. Odrec\'s trick, I hear.' },
      kin: { hero: 'dunstan', tell: 'cut' },
      lines: { intro: 'I hold this causeway. That is all I do.', win: '...I still hold. Just less.',
        lose: 'Back to your fen.', yield: 'Enough. My squad will fall back. Not far.' } },
    du_dunstan: { who: 'dunstan', chapter: 'ch4', grit: 8, script: ['guard', 'lunge', 'lunge', 'cut', 'lunge', 'lunge'], rounds: 0, win: 'grit', bluff: null,
      tells: { guard: 'Honour asks for patience.', lunge: 'For HONOUR!', cut: 'A quick lesson!' }, poses: null,
      hint: { who: 'ewan', text: 'He shouts "For HONOUR" twice. He means it twice.' },
      lines: { intro: 'Halt! None pass the crossroads without an honour duel!', win: 'A fair hit! A FAIR hit!',
        lose: 'Honour is served. Come back after lunch.', yield: 'I yield, with honour. And then, lunch.' } },
    du_linnet1: { who: 'linnet', chapter: 'ch4', grit: 7, script: ['cut', 'cut', 'lunge', 'guard', 'cut', 'guard', 'lunge', 'cut'], rounds: 8, win: 'points',
      bluff: null, either: true, tells: { cut: 'En garde.', guard: 'Show me.', lunge: 'Properly, now!' }, poses: null,
      hint: { who: 'ewan', text: 'She is fast. Two "En garde" in a row, lad. Guard both.' },
      lines: { intro: 'You are the fen rabble? You fight fair. How odd.', win: 'You won on points? ...Again. Properly, next time.',
        lose: 'Score: Linnet 1, Aled 0. I keep notes.', yield: '' } },
    du_sedge: { who: 'sedge', chapter: 'ch5', grit: 9, script: ['lunge', 'guard', 'cut', 'lunge', 'cut', 'guard', 'guard'], rounds: 0, win: 'grit',
      bluff: { from: 3, tic: 'taps her hat', at: [3, 6] },
      tells: { lunge: 'Fire the guns!', guard: 'Mind the paint.', cut: 'Quick shot!' }, poses: null,
      hint: { who: 'rook', text: 'She taps her hat when she lies. Do the other thing.' },
      kin: { hero: 'mags', tell: 'lunge' },
      lines: { intro: 'The harbour is the Marshal\'s. Mind the paint.', win: 'Tch. Mags taught you that.',
        lose: 'Off my docks.', yield: 'Fine. I stand down. This once.' } },
    du_horne: { who: 'horne', chapter: 'ch6', grit: 9, script: ['guard', 'cut', 'lunge', 'guard', 'lunge', 'cut'], rounds: 0, win: 'grit', bluff: null,
      tells: { cut: '', guard: '', lunge: '' }, poses: { cut: 'lifts his chin', guard: 'clicks his heels', lunge: 'dips the spear' },
      hint: { who: 'nell', text: 'Watch his feet, not his face. Heels click: he guards.' },
      lines: { intro: 'Halt! Orders are: nobody passes. Sir!', win: 'I... lost. What are my orders now?',
        lose: 'Orders kept. Sir!', yield: 'I yield. Do as you will. Those are... my orders.' } },
    du_linnet2: { who: 'linnet', chapter: 'ch6', grit: 10, script: ['cut', 'lunge', 'guard', 'cut', 'lunge', 'lunge', 'guard', 'cut'], rounds: 0, win: 'grit',
      bluff: { from: 4, tic: 'touches her glove', at: [5] },
      tells: { cut: 'En garde.', guard: 'Show me.', lunge: 'Properly, now!' }, poses: { cut: 'heel lifts', guard: 'blade flat', lunge: 'leans in' },
      hint: { who: 'dunstan', text: 'Her heel lifts for a Cut. I taught her that. Or she taught me.' },
      lines: { intro: 'Those miners... Odrec said they chose this.', win: 'They did not choose. Did they?',
        lose: 'Score: Linnet 2, Aled 0.', yield: '*she drops her guard* ...I need to think.' } },
    du_hask: { who: 'hask', chapter: 'ch7', grit: 10, script: ['lunge', 'guard', 'lunge', 'cut', 'guard', 'lunge', 'cut'], rounds: 0, win: 'grit',
      bluff: { from: 3, tic: 'whistles', at: [4] },
      tells: { guard: 'Heel!', lunge: 'Sic \'em!', cut: '...Please heel?' }, poses: ODREC_POSES,
      hint: { who: 'tam', text: '"Heel!" means he digs in. The hounds never listen. He does.' },
      kin: { hero: 'tam', tell: 'guard' },
      lines: { intro: 'The walls fall today. Heel! ...Please heel?', win: 'My hounds are licking you. Traitors.',
        lose: 'Back to the walls!', yield: 'Enough. I keep my hounds. You keep your walls.' } },
    du_linnet3: { who: 'linnet', chapter: 'ch8', grit: 8, script: ['lunge', 'cut', 'lunge', 'guard', 'lunge', 'lunge', 'cut', 'lunge'], rounds: 0, win: 'guard',
      guards: 4, bluff: null, tells: { cut: 'En garde.', guard: 'Show me.', lunge: 'Properly, now!' }, poses: { cut: 'heel lifts', guard: 'blade flat', lunge: 'leans in' },
      hint: { who: 'hedda', text: 'Don\'t hit her, little brother. Just hold. Every Lunge.' },
      lines: { intro: 'He says you will chain the land with your table. Prove him wrong.', win: '',
        lose: 'Why won\'t you hit me?!', yield: 'Four times. You only held. ...Enough.' } },
    du_odrec: { who: 'odrec', chapter: 'ch9', grit: 11, script: ['guard', 'cut', 'lunge', 'lunge', 'guard', 'cut', 'cut', 'lunge', 'guard'], rounds: 0, win: 'grit',
      bluff: { from: 4, tic: 'his cape rings like a bell', at: [5, 8] }, tells: { cut: '', guard: '', lunge: '' }, poses: ODREC_POSES,
      hint: { who: 'linnet', text: 'Helm tilt is Lunge. Chain shift is Guard. Still is Cut. I know him.' },
      kin: { hero: 'linnet', tell: 'cut' },
      lines: { intro: 'Nobody leaves.', win: '...', lose: 'Nobody leaves. Not even you.', yield: 'I... cannot hold them. They chose.' } }
  });
  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
