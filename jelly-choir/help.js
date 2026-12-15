// The instructions of Jelly Choir. The button pictures are the same as in the toolbar.
import { ICONS } from './icons.js';

const SWIPE = '<path d="M3 16c3-9 6-9 9-4s6 5 9-4M17 8h4v4"/>';
const LINES = '<path d="M3 7h18M3 12h18M3 17h8M17 15v6M14 18h6"/>';
const NOTE = '<path d="M10 17V5l8 3"/><ellipse class="solid" cx="7" cy="17" rx="3.500" ry="2.600"/>';
const SLIDER = '<path d="M3 12h18"/><circle class="solid" cx="9" cy="12" r="3.500"/>';

export const HELP = {
  title: 'How to play Jelly Choir',
  sections: [
    {
      heading: 'Sing',
      items: [
        [ICONS.voice, 'Tap a jelly blob to hear it sing. Drag a blob to stretch it.'],
        [SWIPE, 'Swipe across the blobs to play many notes.'],
        [ICONS.piano, 'Tap an instrument picture to change the sound.'],
      ],
    },
    {
      heading: 'Make a tune',
      items: [
        [ICONS.record, 'Tap Record, then tap the blobs. Tap Record again to stop.'],
        [ICONS.play, 'Play or stop your tune.'],
        [SLIDER, 'Drag the slider, or touch the times, to go to a time.'],
        [LINES, 'Tap an empty place on the lines to add a note.'],
        [NOTE, 'Tap a note to make it longer. A note of 3 beats goes away on the next tap.'],
        [SWIPE, 'Drag the lines to see more of the tune.'],
        [ICONS.chords, 'Switch the chords on or off.'],
        [ICONS.beat, 'Switch the beat on or off.'],
        [ICONS.clear, 'Tap Clear two times to remove the tune.'],
        [ICONS.songs, 'Open a song. Save or load your notes. Download the sound as a WAV file.'],
      ],
    },
  ],
};
