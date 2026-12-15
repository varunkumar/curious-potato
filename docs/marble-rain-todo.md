# Marble Rain: to do

[Back to the master list](todo.md)

Ideas for later. Do them after the work on the other toys.
Each idea must follow `AGENTS.md`: original art and sound, no accounts, icon buttons with an `aria-label`, and help text in `marble-rain/help.js`.

## 1. Read a word aloud

- When the player sends a good word, say it with text to speech (TTS).
- Use the browser speech API. Choose a voice that fits the language of the word (English or Tamil).
- Add a button on each found word to hear it again.
- If the browser has no voice for the language, do nothing and show no error.
- Respect the sound button. When sound is off, do not speak.

## 2. Translate a word to English

- For a Tamil word, show its English meaning next to the word.
- Open question: where does the meaning come from?
  The data must be public domain or CC0 (for example Wikidata lexemes).
  Do not call an outside service while the player plays.
- If no meaning is known, show nothing.

## 3. Draw the word

- Draw a simple picture of the word in code, if it is possible.
- Open question: how to draw a word that is not a thing, such as a verb?
  Start with a small set of nouns that have a simple shape.
  Show no picture for other words.
- All art must be original and made in code.
