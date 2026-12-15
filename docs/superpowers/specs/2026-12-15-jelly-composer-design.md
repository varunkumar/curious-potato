# Jelly Choir composer: design

Date: 2026-12-15. Approach B approved in chat.

## Intent
A player can make a tune, see it on lines, change it and replay it with the same timing.

## Approaches
| Approach | Trade-off |
|---|---|
| A. Record and replay | Simplest. No way to fix one note. |
| B. Record and edit (chosen) | Real composing with free timing. Small targets on a phone. |
| C. Beat grid | Easy to edit, but it forces the timing onto a beat. |

## Behaviour
- Instruments: voice, piano, xylophone, bell, sitar, bansuri, tabla, harmonium, flute. All made in code.
- Each note keeps the instrument that played it.
- Seven lines, one for each blob colour. The low note is at the bottom.
- Time goes left to right at a fixed scale. Drag the lines to scroll.
- Tap an empty place to add a note of 1 beat (0.4 s).
- Tap a note to make it 2 beats, then 3 beats. The next tap removes it.
- A note can be some semitones above or below its blob. Only loaded songs and files use this.
- Record adds notes after the end of the tune. The pauses between notes stay.
- Clear needs a second tap.
- The tune and the instrument stay in the browser. Limit: 60 seconds.
- Buttons have pictures. An instrument shows its name on hover, focus or a long press.
- The row above the lines shows the time. Touch it, or use the slider, to seek.
- Record starts at the seek position.
- The songs panel loads a song, saves or loads the notes, and downloads WAV audio.
- Songs are old, free tunes. Do not add copyrighted film or sports music.

## Known limits
- A tap near the top of the time row can go to the slider on a phone.
- Notes that are less than 1 beat apart can cover each other on the lines.

This changes the "no menus" rule of the first design, for Jelly Choir only.
