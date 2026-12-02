# Third-party data

The app ships no third-party code. It ships one third-party data set.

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
