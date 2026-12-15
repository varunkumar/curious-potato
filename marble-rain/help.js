// The instructions of Marble Rain. The button pictures are the same as on the screen.
import { LONGEST, SECONDS } from './words.js';

const CLOUD = '<path d="M7 18h11a3.500 3.500 0 0 0 .5-7 6 6 0 0 0-11.5-1A4 4 0 0 0 7 18z"/>';
const MARBLE = '<circle cx="12" cy="14" r="6"/><path d="M12 2v3"/>';
const LINE = '<path d="M3 9l18 8"/><circle class="solid" cx="9" cy="7" r="3"/>';
const CLEAR = '<path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13M10 10.5v6M14 10.5v6"/>';
const BASKET = '<path d="M3 10h18l-2.500 9h-13zM8 10l4-6 4 6"/>';
const STAR = '<path d="m12 3 2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.9l-5.4 2.9 1.1-6.1-4.5-4.3 6.1-.8z"/>';
const SEND = '<path d="M5 13l5 5 9-11"/>';
const PLAY = '<path d="M8 5v14l11-7z"/>';
const FLAG = '<path d="M6 21V4m0 1h11l-2.5 4L17 13H6"/>';
const TAMIL = '<text class="solid" x="12" y="18" text-anchor="middle" font-size="18" font-weight="800">அ</text>';

export const HELP = {
  title: 'How to play Marble Rain',
  sections: [
    {
      heading: 'Play with the marbles',
      items: [
        [CLOUD, 'Drag the cloud to move the rain. Tap the cloud for one more marble.'],
        [MARBLE, 'Tap an empty place to drop a marble.'],
        [LINE, 'Drag to draw a line. Marbles ring when they hit it. Tap a line to remove it.'],
        [CLEAR, 'Remove all lines and marbles.'],
      ],
    },
    {
      heading: 'Make words',
      items: [
        [BASKET, 'Drag the basket to catch marbles. Each marble gives you its letter.'],
        [STAR, 'Tap the star when it is bright. You then have enough letters.'],
        [SEND, `Make words of 3 to ${LONGEST} letters in ${SECONDS} seconds. You can use a letter again. Tap the check mark to send a word.`],
        [STAR, 'Longer words and rare letters give more stars.'],
        [PLAY, 'When the time is up, tap the play button to keep going with no timer.'],
        [FLAG, 'End the round. A round that ends empties the basket. If you close it early, you keep your letters.'],
      ],
    },
    {
      heading: 'Tamil words',
      items: [
        [TAMIL, 'Tap அ to change between Tamil and English. Each language has its own basket.'],
        [BASKET, 'A Tamil marble has a vowel or a consonant.'],
        [SEND, `Tap a consonant, then tap one of its forms (க் க கா கி). Make words of 2 to ${LONGEST} letters.`],
      ],
    },
  ],
};
