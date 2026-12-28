import { icons } from '../shared/sky-controls.js';

const jump = '<path d="M3 18Q12 -8 21 18M15 15l6 3 1-6"/>';
const ear = '<path d="M6 11a6 6 0 1 1 10 4c-2 2-1 6-5 6q-3 0-3-3M10 11a2 2 0 1 1 3 2"/>';
export const sections = [
  {
    heading: 'Reach the flag',
    items: [
      [icons.Resume, 'Select Show me to watch the remaining steps. Then take your turn.'],
      [
        icons.Take,
        'Follow the gold step from left to right. Tap a matching button or use its key. A tick means you finished that step.',
      ],
      [
        icons.Voice,
        'Voice is optional. Select the microphone, stay quiet, then hum when asked. Leave a quiet gap between sounds.',
      ],
    ],
  },
  {
    heading: '1. Find Your Voice',
    items: [
      [jump, 'Wake Pip with a short sound or Space. Repeat for each flower.'],
      [jump, 'Hum softly to walk (W). Stay quiet for a moment to stop (S).'],
      [jump, 'Use a short louder sound to jump (J). Keep it going for half a second to glide (G).'],
    ],
  },
  {
    heading: '2. Rhythm River',
    items: [
      [ear, 'Play the pattern. When you see Your turn, copy it. Your first tap starts the beat.'],
      [ear, 'Tap once (Space) for a short beat. Choose Hold (H) for a long sound that lasts two beats.'],
      [
        ear,
        'Leave a gap for Rest (R). In voice mode, make a short sound for Tap or a longer sound for Hold.',
      ],
      [ear, 'Choose Practice to play at your own speed. In Memory, use Show me again if you forget.'],
    ],
  },
  {
    heading: '3. Listen Carefully',
    items: [
      [ear, 'Listen and look at the sign. Walk at the arrow (W). Stop at the hand (S).'],
      [
        ear,
        'Jump for the bell (J). Wait for the drum (A). You can also stay quiet for Stop and Wait with the microphone on.',
      ],
      [ear, 'Use Hear cue to listen again. In Remember, copy the signs in order.'],
    ],
  },
];
