import { icons } from '../shared/sky-controls.js';
const icon = '<path d="M3 12h18m-7-7 7 7-7 7"/>';
export const sections = [
  {
    heading: 'Line up with an answer',
    items: [
      [icon, 'Tap an answer to fly to it. Or aim with the up and down arrows and press Enter.'],
      [icons.Voice, 'Select Voice. Stay quiet first, then hum when asked.'],
      [icon, 'Use a louder voice to climb. Stay quiet to descend. The dotted line points to your choice.'],
      [
        icon,
        'Hum to hold your height. When the line fills, the craft collects the answer and returns on its own.',
      ],
      [icons['Fly up'], 'Go up one answer.'],
      [icons['Fly down'], 'Go down one answer.'],
      [icons.Take, 'Collect the highlighted answer.'],
      [icons.Undo, 'Move away and back to try the same answer again. Undo returns a tile.'],
      [icon, 'Green fuel cells show how much you have. Fill all the cells without going over.'],
      [icon, 'In the expedition, positive numbers go up. Negative numbers go down. Zero is sea level.'],
      [
        icons.Retry,
        'Retry keeps the puzzle. Another gives a new one. Select a world and skill to jump ahead.',
      ],
    ],
  },
];
