// Pip Star Crew data: chapter 4 story scenes, Buried Lab (Kip's and Rook-7's chapter). Owner: story job.
// Words: under 12 words a bubble, kid-safe. who: a hero, a person (ch4/people.js) or 'say' (a caption).
// Starts where ch3 ends (the Salt Wyrm falls; Lumo tells the truth about Old Orla) and ends where ch5 begins
// (Rook-7 is still in the party; he stays behind at the start of ch5). Story fixes applied: REVIEW E6 (the end
// scene says why the moon is next), E9 (Joss's job opens after the boss), E12 (the funny scene: Rook's first joke),
// F2 (Old Orla). STORY.md beats: "boot", "the pod", "I kept him safe", "Dad?"; Bex takes a hit for Rook (c4_doors);
// Oda fixes Rook's arm (Safe Haven); Kip + Rook learn Rust Breaker.
// c4_doors plays after the hold-out fight (bosses/hushwarden.js survive.after). c4_console is a route-map event
// with a fixed choice: the wrong pick and "walk away" give nothing, so the event can play again.
(function (root) {
  'use strict';
  var T = {
    file: 'scenes/ch4.js',
    scenes: {
      c4_intro: { bg: 'c4_shore', main: true, title: 'Chapter 4: Buried Lab',
        actors: { kip: { at: 0.18, enter: 'slide-l' }, oda: { at: 0.4, enter: 'slide-l' }, bex: { at: 0.62, enter: 'slide-r' }, lumo: { at: 0.84, enter: 'slide-r' } },
        lines: [
          { who: 'say', text: 'The skiff bumps onto the far salt shore.' },
          { who: 'lumo', pose: 'flat', text: 'The map mark is here. Under this sand.' },
          { who: 'bex', pose: 'smile', text: 'A dig camp! Somebody beat us to it.' },
          { who: 'kip', pose: 'sad', text: 'Dad came this way. Four years ago.' },
          { who: 'oda', pose: 'smile', text: 'Then we follow his steps. Together.' }
        ] },
      c4_door: { bg: 'c4_labdoor', main: true, title: 'The lab door',
        actors: { lumo: { at: 0.3, enter: 'fade' }, kip: { at: 0.7, enter: 'slide-r' } },
        lines: [
          { who: 'say', text: 'A round steel door, half in the sand.' },
          { who: 'lumo', pose: 'open', text: 'Old machine words. "Caretaker Lab. Kept by Unit Seven."' },
          { who: 'kip', pose: 'open', text: 'Look! A J, scratched by the handle.' },
          { who: 'kip', pose: 'flat', text: 'Dad signs his maps like that.' },
          { who: 'lumo', pose: 'smile', text: 'Then he went in. So do we.' }
        ] },
      c4_boot: { bg: 'c4_bay', main: true, title: 'Boot',
        actors: { rook: { at: 0.72, enter: 'fade' }, kip: { at: 0.25, enter: 'slide-l' }, oda: { at: 0.45, enter: 'slide-l', from: 3 } },
        lines: [
          { who: 'say', text: 'A dusty robot sits in the dark. Very still.' },
          { who: 'kip', pose: 'flat', text: 'Hello? I am looking for my dad. Joss.' },
          { who: 'say', text: 'Click. One eye lights up, soft blue.' },
          { who: 'rook', pose: 'flat', text: 'Joss. Surveyor. Brown goggles. He is here.' },
          { who: 'oda', pose: 'open', text: 'You know him? Is he all right?' },
          { who: 'rook', pose: 'flat', text: 'I am Rook-7. Follow me. Please.' },
          { who: 'say', text: 'Rook-7 joins the crew!' }
        ],
        gives: { join: ['rook'], flags: ['c4_rookjoin'] } },
      c4_pod: { bg: 'c4_pods', main: true, title: 'The pod',
        actors: { kip: { at: 0.3, enter: 'slide-l' }, rook: { at: 0.7, enter: 'slide-r' }, bex: { at: 0.88, enter: 'fade', from: 6 } },
        lines: [
          { who: 'say', text: 'Rows of glass pods. Frost on every one.' },
          { who: 'say', text: 'In one pod, a sleeping face. Kip knows it.' },
          { who: 'kip', pose: 'sad', text: 'Dad...' },
          { who: 'rook', pose: 'sad', text: 'He was lost and cold. I kept him safe.' },
          { who: 'rook', pose: 'sad', text: 'But I cannot wake him. The roots hold the lock.' },
          { who: 'say', text: 'Boom. Something huge pounds on the hall doors.' },
          { who: 'bex', pose: 'flat', text: 'Big roots! Coming through!' },
          { who: 'rook', pose: 'flat', text: 'The doors need four rounds to seal. Hold on.' }
        ] },
      c4_doors: { bg: 'c4_pods', main: true, title: 'Sealed',
        actors: { bex: { at: 0.3, enter: 'fade' }, rook: { at: 0.7, enter: 'fade' } },
        lines: [
          { who: 'say', text: 'Clang! The doors slam shut. The roots pull back.' },
          { who: 'rook', pose: 'flat', text: 'Bex. You stood in front of me. Why?' },
          { who: 'bex', pose: 'smile', text: 'You are crew now. Family helps.' },
          { who: 'rook', pose: 'flat', text: 'Family. Noted. I will keep that word.' }
        ] },
      c4_arm: { bg: 'c4_hall', main: true, title: 'Fixing Rook',
        actors: { oda: { at: 0.25, enter: 'slide-l' }, rook: { at: 0.55, enter: 'fade' }, kip: { at: 0.82, enter: 'slide-r', from: 5 } },
        lines: [
          { who: 'say', text: 'Rook-7 sits still. One arm sparks and droops.' },
          { who: 'oda', pose: 'smile', text: 'Hold still. Wrenches work on robots too.' },
          { who: 'rook', pose: 'open', text: 'My arm moves again. Thank you, Oda.' },
          { who: 'oda', pose: 'flat', text: 'Now you scan, I ward. We keep everyone safe.' },
          { who: 'say', text: 'New combo: Safe Haven. Put Ward and Scan side by side.' },
          { who: 'kip', pose: 'smile', text: 'Rook! Want to hear a joke?' },
          { who: 'rook', pose: 'flat', text: 'Yes. What is a joke?' },
          { who: 'kip', pose: 'smile', text: 'Why did the robot nap? It was tired. Get it?' },
          { who: 'rook', pose: 'flat', text: 'It was... tired. Tires. Wheels. Ha. Ha. Noted.' },
          { who: 'oda', pose: 'smile', text: 'That was terrible. He loved it.' }
        ],
        gives: { book: ['safehaven'] } },
      c4_console: { bg: 'c4_bay', title: 'Old console',
        actors: { rook: { at: 0.3, enter: 'fade' }, lumo: { at: 0.7, enter: 'slide-r' } },
        lines: [
          { who: 'say', text: 'A dusty console blinks. Words crawl across it.' },
          { who: 'lumo', pose: 'open', text: 'It asks: "Two shots. Which fires first?"' },
          { who: 'rook', pose: 'flat', text: 'This is a cannon test. I remember it.' }
        ],
        choice: [
          { label: 'Cannon first', gives: { book: ['cometcannon'] }, say: 'Ding! Cannon first, then Spark: Comet Cannon!' },
          { label: 'Spark first', say: 'Buzz. The console waits. Ask it again later.' },
          { label: 'Walk away', say: 'You leave the console blinking.' }
        ] },
      c4_warden: { bg: 'c4_heart', main: true, title: 'The Hush Warden',
        actors: { kip: { at: 0.2, enter: 'slide-l' }, rook: { at: 0.45, enter: 'slide-l' }, oda: { at: 0.68, enter: 'slide-r' }, lumo: { at: 0.88, enter: 'slide-r' } },
        lines: [
          { who: 'say', text: 'The Root Heart. A giant made of roots and steel.' },
          { who: 'lumo', pose: 'flat', text: 'The Hush Warden. It guards the pod lock.' },
          { who: 'rook', pose: 'flat', text: 'Its Shield Core blocks most hits. Break it first.' },
          { who: 'rook', pose: 'flat', text: 'Kip. Your Snap, then my Overload. Side by side.' },
          { who: 'kip', pose: 'smile', text: 'Shock plus shock. Let us rust that bucket!' },
          { who: 'oda', pose: 'flat', text: 'And when it hums, Safe Haven. Ready?' },
          { who: 'say', text: 'New combo: Rust Breaker. Put Snap and Overload side by side.' }
        ],
        gives: { book: ['rustbreaker'] } },
      c4_dad: { bg: 'c4_pods', main: true, title: 'Dad?',
        actors: { kip: { at: 0.25, enter: 'fade' }, joss: { at: 0.5, enter: 'fade', from: 2 }, rook: { at: 0.75, enter: 'fade' }, lumo: { at: 0.9, enter: 'fade', from: 7 },
          oda: { at: 0.1, enter: 'slide-l', from: 9 } },
        lines: [
          { who: 'say', text: 'The Warden powers down. The roots let go.' },
          { who: 'say', text: 'Hiss. The frosty pod lid slides open.' },
          { who: 'joss', pose: 'flat', text: '...Kip?' },
          { who: 'kip', pose: 'open', text: 'Dad? Dad!' },
          { who: 'joss', pose: 'smile', text: 'You got so tall. You fixed my goggles strap?' },
          { who: 'rook', pose: 'sad', text: 'I could not wake you. I am sorry.' },
          { who: 'joss', pose: 'smile', text: 'You kept me safe, friend. That is plenty.' },
          { who: 'joss', pose: 'open', text: 'I saw the roots go up. Its core is in the sky.' },
          { who: 'lumo', pose: 'flat', text: 'Old Orla wrote this. The Hush only trusts proof.' },
          { who: 'lumo', pose: 'open', text: 'Proof that shared air grows: the first seed. On Brindle.' },
          { who: 'oda', pose: 'smile', text: 'Then we go to the cold moon next.' }
        ],
        gives: { flags: ['ch4done'] } }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
