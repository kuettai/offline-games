// Pip Star Crew data: chapter 5 story scenes, Cold Moon (Oda's chapter). Owner: story job.
// Words: under 12 words a bubble, kid-safe. who: a hero, a person (ch5/people.js) or 'say' (a caption).
// Party (REVIEW D, E7, E8): c5_door sends Rook-7 away with his gear and level kept (gives.away, an engine need) and
// adds the guest Joss, who flies the lab's old shuttle to Brindle. c5_note: Joss flies home with the sleepers and
// the spare seed pods (gives.leave); Oda keeps the first seed; the crew will launch from Brindle Base (ch6).
// Funny scene (RULINGS 12): Joss's bad dad joke in c5_landing. Events: c5_icebridge, c5_garden (the keeper's riddle:
// a wrong pick gives nothing and costs nothing, so the event just asks again).
(function (root) {
  'use strict';
  var T = {
    file: 'scenes/ch5.js',
    scenes: {
      c5_door: { bg: 'podhall', main: true, title: 'Chapter 5: Cold Moon',
        actors: { rook: { at: 0.5, enter: 'fade' }, kip: { at: 0.2, enter: 'slide-l', from: 2 }, oda: { at: 0.8, enter: 'slide-r', from: 4, to: 6 },
          joss: { at: 0.8, enter: 'slide-r', from: 7 } },
        lines: [
          { who: 'say', text: 'The lab shakes. Roots push on the pod hall doors.' },
          { who: 'rook', pose: 'flat', text: 'The roots want the sleepers. I will not allow it.' },
          { who: 'kip', pose: 'open', text: 'Rook, come with us! We need you.' },
          { who: 'rook', pose: 'flat', text: 'I kept these doors once. I will keep them again.' },
          { who: 'oda', pose: 'sad', text: 'Then we come back for you. Promise.' },
          { who: 'rook', pose: 'smile', text: 'Noted. I will hold you to it.' },
          { who: 'oda', pose: 'flat', text: 'The Hush only listens to proof. The first seed is on Brindle.' },
          { who: 'joss', pose: 'smile', text: 'My turn to help. I can fly the old shuttle.' },
          { who: 'kip', pose: 'open', text: 'Dad, you just woke up!' },
          { who: 'joss', pose: 'smile', text: 'Four years of sleep. I am very rested, kiddo.' },
          { who: 'say', text: 'Rook-7 stays to guard the pods. Joss comes along.' },
          { who: 'say', text: 'The shuttle lifts off. One eye light glows by the door.' }
        ],
        gives: { away: ['rook'], guest: ['joss'], flags: ['c5_rookstays'] } },
      c5_landing: { bg: 'moon', main: true, title: 'Brindle sky',
        actors: { joss: { at: 0.25, enter: 'slide-l' }, kip: { at: 0.5, enter: 'slide-l' }, oda: { at: 0.75, enter: 'slide-r', to: 5 },
          lumo: { at: 0.75, enter: 'slide-r', from: 6 } },
        lines: [
          { who: 'say', text: 'Brindle, the cold moon. Two tiny suns. White ice everywhere.' },
          { who: 'oda', pose: 'open', text: 'My wrist feels warm. The leaf mark is glowing.' },
          { who: 'joss', pose: 'flat', text: 'The seed vault is past the Ice Vents.' },
          { who: 'joss', pose: 'smile', text: 'Why is the moon never hungry? It is always full!' },
          { who: 'kip', pose: 'flat', text: 'Dad. Four years, and you kept that joke.' },
          { who: 'oda', pose: 'smile', text: 'I liked it. A little.' },
          { who: 'lumo', pose: 'smile', text: 'Brindle Base is just ahead. Warm socks, I hope.' }
        ] },
      c5_drill: { bg: 'drillshed', main: true, title: 'The old drill',
        actors: { bex: { at: 0.3, enter: 'slide-l' }, kip: { at: 0.7, enter: 'slide-r' } },
        lines: [
          { who: 'say', text: 'Thick ice blocks the road. A dusty shed sits nearby.' },
          { who: 'kip', pose: 'open', text: 'A cart with a giant drill! It just needs a push.' },
          { who: 'bex', pose: 'smile', text: 'Push? I can do push.' },
          { who: 'say', text: 'Bex shoves. The engine coughs, then roars to life.' },
          { who: 'kip', pose: 'smile', text: 'I drive! I fixed wind turbines, how hard is this?' },
          { who: 'say', text: 'Very hard. But the ice road opens.' },
          { who: 'say', text: 'Got the Drill Cart! It cuts paths through the ice.' }
        ],
        gives: { items: ['c5_drillcart'], flags: ['c5_drill'] } },
      c5_doorknows: { bg: 'vaultdoor', main: true, title: 'The door knows me',
        actors: { oda: { at: 0.5, enter: 'fade' }, joss: { at: 0.2, enter: 'slide-l', from: 2 }, lumo: { at: 0.8, enter: 'slide-r', from: 4 } },
        lines: [
          { who: 'say', text: 'A great round door, deep in the ice. No handle.' },
          { who: 'oda', pose: 'open', text: 'There is a leaf on the door. Like my mark.' },
          { who: 'say', text: 'Oda lifts her wrist. Green light runs round the door.' },
          { who: 'joss', pose: 'open', text: 'It opens for you. Only for you.' },
          { who: 'lumo', pose: 'flat', text: 'The vents below are frozen. The roots got in.' },
          { who: 'oda', pose: 'smile', text: 'The door knows me. So I go first.' }
        ],
        gives: { flags: ['c5_vaultopen'] } },
      c5_titan: { cut: 'titanReveal', bg: 'vents', main: true, title: 'The Frost Titan',
        actors: { kip: { at: 0.2, enter: 'slide-l' }, lumo: { at: 0.45, enter: 'slide-l' }, bex: { at: 0.7, enter: 'slide-r' }, oda: { at: 0.88, enter: 'slide-r' } },
        lines: [
          { who: 'say', text: 'A giant of ice stands up. A root glows in its chest.' },
          { who: 'oda', pose: 'open', text: 'Its heart is ice. The roots froze it.' },
          { who: 'lumo', pose: 'flat', text: 'Frost does nothing to its body. Spark does a lot.' },
          { who: 'kip', pose: 'smile', text: 'Then we three go in a row. Frost, Spark, Charge!' },
          { who: 'bex', pose: 'smile', text: 'Lumo goes first, so the spark leads. Got it.' },
          { who: 'lumo', pose: 'flat', text: 'Break a fist first. Then the heart is open.' },
          { who: 'say', text: 'New combo: Star Fall. Put Frost, Spark and Charge in a row.' }
        ],
        gives: { book: ['starfall'] } },
      c5_note: { bg: 'vault', main: true, title: "The keeper's note",
        actors: { oda: { at: 0.5, enter: 'fade' }, joss: { at: 0.2, enter: 'slide-l', from: 6 }, kip: { at: 0.8, enter: 'slide-r', from: 9 } },
        lines: [
          { who: 'say', text: 'The Titan kneels, calm. The ice melts into soft rain.' },
          { who: 'say', text: 'Inside the vault, one green seed glows. A note lies beside it.' },
          { who: 'oda', pose: 'open', text: 'It says: to the child in the leaves.' },
          { who: 'oda', pose: 'sad', text: 'The keeper left me in the gardens. So someone could open this.' },
          { who: 'oda', pose: 'smile', text: 'I am a seed keeper. I will carry the first seed.' },
          { who: 'say', text: 'Got the First Seed! Oda keeps it safe.' },
          { who: 'joss', pose: 'smile', text: 'I will fly the spare pods home. And the sleepers.' },
          { who: 'joss', pose: 'flat', text: 'Rook and I will wake them, one by one.' },
          { who: 'kip', pose: 'sad', text: 'Bye, Dad. Keep the bad jokes for later.' },
          { who: 'kip', pose: 'smile', text: 'Brindle Base has a launch tower. Next stop, the Drift!' },
          { who: 'say', text: 'The shuttle flies home. The crew looks up at the Drift.' }
        ],
        gives: { items: ['c5_firstseed'], leave: ['joss'], flags: ['ch5done'] } },
      c5_twogoggles: { bg: 'stars', title: 'Two pairs of goggles',
        actors: { joss: { at: 0.3, enter: 'fade' }, kip: { at: 0.7, enter: 'slide-r' } },
        lines: [
          { who: 'say', text: 'An old box with a surveyor mark. Joss smiles.' },
          { who: 'joss', pose: 'smile', text: 'My old cache! I left it here years ago.' },
          { who: 'kip', pose: 'sad', text: 'I wore your goggles strap the whole time.' },
          { who: 'joss', pose: 'smile', text: 'I see that. It looks better on you.' },
          { who: 'say', text: 'Inside: gel, gold and a spare pair of goggles.' }
        ],
        gives: { items: ['c5_thawgel', 'c5_thawgel'], gold: 250, flags: ['c5_goggles'] } },
      c5_stars: { bg: 'stars', title: 'Falling stars',
        actors: { kip: { at: 0.2, enter: 'slide-l' }, lumo: { at: 0.5, enter: 'fade' }, bex: { at: 0.8, enter: 'slide-r' } },
        lines: [
          { who: 'say', text: 'Night on the ridge. Stars fall in long bright lines.' },
          { who: 'lumo', pose: 'smile', text: 'Cold, then light, then a big push. Like a star.' },
          { who: 'kip', pose: 'open', text: 'My Frost, your Spark, Bex charges in. All three!' },
          { who: 'bex', pose: 'smile', text: 'Star Fall. I like the sound of that.' },
          { who: 'say', text: 'New combo: Star Fall. Put Frost, Spark and Charge in a row.' }
        ],
        gives: { book: ['starfall'] } },
      c5_icebridge: { bg: 'moon', title: 'Ice bridge',
        actors: { bex: { at: 0.3, enter: 'fade' }, joss: { at: 0.7, enter: 'slide-r' } },
        lines: [
          { who: 'say', text: 'A thin ice bridge. A crate sits in the middle.' },
          { who: 'joss', pose: 'flat', text: 'The ice is thin. We may slip and bump.' }
        ],
        choice: [
          { label: 'Crawl out to the crate (-10% HP)', cost: { hp: 10 }, gives: { items: ['c5_thawgel', 'c5_crystal'], gold: 150 }, say: 'Bump! But you got the crate.' },
          { label: 'Walk round', say: 'You walk round the bridge.' }
        ] },
      c5_garden: { bg: 'vault', title: "The keeper's garden",
        actors: { oda: { at: 0.5, enter: 'fade' }, c5_vault: { at: 0.85, enter: 'fade' } },
        lines: [
          { who: 'say', text: 'A frozen garden. A soft voice comes from the leaves.' },
          { who: 'c5_vault', pose: 'flat', text: 'Keeper child. What is a seed for?' }
        ],
        choice: [
          { label: 'Keep it locked away', say: 'The leaves rustle. The voice waits. Ask again?' },
          { label: 'Share it with everyone', gives: { items: ['c5_sunleaf', 'c5_sunleaf', 'c5_sunleaf'], flags: ['c5_garden'] }, say: 'The garden wakes! Three warm Sunleaves drop.' },
          { label: 'Keep it for us', say: 'The leaves rustle. The voice waits. Ask again?' }
        ] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
