// Our own pixel pictures for Nonogram. APPEND ONLY: a code like N10-0007 is the
// 7th 10 x 10 picture here, so never reorder, change or remove one; add new ones
// at the end of their size. Each row is a string: '.' is empty, a letter is a
// filled cell in that colour (Nonogram.PALETTE). Every picture is checked by
// tests/logic-nonogram.test.js: line logic alone must solve it (one answer).
// Colours: k ink, s grey, l light grey, w white, r red, p pink, o orange, y yellow,
// n brown, t tan, g green, d dark green, c sky, b blue, v purple, m dark brown.
(function (root) {
  'use strict';
  var N = typeof module === 'object' && module.exports ? require('./nonogram.js') : root.Nonogram;

  N.addPictures(5, [
    ['Arrow', ['..k..', '.kkk.', 'k.k.k', '..k..', '..k..']],
    ['Mug', ['bbb..', 'bbbbb', 'bbb.b', 'bbbbb', 'bbb..']],
    ['House', ['..r..', '.rrr.', 'rrrrr', '.nnn.', '.n.n.']],
    ['Tree', ['..g..', '.ggg.', 'ggggg', '..n..', '..n..']],
    ['Fish', ['.....', '.bb.b', 'bbbbb', '.bb.b', '.....']],
    ['Mushroom', ['.rrr.', 'rwrwr', 'rrrrr', '.ttt.', '.ttt.']],
    ['Plus', ['..g..', '..g..', 'ggggg', '..g..', '..g..']],
    ['Moon', ['..yyy', '.yy..', '.yy..', '.yy..', '..yyy']],
    ['Star', ['..y..', 'yyyyy', '.yyy.', '.y.y.', 'y...y']],
    ['Cat', ['s...s', 'ss.ss', 'sssss', 's.s.s', '.sss.']],
    ['Bell', ['..y..', '.yyy.', '.yyy.', 'yyyyy', '..o..']],
    ['Umbrella', ['.bbb.', 'bbbbb', '..k..', '..k..', '.kk..']],
    ['Note', ['...kk', '...k.', '...k.', '.kkk.', '.kkk.']],
    ['Apple', ['...g.', '.rgr.', 'rrrrr', 'rrrrr', '.r.r.']],
    ['Smile', ['.yyy.', 'y.y.y', 'yyyyy', 'y...y', '.yyy.']],
    ['Ghost', ['.lll.', 'l.l.l', 'lllll', 'lllll', 'l.l.l']],
    ['Boat', ['...r.', '..rr.', '.rrr.', 'nnnnn', '.nnn.']],
    ['Sun', ['y.y.y', '.yyy.', 'yyyyy', '.yyy.', 'y.y.y']],
    ['Diamond', ['..b..', '.bbb.', 'bbbbb', '.bbb.', '..b..']],
    ['Key', ['yy...', 'yyyyy', 'yy.y.', '.....', '.....']]
  ]);

  N.addPictures(10, [
    ['Cat', ['ss.......s', 'ss......ss', 'sss....sss', 'ssssssssss', 'ss.ssss.ss', 'ss.ssss.ss', 'ssssppssss', 'sssskkssss', '.ssssssss.', '..ssssss..']],
    ['Heart', ['.rr....rr.', 'rrrr..rrrr', 'rrrrrrrrrr', 'rrrrrrrrrr', 'rrrrrrrrrr', '.rrrrrrrr.', '..rrrrrr..', '...rrrr...', '....rr....', '..........']],
    ['Apple', ['.....n....', '....ngg...', '..rrnrrr..', '.rrrrrrrr.', 'rwrrrrrrrr', 'rwrrrrrrrr', 'rrrrrrrrrr', 'rrrrrrrrrr', '.rrrrrrrr.', '..rr..rr..']],
    ['Fish', ['..........', '....bbb...', '..bbbbbb.b', '.bbbbbbbbb', 'bb.bbbbbbb', 'bbbbbbbbbb', '.bbbbbbbbb', '..bbbbbb.b', '....bbb...', '..........']],
    ['House', ['....rr....', '...rrrr...', '..rrrrrr..', '.rrrrrrrr.', 'rrrrrrrrrr', '.tttttttt.', '.t..tt..t.', '.t..tt..t.', '.tttnnttt.', '.tttnnttt.']],
    ['Tree', ['....gg....', '...gggg...', '..gggggg..', '...gggg...', '..gggggg..', '.gggggggg.', 'gggggggggg', '....nn....', '....nn....', '...nnnn...']],
    ['Mushroom', ['...rrrr...', '.rrwwrrrr.', 'rrrwwrrwwr', 'rrrrrrrwwr', 'rrrrrrrrrr', '...tttt...', '...tttt...', '...tttt...', '..tttttt..', '..........']],
    ['Umbrella', ['....kk....', '..bbbbbb..', '.bbbbbbbb.', 'bbbbbbbbbb', 'bb.bkkb.bb', '....kk....', '....kk....', '....kk....', '.k..kk....', '.kkkk.....']],
    ['Star', ['....yy....', '.....y....', '...yyyy...', 'yyyyyyyyyy', '.yyyyyyyy.', '..yyyyyy..', '..yyyyyy..', '.yyy..yyy.', '.yy....yy.', 'y........y']],
    ['Moon', ['...yyyy...', '.yyyy.....', '.yyy......', 'yyy.......', 'yyy.......', 'yyy.......', 'yyy.......', '.yyy......', '..yyyy....', '....yyy...']],
    ['Sun', ['....yy....', '.y......y.', '...oooo...', '..oooooo..', 'yyooooooyy', 'yyooooooyy', '..oooooo..', '...oooo...', '.y......y.', '....yy....']],
    ['Coffee', ['...c.c....', '....c.c...', '...c.c....', 'nnnnnnn...', 'nnnnnnnnn.', 'nnnnnnn..n', 'nnnnnnn..n', 'nnnnnnnnn.', '.nnnnn....', 'kkkkkkkk..']],
    ['Key', ['..........', '..........', '.yyy......', 'yy.yy.....', 'y...yyyyyy', 'yy.yy..y.y', '.yyy...y.y', '..........', '..........', '..........']],
    ['Bell', ['....yy....', '...yyyy...', '..yyyyyy..', '..yyyyyy..', '..yyyyyy..', '.yyyyyyyy.', '.yyyyyyyy.', 'yyyyyyyyyy', '....oo....', '..........']],
    ['Rocket', ['....rr....', '...llll...', '...lccl...', '...lccl...', '...llll...', '..rllllr..', '.rrllllrr.', '.r.llll.r.', '....oo....', '...o..o...']],
    ['Sailboat', ['....kr....', '....k.....', '...lk.....', '..llkl....', '.lllkll...', 'llllklll..', '....k.....', 'nnnnnnnnnn', '.nnnnnnnn.', '..cccccc..']],
    ['Ghost', ['...llll...', '.lllllll..', '.llllllll.', '.ll.ll.ll.', '.llllllll.', '.llllllll.', '.lll..lll.', '.llllllll.', '.llllllll.', '.l..ll..l.']],
    ['Snowman', ['...kkkk...', '...kkkk...', '..kkkkkk..', '...llll...', '...llol...', '...llll...', '..llllll..', '.llllllll.', '.lllrllll.', '..llllll..']],
    ['Cherries', ['.....ggg..', '.....n....', '...nn.n...', '...n...n..', '..n....n..', '.rrr.rrrr.', 'rrrr.rwrr.', 'rwrr.rrrr.', '.rr...rr..', '..........']],
    ['Ice cream', ['...pppp...', '..pppppp..', '.pppppppp.', '.pppppppp.', '..tttttt..', '..tttttt..', '...tttt...', '...tttt...', '....tt....', '....tt....']],
    ['Carrot', ['...g..g...', '....gg....', '...oooo...', '...oooo...', '...oooo...', '....ooo...', '....oo....', '....oo....', '.....o....', '.....o....']],
    ['Banana', ['..........', '........n.', '........yy', '........yy', '.......yyy', '......yyyy', '....yyyyy.', '.yyyyyyy..', 'yyyyyyy...', '..yyy.....']],
    ['Duck', ['..........', '...yyy....', '..yy.yy...', '..yyyyoo..', '...yyy....', 'y..yyyy...', 'yyyyyyyyy.', 'yyyyyyyyy.', '.yyyyyyy..', '..........']],
    ['Bird', ['..........', '.....bbb..', '....bb.boo', 'b..bbbbb..', 'bbbbbbbb..', '.bbbbbbb..', '..bbbbb...', '....o.o...', '....o.o...', '..........']],
    ['Turtle', ['..........', '..........', '...dddd...', '..dddddd.g', '.dddddddgg', '.ddddddd..', '.g.g..g.g.', '.g.g..g.g.', '..........', '..........']],
    ['Snail', ['..........', '.k...k....', '..k.k.....', '..ttt.nnn.', '..tttnnnnn', '..ttnn..nn', '..ttnn.nnn', '..tttnnnn.', 'tttttttttt', '..........']],
    ['Butterfly', ['vv......vv', 'vvv.kk.vvv', 'vvvvkkvvvv', 'vvvvkkvvvv', '.vvvkkvvv.', '..vvkkvv..', '.vvvkkvvv.', 'vvvvkkvvvv', 'vvv.kk.vvv', '.v......v.']],
    ['Flower', ['...pppp...', '..pp..pp..', '..p.yy.p..', '..pp..pp..', '...pppp...', '....gg....', '.gg.gg....', '..gggg.gg.', '....gggg..', '....gg....']],
    ['Leaf', ['.....ddddd', '....dddddd', '...ddddddd', '..dddd.ddd', '.dddd.dddd', '.ddd.dddd.', 'ddd.dddd..', 'dd.dddd...', '.n........', 'n.........']],
    ['Car', ['..........', '...rrrr...', '..rc..cr..', '.rrccccrr.', 'rrrrrrrrrr', 'rrrrrrrrrr', 'rrrrrrrrrr', '.kk....kk.', '.kk....kk.', '..........']],
    ['Teapot', ['....kk....', '...llll...', '..llllll..', 'l.llllll..', 'llllllll.l', '.lllllllll', '..llllll.l', '..llllll..', '...llll...', '..kkkkkk..']],
    ['Robot', ['....kk....', '..ssssss..', '..s.ss.s..', '..ssssss..', '..srrrrs..', '...ssss...', 'ssssssssss', 's.ssssss.s', '..ss..ss..', '..ss..ss..']],
    ['Smile', ['..yyyyyy..', '.yyyyyyyy.', 'yy..yy..yy', 'yy..yy..yy', 'yyyyyyyyyy', 'yyyyyyyyyy', 'y.yyyyyy.y', 'yy......yy', '.yyy..yyy.', '..yyyyyy..']],
    ['Light bulb', ['...yyyy...', '..yyyyyy..', '.yyyyyyyy.', '.yyyyyyyy.', '.yyyyyyyy.', '..yyyyyy..', '...yyyy...', '...ssss...', '...ssss...', '....ss....']],
    ['Pencil', ['...pppp...', '...pppp...', '...ssss...', '...yyyy...', '...yoyy...', '...yyyy...', '...yyyy...', '...tttt...', '....tt....', '....kk....']],
    ['Envelope', ['..........', 'llllllllll', 'l.llllll.l', 'll.llll.ll', 'lll.ll.lll', 'llll..llll', 'llllllllll', 'llllllllll', '..........', '..........']],
    ['Clock', ['..kkkkkk..', '.kllllllk.', 'kllll.lllk', 'kllll.lllk', 'kllll.lllk', 'kllll...lk', 'kllllllllk', 'kllllllllk', '.kllllllk.', '..kkkkkk..']],
    ['Crown', ['..........', 'y...yy...y', 'yy..yy..yy', 'yyy.yy.yyy', 'yyyyyyyyyy', 'yryyyyyryy', 'yyyyyyyyyy', 'yyyyyyyyyy', '..........', '..........']],
    ['Pear', ['.....n....', '....n.....', '...ggg....', '...ggg....', '..gggg....', '..ggggg...', '.gggggggg.', '.gggggggg.', '.gggggggg.', '..gggggg..']],
    ['Cactus', ['....gg....', '....gg....', 'g...gg....', 'gg..gg..g.', '.g..gg.gg.', '.ggggg.g..', '....gggg..', '....gg....', '..oooooo..', '...oooo...']]
  ]);

  N.addPictures(15, [
    ['Owl', [
      '..n.........n..', '..nn.......nn..', '..nnnnnnnnnnn..', '.nnnnnnnnnnnnn.', '.nn...nnn...nn.',
      '.nn...nnn...nn.', '.nn...nnn...nn.', '.nnnnnnonnnnnn.', '.nnnnntttnnnnn.', '.nnnnttttttnnn.',
      '.nnntttttttnnn.', '.nnntttttttnnn.', '..nnntttttnnn..', '...nnnnnnnnn...', '....o..o..o....']],
    ['Cat', [
      's.............s', 'ss...........ss', 'sss.........sss', 'ssss.......ssss', 'sssssssssssssss',
      'sssssssssssssss', 'sss..sssss..sss', 'sss..sssss..sss', 'sssssssssssssss', 'ssssssspsssssss',
      'k.sssskkksssk.k', '.ksssssssssssk.', '..sssssssssss..', '...sssssssss...', '....sssssss....']],
    ['Pine tree', [
      '.......y.......', '......ddd......', '.....ddddd.....', '....ddddddd....', '......ddd......',
      '.....ddddd.....', '....ddddddd....', '...ddddddddd...', '.....ddddd.....', '...ddddddddd...',
      '..ddddddddddd..', '.ddddddddddddd.', '......nnn......', '......nnn......', '....nnnnnnn....']],
    ['House', [
      '.......r.......', '......rrr...kk.', '.....rrrrr..kk.', '....rrrrrrr.kk.', '...rrrrrrrrrkk.',
      '..rrrrrrrrrrrr.', '.rrrrrrrrrrrrrr', '..ttttttttttt..', '..t..tttttt..t.', '..t..tt..tt..t.',
      '..ttttt..ttttt.', '..ttttt.nttttt.', '..tttttnntttt..', '..tttttnntttt..', 'ggggggggggggggg']],
    ['Teapot', [
      '.......k.......', '......kkk......', '....lllllll....', '...lllllllll...', '.l.lllllllll...',
      'll.lllllllll.l.', 'lllbbbbbbbbbll.', '.llllllllllll.l', '..lllllllllll.l', '...lllllllll.l.',
      '...llllllllll..', '....lllllll....', '.....lllll.....', '...kkkkkkkkk...', '...............']],
    ['Rocket', [
      '.......r.......', '......rrr......', '.....lllll.....', '.....lllll.....', '.....llcll.....',
      '.....lcccl.....', '.....llcll.....', '.....lllll.....', '.....lllll.....', '....rlllllr....',
      '...rrlllllrr...', '..rrrlllllrrr..', '..rr..ooo..rr..', '......ooo......', '.....o.o.o.....']],
    ['Flower', [
      '.....ppppp.....', '...ppppppppp...', '..pppp...pppp..', '..ppp.yyy.ppp..', '..ppp.yyy.ppp..',
      '..pppp...pppp..', '...ppppppppp...', '.....ppppp.....', '.......g.......', '.ggg...g...ggg.',
      '..ggg..g..ggg..', '...ggggggggg...', '.......g.......', '.......g.......', '.....nnnnn.....']],
    ['Butterfly', [
      '.vvv.......vvv.', 'vvvvv.....vvvvv', 'vvvvvv.k.vvvvvv', 'vv..vvvkvvv..vv', 'vv..vvvkvvv..vv',
      'vvvvvvvkvvvvvvv', '.vvvvvvkvvvvvv.', '...vvvvkvvvv...', '..vvvvvkvvvvv..', '.vvv..vkv..vvv.',
      '.vvv..vkv..vvv.', '.vvvvvvkvvvvvv.', '..vvvv.k.vvvv..', '...vv.....vv...', '...............']],
    ['Fish', [
      '...............', '......bbbb.....', '....bbbbbbbb...', '...bbbbbbbbbb.b', '..bb.bbbbbbbbbb',
      '.bbbbbbbbbbbbbb', 'bbbbbbbbbbbbbbb', 'oobbbbbbbbbbbbb', '.bbbbbbbbbbbbbb', '..bbbbbbbbbbbbb',
      '...bbbbbbbbbb.b', '....bbbbbbbb...', '......bbbb.....', '...............', '...............']],
    ['Mushroom', [
      '.....rrrrr.....', '...rrrrrrrrr...', '..rrrwwrrrrrr..', '.rrrrwwrrrwwrr.', '.rrrrrrrrrwwrr.',
      'rrwwrrrrrrrrrrr', 'rrwwrrrrrrrwwrr', 'rrrrrrrrrrrwwrr', '.rrrrrrrrrrrrr.', '.....ttttt.....',
      '.....ttttt.....', '.....ttttt.....', '.....ttttt.....', '....ttttttt....', 'ggggggggggggggg']],
    ['Cupcake', [
      '.......r.......', '......rr.......', '.....ppppp.....', '...ppppppppp...', '..ppppppppppp..',
      '.ppppppppppppp.', '.ppppppppppppp.', '..ttttttttttt..', '..t..t...t..t..', '..ttttttttttt..',
      '..t..t...t..t..', '...ttttttttt...', '...t..t.t..t...', '...ttttttttt...', '...............']],
    ['Snail', [
      '...............', '...k...k.......', '....k.k........', '....k.k........', '....ttt..nnnnn.',
      '....ttt.nnnnnnn', '....tttnnn...nn', '....tttnn.nn.nn', '....tttnn.n..nn', '....tttnn.nnnnn',
      '....tttnnn....n', '....ttttnnnnnn.', 'ttttttttttttttt', '.tttttttttttttt', '...............']],
    ['Car', [
      '...............', '...............', '.....rrrrr.....', '....rcccccr....', '...rcccrcccr...',
      '..rrcccrcccrr..', 'rrrrrrrrrrrrrrr', 'rrrrrrrrrrrrrrr', 'yrrrrrrrrrrrrry', 'rrrrrrrrrrrrrrr',
      'rrr..rrrrr..rrr', '...kk.....kk...', '..kkkk...kkkk..', '...kk.....kk...', '...............']],
    ['Lighthouse', [
      '......kkk......', '.....kyyyk.....', '.....kyyyk.....', '....kkkkkkk....', '.....rrrrr.....',
      '.....lllll.....', '.....rrrrr.....', '....llllll.....', '....rrrrrrr....', '....lllllll....',
      '...rrrrrrrrr...', '...lllllllll...', '..nnnnnnnnnnn..', '.nnnnnnnnnnnnn.', 'ccccccccccccccc']],
    ['Umbrella', [
      '.......k.......', '.....bbbbb.....', '...bbbbbbbbb...', '..bbbbbbbbbbb..', '.bbbbbbbbbbbbb.',
      'bbbbbbbbbbbbbbb', 'bb..bbbkbbb..bb', '.......k.......', '.......k.......', '.......k.......',
      '.......k.......', '.......k.......', '...k...k.......', '...kk.kk.......', '....kkk........']],
    ['Cactus', [
      '.......g.......', '......ggg......', '......ggg......', '.g....ggg......', 'ggg...ggg...g..',
      'ggg...ggg..ggg.', 'ggg...ggg..ggg.', '.ggggggggg.ggg.', '..gggggggggggg.', '......ggggggg..',
      '......ggg......', '......ggg......', '...ooooooooo...', '....ooooooo....', '.....ooooo.....']],
    ['Crab', [
      '.rr.........rr.', 'rr...........rr', 'rr.r.......r.rr', '.rrr.......rrr.', '..r..k...k..r..',
      '..r.kk...kk.r..', '...rrrrrrrrr...', '..rrrrrrrrrrr..', '.rrrrrrrrrrrrr.', 'rrrrrrrrrrrrrrr',
      '.rrrrrrrrrrrrr.', '..rrrrrrrrrrr..', '..r.r.....r.r..', '.r...r...r...r.', '...............']],
    ['Penguin', [
      '.....kkkkk.....', '....kkkkkkk....', '...kkwkkkwkk...', '...kkkkkkkkk...', '...kkkoookkk...',
      '..kkkwwowwkkk..', '.kkkwwwwwwwkkk.', '.kkkwwwwwwwkkk.', 'kkkkwwwwwwwkkkk', 'kk.kwwwwwwwk.kk',
      '...kwwwwwwwk...', '...kwwwwwwwk...', '....kwwwwwk....', '...ooo...ooo...', '...............']],
    ['Robot', [
      '.......r.......', '.......k.......', '...sssssssss...', '...s..sss..s...', '...s..sss..s...',
      '...sssssssss...', '...ssrrrrrss...', '...sssssssss...', '.....sssss.....', 'sssssssssssssss',
      's.ssssssssss.s.', 's.sssbbbssss.s.', 's.ssssssssss.s.', '...sss...sss...', '..ssss...ssss..']],
    ['Whale', [
      '..........c.c..', '...........c...', '.....bbbbbbbb..', '...bbbbbbbbbbb.', '..bbbbbbbbbbbbb',
      '.bb.bbbbbbbbbbb', 'bbbbbbbbbbbbbbb', 'bbbbbbbbbbbbbbb', 'blllllbbbbbbbbb', '.llllllllbbbbbb',
      '..lllllllllbbb.', '....llllllll...', 'b..........bb..', 'bb.........bbb.', 'ccccccccccccccc']]
  ]);

  // v1.13.0: 20 x 20 (played with the Zoom on a phone).
  N.addPictures(20, [
['Rocket', [
      '.........rr.........', '........rrrr........', '.......rrrrrr.......', '.......llllll.......', '......llllllll......', '......llccccll......', '......llccccll......', '......llllllll......', '......llllllll......', '......llrrrrll......', '......llllllll......', '....r.llllllll.r....', '...rr.llllllll.rr...', '..rrr.llllllll.rrr..', '..rrrrllllllllrrrr..', '..rr..llllllll..rr..', '......oooooooo......', '.......oooooo.......', '.......yyooyy.......', '........yyyy........']],
    ['Cat', [
      '.s................s.', '.ss..............ss.', '.sss............sss.', '.ssss..........ssss.', '.ssssssssssssssssss.', '.ssssssssssssssssss.', 'ssssssssssssssssssss', 'sssggssssssssssggsss', 'sssgkgssssssssgkgsss', 'sssggssssssssssggsss', 'ssssssssssssssssssss', 'sssssssssppsssssssss', 'kk.ssssssssssssss.kk', '..ksssssskkssssssk..', '.ssssssssssssssssss.', '..ssssssssssssssss..', '...ssssssssssssss...', '....ssssssssssss....', '......ssssssss......', '....................']],
    ['Lighthouse', [
      '........kkkk........', '.......kkkkkk.......', '.......yyyyyy..yy...', '....y..yyyyyy..y....', '.......kkkkkk.......', '........rrrr........', '........rrrr........', '.......wwwwww.......', '.......wwwwww.......', '.......rrrrrr.......', '.......rrrrrr.......', '......wwwwwwww......', '......wwwwwwww......', '......rrrrrrrr......', '......rrrrrrrr......', '.....nnnnnnnnnn.....', '...nnnnnnnnnnnnnn...', 'bbb.nnnnnnnnnnnn.bbb', 'bbbbbbbbbbbbbbbbbbbb', '.bbbbbbbbbbbbbbbbbb.']],
    ['Turtle', [
      '.........tt.........', '........tttt........', '........tttt........', '.........dd.........', '.......dddddd...tt..', '..tt..dgdggdgd..tt..', '...t.ddggddggdd.t...', '....ddgggddgggdd....', '....dggdggggdggd....', '....dgggdggdgggd....', '....dggdggggdggd....', '....ddgggddgggdd....', '..tt.ddggddggdd.....', '..tt..dgdggdgd..tt..', '..t....dddddd....t..', '.........dd.........', '........tttt........', '........tttt........', '.........tt.........', '....................']]
  ]);

  if (typeof module === 'object' && module.exports) module.exports = N.PICTURES;
})(this);
