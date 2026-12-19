const keys = '<path d="M2 5h20v14H2zM7 5v8m5-8v8m5-8v8"/>';
const turn = '<path d="M4 9C-4 20 28 20 20 9M4 4v5h5M12 2v20"/>';
const mic = '<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 11a7 7 0 0 0 14 0m-7 7v4"/>';
export const sections = [
  { heading: 'Play', items: [
    [keys, 'Tap, slide, or play a chord. On a computer, use the shortcut on each key. ⇧ means Shift. A plays middle C. K plays the next C.'],
    [keys, 'The four color pads play chords. Try C, G, Am, F. Record them and play a tune over them.'],
    ['<path d="m9 6-6 6 6 6m6-12 6 6-6 6"/>', 'Wide screens show all 61 keys. On small screens, use the arrows to move by one octave.'],
    ['<path d="M3 18h4V6h4v12h10M15 6v7m4-7v7"/>', 'Select a sound to change the keys and the loop. Use sustain to hold notes after you release the keys.'],
    ['<circle cx="12" cy="12" r="8"/>', 'Tap record to start a new loop. Play on the screen, computer, or MIDI keyboard. Tap record again to repeat up to 30 seconds. Microphone notes stay out of the loop.'],
    ['<path d="M3 11V5h17l-3-3M21 13v6H4l3 3"/>', 'Play along with the loop. Tap the loop arrows to stop or restart it. The bin clears it. A new recording replaces it.'],
    [turn, 'Switch to the full keyboard. Drag across it to turn it. Drag up or down to tilt it. Tap the curved arrow to reset the view.'],
  ] },
  { heading: 'Connect', items: [
    ['<circle cx="12" cy="12" r="10"/><path d="M6 13v1m6-8v1m6 5v1"/>', 'Yamaha PSR-I610: Connect USB TO HOST to your computer with a USB data cable. In a browser with Web MIDI, tap the round plug and allow MIDI. The port name appears. Play notes, chords, or use the sustain pedal. With ACMP on, the chord keys send no MIDI. To use them, set Function 071 Style Out to On and start the Style. The toy plays the Style notes but not the drums. The toy plays its own sound. Mute it to hear only the Yamaha. The toy sends no MIDI back.'],
    [mic, 'Casio CTK-2550: Use the microphone near the speaker. Or set an audio interface with PHONES/OUTPUT connected to its line input as the default input.'],
    [mic, 'Tap the microphone and allow access. Play one clear note at a time. The toy shows the pitch. It does not record or play back the input. Tap again to disconnect.'],
  ] },
];
