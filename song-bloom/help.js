export const experimental = new URLSearchParams(location.search).has('experimental')
const icon = '<path d="M9 17V5l10-2v12M9 17a3 3 0 1 1-3-3h3M19 15a3 3 0 1 1-3-3h3"/>'
export const sections = [{ heading: 'Practice', items: [
  'Choose an audio file. It stays on this device.',
  'Open Advanced to change the analysis method. This clears pitch edits. Focus reduces steady and wide stereo backing. Try Flute lead for high melodies. It skips low notes and brief pitch changes.',
  'Lead melody checks harmonics and follows the pitch over time. Quick uses the strongest pitch. Change analysis to process the song again.',
  'Learn Melody shows one estimated note at a time. Switch between Original and Piano Preview to compare the same passage.',
  'Piano Preview plays those notes with a generic piano sound. Add the beats or the recording to check the timing.',
  'Backing reduces the estimated lead. Some melody can remain and other instruments can fade. Piano + backing adds the practice notes.',
  'Select Backing to show the WAV download. It saves the backing at original speed.',
  'Extract Part estimates one instrument. Similar instruments can overlap or be missing.',
  'Select your keyboard. Set its voice or tone to the suggested number. No connection is necessary.',
  'Set song BPM or beats per bar to correct the practice guide. Normal plays at the recorded speed. Half speed doubles the time for each note.',
  'Home returns to the toy list. Spud dances to the music. Select a different visualizer to see the sound. Tap the display to switch to the waveform and back.',
  'Play the part and follow the pink key. C4 is middle C.',
  'Each card shows one main note and its start time in seconds. Beats show hits.',
  'Turn on Edit pitches and tap a note to correct it. The piano and both downloads change. A new analysis clears edits.',
  'Tap a card to hear the part from that note.',
  'Select half speed to practice slowly.',
  'Use the download icon beside Notes to save notes and times in a text file.'
].map(text => [icon, text]) }]
if (experimental) sections.push({ heading: 'Experimental', items: [
  'Import notes accepts a Song Bloom JSON file from scripts/song-bloom-local.py for this recording. MELODIA follows the main pitch. Basic Pitch + MELODIA uses a neural model and the main pitch. Import starts a new analysis and clears edits.',
  'Open Compare notes for five seconds from the player. Enter a start time or tap the target to use the player position. Each row plays the same passage at normal speed.',
].map(text => [icon, text]) })
