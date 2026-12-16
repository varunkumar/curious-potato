// The instructions of Lantern Breath. The pictures are the same as the things on the screen.
const HOLD = '<circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r="8"/>';
const RELEASE = '<path d="M12 4v13M7 12l5 5 5-5M5 21h14"/>';
const LANTERN = '<ellipse cx="12" cy="11" rx="6" ry="8"/><path d="M9 3h6M9 19h6M12 19v3"/>';
const RING = '<circle cx="12" cy="12" r="9" stroke-dasharray="3 3"/><circle cx="12" cy="12" r="3"/>';
const WARM = '<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2"/>';
const SOUND = '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9q2 3 0 6M18.500 6.500q4 5.500 0 11"/>';
const HOME = '<path d="M3 11.500 12 4l9 7.500M6 10v10h12V10"/>';

export const HELP = {
  title: 'How to play Lantern Breath',
  sections: [
    {
      heading: 'Breathe with the lantern',
      items: [
        [HOLD, 'Touch and hold the screen, and breathe in. The lantern fills and rises.'],
        [RELEASE, 'Let go, and breathe out. The lantern sinks slowly.'],
        [LANTERN, 'Spud holds the string. A bell rings when the lantern is full.'],
        [RING, 'The ring grows for 4 seconds and shrinks for 6 seconds. Follow it if you like.'],
        [WARM, 'When you move with the ring, the light gets warmer. There is no wrong way.'],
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
