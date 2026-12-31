// Pip Star Crew data: chapter 6 story scenes, The Drift (everyone's chapter; Lumo leads). Owner: story job.
// Words: under 12 words a bubble, kid-safe. who: a hero, a person (ch6/people.js) or 'say' (a caption).
// The Hush speaks in captions (quoted), so it needs no face until it is the Gardener.
// Heroes from other lines: lumo (ch3), rook (ch4), joss (ch5); mara is ch2's guest, back for Bex's ending.
// Main: c6_drift, c6_beam (route map). Dungeon: c6_quiet (secret), c6_core (before the boss), c6_late and c6_form3
// (between Hush Core forms; Rook-7 comes back in c6_late, REVIEW D join). Ending, in order (maps.ch6.ending):
// c6_calm (the 6 beats: song, key, seed, quiet, Gardener, wells), c6_wrestle (the funny scene), one scene a hero.
// gives.learn (new, ENGINE NEEDS): techs a hero learns from a scene (Iron Stance, the ch6 secret).
(function (root) {
  'use strict';
  var T = {
    file: 'scenes/ch6.js',
    scenes: {
      c6_intro: { bg: 'launch', main: true, title: 'Chapter 6: The Drift',
        actors: { kip: { at: 0.15, enter: 'slide-l' }, oda: { at: 0.38, enter: 'slide-l', from: 2 }, bex: { at: 0.62, enter: 'slide-r', from: 3 },
          lumo: { at: 0.85, enter: 'slide-r', from: 4 } },
        lines: [
          { who: 'say', text: 'Brindle Base. The old shuttle hums on the pad.' },
          { who: 'kip', pose: 'open', text: 'Dad flew the sleepers home. He waved the whole way.' },
          { who: 'oda', pose: 'smile', text: 'And I still have the first seed. Right here.' },
          { who: 'bex', pose: 'flat', text: 'Next stop, the Drift. The Hush Core waits up there.' },
          { who: 'lumo', pose: 'sad', text: 'Old Orla wrote it a song. I never finished it.' },
          { who: 'oda', pose: 'sad', text: 'I wish Rook-7 was here too.' },
          { who: 'kip', pose: 'smile', text: 'Then we finish the song for both of them. Ready?' },
          { who: 'say', text: 'The shuttle climbs past the moon, up to the broken ring.' }
        ] },
      c6_drift: { bg: 'drift', main: true, title: 'The Drift',
        actors: { lumo: { at: 0.5, enter: 'fade' }, oda: { at: 0.2, enter: 'slide-l', from: 3 }, bex: { at: 0.8, enter: 'slide-r', from: 5 },
          kip: { at: 0.2, enter: 'slide-l', from: 6 } },
        lines: [
          { who: 'say', text: 'The Drift: a broken ring, spinning slow above Saffa.' },
          { who: 'lumo', pose: 'open', text: 'Old words on that door. Let me read them.' },
          { who: 'lumo', pose: 'flat', text: '"Garden Ring. All air here is shared air."' },
          { who: 'oda', pose: 'smile', text: 'Shared. That is the part the Hush forgot.' },
          { who: 'lumo', pose: 'smile', text: 'I know the way in. Stay close, everyone.' },
          { who: 'bex', pose: 'smile', text: 'Look at Lumo, leading the crew! I like it.' },
          { who: 'kip', pose: 'smile', text: 'Lead on. We are right behind you.' }
        ] },
      c6_post: { bg: 'post', title: 'Post deck',
        actors: { c6_dot: { at: 0.5, enter: 'bounce' }, kip: { at: 0.15, enter: 'slide-l', from: 2 }, bex: { at: 0.85, enter: 'slide-r', from: 3 },
          lumo: { at: 0.15, enter: 'slide-l', from: 4 }, oda: { at: 0.85, enter: 'slide-r', from: 5 } },
        lines: [
          { who: 'say', text: 'A post deck. Little letter rockets sit in rows.' },
          { who: 'c6_dot', pose: 'smile', text: 'Beep! Write home. I will fly the letters down.' },
          { who: 'kip', pose: 'smile', text: 'Dear Old Ivy: the wind farm is safe. Almost.' },
          { who: 'bex', pose: 'smile', text: 'Dear Nell: save me some soup. Lots of soup.' },
          { who: 'lumo', pose: 'smile', text: 'Dear library boat: I think I found the last verse.' },
          { who: 'oda', pose: 'smile', text: 'Dear Brindle Base: the seed is safe with us.' },
          { who: 'say', text: 'Four little rockets zip down toward Saffa.' }
        ],
        gives: { flags: ['c6_sent'] } },
      c6_airleak: { bg: 'drift', title: 'Air leak',
        actors: { kip: { at: 0.3, enter: 'fade' }, bex: { at: 0.7, enter: 'slide-r' } },
        lines: [
          { who: 'say', text: 'Hssss! Air leaks from a cracked pipe. A crate sits behind it.' },
          { who: 'bex', pose: 'flat', text: 'I can hold it shut. It will sting a bit.' }
        ],
        choice: [
          { label: 'Patch it (-10% HP)', note: 'Get the crate behind the pipe', cost: { hp: 10 }, gives: { items: ['c6_ringcell', 'c6_starglass'], gold: 150 },
            say: 'Patched! The crate holds a Ring Cell.' },
          { label: 'Go round', say: 'You walk round the leaky pipe.' }
        ] },
      c6_beam: { bg: 'drift', main: true, title: 'I have got you',
        actors: { bex: { at: 0.5, enter: 'fade' }, kip: { at: 0.2, enter: 'slide-l', from: 3 }, oda: { at: 0.8, enter: 'slide-r', from: 5 },
          lumo: { at: 0.8, enter: 'slide-r', from: 8 } },
        lines: [
          { who: 'say', text: 'Creak... The ceiling shakes. A steel beam breaks loose!' },
          { who: 'bex', pose: 'open', text: 'Look out! Everyone get down!' },
          { who: 'say', text: 'Bex catches the beam on her back. She holds it.' },
          { who: 'kip', pose: 'open', text: 'Bex! You are holding up a whole beam!' },
          { who: 'bex', pose: 'smile', text: 'I have got you. All of you. Go, slowly.' },
          { who: 'oda', pose: 'flat', text: 'Out, everyone. Now you, Bex. Let go!' },
          { who: 'say', text: 'Bex lets go. The beam crashes down. Everyone is fine.' },
          { who: 'bex', pose: 'smile', text: 'Strong for others, not to look strong. Got it.' },
          { who: 'lumo', pose: 'smile', text: 'Captain Mara would be proud of you.' }
        ] },
      c6_window: { bg: 'window', title: 'Star window',
        actors: { kip: { at: 0.3, enter: 'fade' }, oda: { at: 0.7, enter: 'slide-r', from: 2 } },
        lines: [
          { who: 'say', text: 'A huge round window. Saffa glows below, gold and small.' },
          { who: 'kip', pose: 'sad', text: 'Ember Dome is down there. Aunt Rosa too.' },
          { who: 'oda', pose: 'smile', text: 'Soon it will be green. We will see it from here.' },
          { who: 'say', text: 'Under the window sill: a Star Gel someone left.' }
        ],
        gives: { items: ['c6_stargel'] } },
      c6_quiet: { bg: 'deck', title: 'The quiet deck',
        actors: { bex: { at: 0.3, enter: 'fade' }, lumo: { at: 0.72, enter: 'slide-r', from: 1 } },
        lines: [
          { who: 'say', text: 'The three speakers sing together. The deck glows warm.' },
          { who: 'lumo', pose: 'open', text: 'Low, middle, high. The ring is singing back.' },
          { who: 'bex', pose: 'flat', text: 'I feel it in my feet. Like roots in rock.' },
          { who: 'say', text: 'Bex learns Iron Stance! She can take every hit for a round.' },
          { who: 'lumo', pose: 'flat', text: 'A song, a comet, a stance, a cannon. Like a dawn.' }
        ],
        gives: { learn: { bex: ['ironstance'] }, flags: ['c6_ironstance'] } },
      c6_core: { cut: 'hushReveal', bg: 'core', main: true, title: 'The Hush Core',
        actors: { kip: { at: 0.15, enter: 'slide-l' }, oda: { at: 0.38, enter: 'slide-l' }, bex: { at: 0.62, enter: 'slide-r' }, lumo: { at: 0.85, enter: 'slide-r' } },
        lines: [
          { who: 'say', text: 'The Core Chamber. Roots fill the walls like a huge heart.' },
          { who: 'say', text: 'The Hush Core turns. Its voice is soft and very sad.' },
          { who: 'say', text: '"All air is mine. Mine is safe. Sharing is not safe."' },
          { who: 'lumo', pose: 'sad', text: 'It is scared. Old Orla said it never learned to share.' },
          { who: 'oda', pose: 'flat', text: 'Then we show it. Roots first. All four at once.' },
          { who: 'kip', pose: 'smile', text: 'Ice and wind together, Lumo. Like on the salt sea.' },
          { who: 'lumo', pose: 'smile', text: 'Ice Gale. Then I sing. Keep it busy till then.' }
        ] },
      c6_late: { bg: 'core', main: true, title: 'Late',
        actors: { kip: { at: 0.15, enter: 'fade' }, oda: { at: 0.38, enter: 'fade', from: 7 }, bex: { at: 0.62, enter: 'fade', from: 6 },
          rook: { at: 0.85, enter: 'slide-r', from: 2 } },
        lines: [
          { who: 'say', text: 'The Shell cracks open. The Core rises, two eyes burning.' },
          { who: 'say', text: 'Ding! Old sky-lift doors slide open behind the crew.' },
          { who: 'rook', pose: 'flat', text: 'Noted. I am late.' },
          { who: 'kip', pose: 'open', text: 'Rook-7! You came!' },
          { who: 'rook', pose: 'flat', text: 'The sleepers are home. So I rode the sky-lift up.' },
          { who: 'rook', pose: 'smile', text: 'Knock knock. Who is there? Rook-7. Here to help.' },
          { who: 'bex', pose: 'smile', text: 'That joke is awful. Welcome back, metal friend.' },
          { who: 'oda', pose: 'smile', text: 'Five of us again. Now we can do this.' },
          { who: 'say', text: 'Rook-7 joins the crew! Break the Eyes to stop the beam.' }
        ] },
      c6_form3: { bg: 'core', main: true, title: 'The Heart',
        actors: { lumo: { at: 0.5, enter: 'fade' }, rook: { at: 0.85, enter: 'fade', from: 3 }, oda: { at: 0.15, enter: 'fade', from: 4 },
          kip: { at: 0.15, enter: 'fade', from: 5 } },
        lines: [
          { who: 'say', text: 'The Eyes close. The Core shrinks to a small, bright Heart.' },
          { who: 'say', text: '"Please stop. I only wanted to keep the air safe."' },
          { who: 'lumo', pose: 'open', text: 'Now. Everyone, guard me. I will sing.' },
          { who: 'rook', pose: 'flat', text: 'And I have this. My old caretaker key.' },
          { who: 'oda', pose: 'smile', text: 'And the seed. Proof that shared air grows.' },
          { who: 'kip', pose: 'flat', text: 'Plain hits barely reach it. Use your best moves!' }
        ] },
      c6_calm: { cut: 'gardenEnding', bg: 'core', main: true, title: 'Quiet',
        actors: { lumo: { at: 0.5, enter: 'fade', to: 3 }, rook: { at: 0.5, enter: 'fade', from: 4, to: 5 }, oda: { at: 0.5, enter: 'fade', from: 6, to: 7 },
          kip: { at: 0.2, enter: 'slide-l', from: 9 }, c6_gardener: { at: 0.75, enter: 'fade', from: 12 } },
        lines: [
          { who: 'say', text: 'The Heart goes still. It does not break. It listens.' },
          { who: 'lumo', pose: 'smile', text: 'Old Orla, this is your song. And now, my verse.' },
          { who: 'say', text: 'Music curls like vines into the Heart. Soft, then softer.' },
          { who: 'lumo', pose: 'smile', text: '"Air is a gift. A gift is for sharing."' },
          { who: 'rook', pose: 'flat', text: 'My key. Once it meant stop. Now it means listen.' },
          { who: 'say', text: 'Rook-7 opens its chest panel. A small key glows gold.' },
          { who: 'oda', pose: 'smile', text: 'And this is the first seed. Watch it grow.' },
          { who: 'say', text: 'Oda sets the seed in the roots. A green leaf opens.' },
          { who: 'say', text: '"Shared air... grows?"' },
          { who: 'kip', pose: 'smile', text: 'It does. You can be a gardener, not a guard.' },
          { who: 'say', text: 'The roots let go of the water. Far below, wells fill.' },
          { who: 'say', text: 'The Hush is quiet now. It names itself the Gardener.' },
          { who: 'c6_gardener', pose: 'smile', text: 'Thank you. Take this seed. Plant it where you live.' }
        ],
        gives: { items: ['c6_gardenseed'], flags: ['ch6done'] } },
      c6_wrestle: { bg: 'dock', title: 'Arm-wrestle',
        actors: { bex: { at: 0.25, enter: 'slide-l' }, rook: { at: 0.75, enter: 'slide-r' }, kip: { at: 0.5, enter: 'bounce', from: 3 } },
        lines: [
          { who: 'say', text: 'Back at the Drift Dock. A crate becomes a table.' },
          { who: 'bex', pose: 'smile', text: 'Rook-7. Arm-wrestle. Right now. Loser carries the bags.' },
          { who: 'rook', pose: 'flat', text: 'Noted. I must warn you. My arm is a cannon.' },
          { who: 'kip', pose: 'smile', text: 'Three, two, one... go!' },
          { who: 'say', text: 'Bex pushes and pushes. Rook-7 does not move. At all.' },
          { who: 'bex', pose: 'open', text: 'How are you so strong?!' },
          { who: 'rook', pose: 'smile', text: 'Also, my feet are bolted to the floor. That was a joke.' },
          { who: 'bex', pose: 'smile', text: 'Ha! Fine. I will carry the bags.' }
        ] },
      c6_end_kip: { bg: 'pump', title: 'Kip',
        actors: { kip: { at: 0.3, enter: 'fade' }, joss: { at: 0.7, enter: 'slide-r', from: 1 }, c6_rosa: { at: 0.5, enter: 'bounce', from: 3 } },
        lines: [
          { who: 'say', text: 'Ember Dome, one month later. The big pump turns again.' },
          { who: 'joss', pose: 'smile', text: 'Hand me the wrench, son. No, the big one.' },
          { who: 'kip', pose: 'smile', text: 'Dad, I fixed this pump twice already.' },
          { who: 'c6_rosa', pose: 'smile', text: 'Two of you now. The wind farm is in trouble.' },
          { who: 'say', text: 'On the bench: two pairs of goggles, side by side.' }
        ] },
      c6_end_oda: { bg: 'garden', title: 'Oda',
        actors: { oda: { at: 0.35, enter: 'fade' }, c6_hal: { at: 0.72, enter: 'slide-r', from: 1 } },
        lines: [
          { who: 'say', text: 'The Ember Dome garden. Dry ground, and one small hole.' },
          { who: 'c6_hal', pose: 'smile', text: 'I found you in the leaves. Now you plant them.' },
          { who: 'oda', pose: 'smile', text: 'The Gardener sent this seed. It wants to share.' },
          { who: 'say', text: 'A green reed pokes up in a dry town.' },
          { who: 'oda', pose: 'smile', text: 'Air for everyone. Nobody left behind.' }
        ] },
      c6_end_bex: { bg: 'wagon', title: 'Bex',
        actors: { bex: { at: 0.35, enter: 'fade' }, mara: { at: 0.72, enter: 'slide-r', from: 1 } },
        lines: [
          { who: 'say', text: 'Wind Road. The Red Kite rolls out, full of seedlings.' },
          { who: 'mara', pose: 'smile', text: 'Captain Bex. It has a nice ring to it.' },
          { who: 'bex', pose: 'smile', text: 'Family helps. So we help every dome.' },
          { who: 'say', text: 'Little green pots wave from every wagon.' }
        ] },
      c6_end_lumo: { bg: 'drift', title: 'Lumo',
        actors: { lumo: { at: 0.3, enter: 'fade' }, c6_gardener: { at: 0.72, enter: 'fade', from: 1 } },
        lines: [
          { who: 'say', text: 'The Drift. Lumo comes up every week, with books.' },
          { who: 'lumo', pose: 'smile', text: 'Today: sharing. You give some, and you keep some.' },
          { who: 'c6_gardener', pose: 'smile', text: 'Like air. Like songs.' },
          { who: 'lumo', pose: 'smile', text: 'Yes. Exactly like songs.' },
          { who: 'say', text: 'Lumo writes the last verse. He signs it: for Old Orla.' }
        ] },
      c6_end_rook: { bg: 'garden', title: 'Rook-7',
        actors: { rook: { at: 0.35, enter: 'fade' }, kip: { at: 0.72, enter: 'slide-r', from: 2 } },
        lines: [
          { who: 'say', text: 'The Ember Dome garden. Rook-7 waters the reeds each dawn.' },
          { who: 'rook', pose: 'flat', text: 'My new job: I look after these people. And plants.' },
          { who: 'kip', pose: 'smile', text: 'Nice hat, Rook.' },
          { who: 'rook', pose: 'smile', text: 'It is a flower pot. Noted: hats are fun.' },
          { who: 'say', text: 'The End. Thank you for playing Pip Star Crew!' }
        ] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
