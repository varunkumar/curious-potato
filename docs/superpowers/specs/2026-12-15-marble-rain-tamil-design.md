# Marble Rain: Tamil words

## Intent

A player can play the word game in Tamil or in English.

## Rules

- A button below the home button switches the language. The toy keeps the choice.
- A Tamil marble has a base letter: one of 12 vowels or 18 consonants.
- A caught consonant gives all its forms (mei and uyirmei). A caught vowel gives that vowel.
- The player taps a consonant, then selects a form, or then taps a vowel.
- Each language has its own basket. A switch removes the marbles in the air, not the lines.
- A word has 2 to 7 Tamil letters. One letter is one unit as people read it.
- Stars: letters minus 1, plus 1 for a rare consonant (ஞ, ழ). The maximum is 5.
- The help stays in English.

## Approaches

| Approach | Trade-off |
| --- | --- |
| Base letters on the marbles (selected) | 30 marble types, so words are easy to make. |
| Full letters on the marbles | More than 200 types, so words are hard to make. |

The player selected base letters, and forms the uyirmei letters.

## Word list

`scripts/tamil-words.js` makes `marble-rain/words-ta.txt` from:

- Wikidata Tamil lexeme forms (CC0).
- Category files of `KaniyamFoundation/all_tamil_nouns` (public domain), without places and films.
- The word counts of `KaniyamFoundation/all_tamil_words` (public domain). They count the words of
  Tamil news, stories, books and Wikipedia. A word stays if 3 or more sources have it and it has 3 uses,
  or if it has 15 uses. This drops most typos and gives the inflected forms of verbs and nouns.
- `scripts/tamil-common.txt`: common words that we wrote.

The list has about 108,000 words of 2 to 7 letters. It is about 300 KB when sent compressed.
It has names, places and some spelling variants, because the counts come from real text.
Add a missing word to `tamil-common.txt`.

`countShort` runs on each catch. The game keeps only the short words for it (`shortWords`), so a catch is fast.
