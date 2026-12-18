# Rungs word lists

How the word lists of Rungs are made, and how to change them.

## Files

| File | Use |
| --- | --- |
| `scripts/rungs-common.txt` | Everyday words, written by hand. Puzzles start and end on these words. |
| `scripts/rungs-frequent.txt` | More words that a player may use as steps. A puzzle never starts or ends on them. |
| `scripts/rungs-blocked.txt` | Words that Rungs never shows: sexual words, vulgar words and slurs. |
| `scripts/rungs-words.js` | Makes the two files below. |
| `rungs/words.txt` | Output. All words that a step may use. |
| `rungs/common.txt` | Output. The common words that are in `words.txt`. |

Do not edit the two output files by hand. Run `node scripts/rungs-words.js` after you change a source file.

## Rules

- Every word has 3 to 6 letters, in lowercase.
- Every word must be in `marble-rain/words.txt` (ENABLE, public domain). The script drops all other words and prints them.
- The blocked list wins. A blocked word is in no output file.
- A step may use any word of `words.txt`.
- A puzzle starts and ends on a word of `common.txt`.
- The shortest path (par) and the hint prefer common words when many paths are equally short.
- A path never has the same word twice.

## Where `rungs-frequent.txt` comes from

- 5 and 6 letters: words of ENABLE that occur at least 30 times in 39 Project Gutenberg books (public domain).
  Names and old-fashioned words were removed by hand.
- 3 and 4 letters: picked by hand. The books gave too many names and old words at these lengths.
- The book texts are not in the repository. To make the list again, download the books and count the words.

## Add or remove a word

1. Add the word to `scripts/rungs-common.txt` (everyday word) or `scripts/rungs-frequent.txt` (acceptable step).
2. To remove a word, delete it from both files. If it is vulgar, add it to `scripts/rungs-blocked.txt`.
3. Run `node scripts/rungs-words.js`.
4. Run `npm test`. The tests in `tests/unit/rungs-words.test.js` and `tests/unit/rungs.test.js` check the lists.

## Meanings

Rungs has no dictionary. The Meanings button shows the words as plain text.
The player selects a word and uses Look Up in the phone or browser.
