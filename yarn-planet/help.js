// The instructions of Yarn Planet. The pictures are the same as the things on the screen.
const SWIPE = '<path d="M3 12h18M17 8l4 4-4 4M7 8l-4 4 4 4"/>';
const FINISH = '<path d="M4 5v14l10-7zM19 5v14"/>';
const ROUND = '<path d="M4 12a8 8 0 0 1 14-5M20 12a8 8 0 0 1-14 5M18 3v4h-4M6 21v-4h4"/>';
const STITCH = '<path d="M7 5c3 2 3 5 0 7s-3 5 0 7M13 5c3 2 3 5 0 7s-3 5 0 7M19 5c3 2 3 5 0 7s-3 5 0 7"/>';
const OUTLINE = '<path d="M12 21c-5-2-7-7-6-10 1-2 4-3 6-3s5 1 6 3c1 3-1 8-6 10z" stroke-dasharray="2 3"/>';
const TOYS = '<circle cx="7" cy="12" r="3"/><circle cx="17" cy="7" r="3"/><circle cx="17" cy="17" r="3"/>';
const DONE = '<path d="M12 3v5M9 8h6M7 11c-2 4 0 9 5 10 5-1 7-6 5-10z"/>';
const TURN = '<circle cx="12" cy="12" r="3"/><path d="M12 3a9 9 0 0 1 9 9M12 21a9 9 0 0 1-9-9M19 9l2 3 3-2M5 15l-2-3-3 2"/>';
const SOUND = '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9q2 3 0 6M18.500 6.500q4 5.500 0 11"/>';
const HOME = '<path d="M3 11.500 12 4l9 7.500M6 10v10h12V10"/>';

export const HELP = {
  title: 'How to play Yarn Planet',
  sections: [
    {
      heading: 'Make a toy',
      items: [
        [SWIPE, 'Swipe left or right to spin the work. Spud is inside it.'],
        [ROUND, 'Tap the turn button at the top left. The toy then turns by itself and you do not need to swipe.'],
        [FINISH, 'Tap the yellow finish button to complete the toy now.'],
        [ROUND, 'One full turn makes one round. A fast swipe makes stitches fast.'],
        [STITCH, 'Each stitch is a small loop of yarn. Watch the toy grow from the bottom.'],
        [OUTLINE, 'A faint outline shows the toy that you make.'],
      ],
    },
    {
      heading: 'Pick a toy',
      items: [
        [TOYS, 'Tap a button at the bottom to start a toy. Slide the row to see more toys on a small screen.'],
        [DONE, 'The finished toy stops and plays a short tune.'],
        [TURN, 'Then drag in any direction to turn the toy all the way around and look at it from every side.'],
      ],
    },
    {
      heading: 'Buttons',
      items: [
        [SOUND, 'Turn the sound off or on.'],
        [HOME, 'Go back to all the toys.'],
      ],
    },
  ],
};
