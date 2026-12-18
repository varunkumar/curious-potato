// The instructions of Rungs. The pictures are the same as the things on the screen.
const LETTER = '<rect x="5" y="5" width="14" height="14" rx="3"/><path d="M9 16V9l6 7V9"/>';
const RUNG = '<path d="M6 5h12M6 12h12M6 19h12M4 3v18M20 3v18"/>';
const BACK = '<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>';
const HINT = '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.500 10.900V16h7v-2.100A6 6 0 0 0 12 3z"/>';
const RETRY = '<path d="M4 12a8 8 0 1 0 3-6.200M4 4v5h5"/>';
const DICE = '<rect x="4" y="4" width="16" height="16" rx="3"/><path class="solid" d="M8 8h2v2H8zM14 14h2v2h-2zM14 8h2v2h-2zM8 14h2v2H8z"/>';
const DAY = '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M8 3v4M16 3v4"/>';
const MEANING = '<path d="M4 5a2 2 0 0 1 2-2h13v15H6a2 2 0 0 0-2 2zM4 20a2 2 0 0 0 2 2h13v-4"/><path d="M9 8h6"/>';
const LEVEL = '<path d="M6 20v-5M12 20V10M18 20V5"/>';
const SOUND = '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9q2 3 0 6M18.500 6.500q4 5.500 0 11"/>';
const HOME = '<path d="M3 11.500 12 4l9 7.500M6 10v10h12V10"/>';

export const HELP = {
  title: 'How to play Rungs',
  sections: [
    {
      heading: 'Climb down the ladder',
      items: [
        [RUNG, 'Go from the top word to the word at the bottom. Change one letter at a time.'],
        [LETTER, 'Tap a letter of the last word. Then pick a new letter. Every step is a real word. A word cannot come twice.'],
        [LETTER, 'A green letter is the same as the letter of the bottom word, in the same place.'],
        [BACK, 'Tap an earlier word to go back to it. The words below it go away.'],
        [RUNG, 'There is no score and no timer. Take your time.'],
      ],
    },
    {
      heading: 'Buttons',
      items: [
        [HINT, 'Show one good next word. Tap it to use it.'],
        [RETRY, 'Start this puzzle again.'],
        [DICE, 'Get a new random puzzle.'],
        [DAY, 'Get the puzzle of the day. It is the same for everyone.'],
        [MEANING, 'See the words of your ladder. The current word is selected. Use Look Up in your phone or browser to see what it means. You can select any word to do this.'],
        [LEVEL, 'Change the level: 3 letters, 4 letters, or 5 and 6 letters.'],
        [SOUND, 'Turn the sound off or on.'],
        [HOME, 'Go back to all the toys.'],
      ],
    },
  ],
};
