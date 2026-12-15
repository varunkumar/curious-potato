// The instructions of Paper Pond. The pictures are the same as the things on the screen.
const DROP = '<path d="M12 3c3.500 4.500 5.500 7.500 5.500 10.500a5.500 5.500 0 0 1-11 0C6.500 10.500 8.500 7.500 12 3z"/>';
const WAKE = '<path d="M3 15c3-3 6 3 9 0s6 3 9 0M3 9c3-3 6 3 9 0s6 3 9 0"/>';
const BOAT = '<path d="M3 14h18l-3 5H6zM12 4v10M12 4l6 8h-6"/>';
const LILY = '<circle cx="12" cy="12" r="2.500"/><path d="M12 9.500C10 7 10.500 4 12 3c1.500 1 2 4 0 6.500zM14.500 12c2.500-2 5.500-1.500 6.500 0-1 1.500-4 2-6.500 0zM9.500 12c-2.500-2-5.500-1.500-6.500 0 1 1.500 4 2 6.500 0zM12 14.500c2 2.500 1.500 5.500 0 6.500-1.500-1-2-4 0-6.500z"/>';
const SOUND = '<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16 9q2 3 0 6M18.500 6.500q4 5.500 0 11"/>';
const SUN = '<path d="M3 18h18M7 18a5 5 0 0 1 10 0M12 10V4M12 4 9.500 6.500M12 4l2.500 2.500"/>';
const HOME = '<path d="M3 11.500 12 4l9 7.500M6 10v10h12V10"/>';

export const HELP = {
  title: 'How to play Paper Pond',
  sections: [
    {
      heading: 'Touch the water',
      items: [
        [DROP, 'Tap the water to make a drop. A ring spreads and fades.'],
        [WAKE, 'Drag a finger on the water to make a long, soft wake.'],
      ],
    },
    {
      heading: 'Watch the pond',
      items: [
        [BOAT, 'The ripples push the paper boats. Spud rides in one of them.'],
        [LILY, 'A lily opens when a ripple reaches it. A boat that touches a lily makes a soft note.'],
      ],
    },
    {
      heading: 'Buttons',
      items: [
        [SOUND, 'Turn the sound off or on.'],
        [SUN, 'Switch between sunrise and sunset.'],
        [HOME, 'Go back to all the toys.'],
      ],
    },
  ],
};
