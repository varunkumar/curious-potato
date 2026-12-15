# Key Garden

Play C2 to C7. At a width of 960 pixels or more, show all 61 keys.
On smaller screens, show one or two octaves and arrows to move the range.
Each note has a keyboard shortcut and makes a flower grow.
When the player selects an instrument, change the held notes and the loop.
If no note is active, play middle C unless the microphone is on.

Use CSS for the six faces of the case. In the full view, a horizontal drag turns
the keyboard. A vertical drag changes the tilt. The play view keeps the keys
still during a slide. Spud uses the shared renderer.

Use Web Audio for five sounds. Limit the number of active notes to 24.
The Yamaha PSR-I610 sends notes, velocity, and pedal data through USB MIDI.
The Casio CTK-2550 has audio output. Estimate the pitch of one note at a time.
Keep the audio in the browser. Stop the input when the page is hidden.

The four pads play C, G, Am, and F. Record notes and their sounds for up to
30 seconds. Repeat the phrase while the player adds a melody. Do not store
the phrase or include microphone input. Stop playback when the page loses focus.
