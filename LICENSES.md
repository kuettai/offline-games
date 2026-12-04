# Third-party data

The app ships no third-party code. Its third-party data are word lists from the public-domain 12dicts package and, since v1.13.0, Codewords clues and Word Hive word counts derived from Princeton WordNet 3.0 (licence below).

## Word lists (`games/word/words.js`)

Built by `tools/word-lists/build.js` from three files of the **12dicts**
word lists by Alan Beale, as packaged in Alt12Dicts by Kevin Atkinson
(version 2020.12.07, from 12dicts 6.0.2):

- `3esl.txt` (answers: words in 3 ESL dictionaries)
- `2of12full.txt` (answers must be in at least 3 of 12 dictionaries; also guesses)
- `2of4brif.txt` (guesses, with plurals and other forms)

Source: <https://github.com/en-wl/wordlist/tree/v1/alt12dicts>
(also <http://wordlist.aspell.net/12dicts/>).

Licence: **public domain**. The Alt12Dicts README says: "All of these files
have been explicitly placed in the Public Domain by Alan Beale." Alan Beale
asks for acknowledgment of their use; this file is that acknowledgment.

The answer order, the shuffle, and the words left out (`tools/word-lists/deny.txt`)
are this project's own. No word list from any other word game was used.

## Shared dictionary (`js/words/words-data.js`)

Used by Word Hive, Codewords and Word Hunt (and the Codewords grids in
`games/codewords/lists.js`, which are built from it). Built by
`tools/words/build.js` from four files of the same **12dicts** package by
Alan Beale, packaged as Alt12Dicts by Kevin Atkinson (version 2020.12.07,
from 12dicts 6.0.2):

- `3esl.txt` (common words: in 3 ESL dictionaries)
- `2of12full.txt` (how many of 12 dictionaries list each word)
- `2of12id.txt` (inflections: plurals, verb forms, comparatives)
- `2of4brif.txt` (more accepted words, with inflections)

Source: <https://github.com/en-wl/wordlist/tree/v1/alt12dicts>.

Licence: **public domain** ("All of these files have been explicitly placed in
the Public Domain by Alan Beale", Alt12Dicts README). This file is the
acknowledgment Alan Beale asks for.

The split into common and extra words, the blocklist (`tools/words/block.txt`),
the Codewords grids, the Word Hunt dice and the puzzle names are this
project's own. No puzzle, word list, text or art from any other word-game site
was used. (SCOWL was considered as well; it is not used.)

## Codewords clues and the Word Hive common band (v1.13.0): Princeton WordNet 3.0

`games/codewords/clues.js` holds short clues. Most are WordNet 3.0 glosses (definitions)
or synonyms, cut to 40 characters and put in the answer's form by
`tools/codewords/wordnet-clues.js`. The clues in `tools/codewords/curated-clues.txt`
and the names set in `tools/codewords/names.js` are this project's own text.
`games/hive/common.js` uses WordNet's sense-tag counts (`index.sense`) as one sign of
a common word (`tools/words/hive-common.js`), with the 12dicts lists above.

Source: <https://wordnet.princeton.edu/> (WordNet 3.0 database,
<https://wordnetcode.princeton.edu/3.0/WordNet-3.0.tar.gz>). George A. Miller (1995).
WordNet: A Lexical Database for English. Communications of the ACM Vol. 38, No. 11: 39-41.
Christiane Fellbaum (1998, ed.) WordNet: An Electronic Lexical Database. Cambridge, MA: MIT Press.

Licence (WordNet 3.0 license, in full):

```
WordNet Release 3.0

This software and database is being provided to you, the LICENSEE, by
Princeton University under the following license.  By obtaining, using
and/or copying this software and database, you agree that you have
read, understood, and will comply with these terms and conditions.:

Permission to use, copy, modify and distribute this software and
database and its documentation for any purpose and without fee or
royalty is hereby granted, provided that you agree to comply with
the following copyright notice and statements, including the disclaimer,
and that the same appear on ALL copies of the software, database and
documentation, including modifications that you make for internal
use or for distribution.

WordNet 3.0 Copyright 2006 by Princeton University.  All rights reserved.

THIS SOFTWARE AND DATABASE IS PROVIDED "AS IS" AND PRINCETON
UNIVERSITY MAKES NO REPRESENTATIONS OR WARRANTIES, EXPRESS OR
IMPLIED.  BY WAY OF EXAMPLE, BUT NOT LIMITATION, PRINCETON
UNIVERSITY MAKES NO REPRESENTATIONS OR WARRANTIES OF MERCHANT-
ABILITY OR FITNESS FOR ANY PARTICULAR PURPOSE OR THAT THE USE
OF THE LICENSED SOFTWARE, DATABASE OR DOCUMENTATION WILL NOT
INFRINGE ANY THIRD PARTY PATENTS, COPYRIGHTS, TRADEMARKS OR
OTHER RIGHTS.

The name of Princeton University or Princeton may not be used in
advertising or publicity pertaining to distribution of the software
and/or database.  Title to copyright in this software, database and
any associated documentation shall at all times remain with
Princeton University and LICENSEE agrees to preserve same.
```
