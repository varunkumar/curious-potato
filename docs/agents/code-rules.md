# Code rules

- Use plain JavaScript (ES modules), HTML and CSS. Do not add a UI framework.
- Keep toy logic pure, with no DOM, so that unit tests can use it.
- Each toy loads only its own code and `shared/`.
- Make all art and sound in code. All names, art and sound must be original.
- Third-party data must be public domain or CC0 (example: the word lists of Marble Rain).
- `node scripts/tamil-words.js` makes the Tamil list. Add words to `scripts/tamil-common.txt`.
- A toy has no accounts or saved scores.
- A toy must work with touch and mouse, and must not stutter on a phone.
- A WebGL toy must have a fallback for no WebGL2 and for a lost context.
- With reduced motion, stop idle motion.
- Marble Rain shows stars for one round only.
- Add a unit test for each rule of a toy. Keep the test fast.
