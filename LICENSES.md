# Third-party data

The app ships no third-party code. Its only third-party data are word lists, all from the public-domain 12dicts package.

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
