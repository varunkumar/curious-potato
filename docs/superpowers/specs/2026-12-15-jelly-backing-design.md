# Jelly Choir backing: chords and beat

## Goal

A tune sounds in layers: the melody, chords and a beat.

## Approaches

| Approach | Trade-off | Result |
| --- | --- | --- |
| Backing switches | The player cannot place each chord or drum hit. | Selected |
| Editable chord and drum lines | Much more work, and little space on a phone. | Rejected |
| Extra notes in the built-in songs only | The tunes of the player stay as one layer. | Rejected |

## Behaviour

- Two buttons, **Chords** and **Beat**, switch the layers. Both are on at the start. The browser keeps the setting.
- The layers sound during **Play** and go into the WAV file. They do not sound during **Record**.
- A switch has an effect immediately, also during Play.
- Each built-in song has its own chart: a style, a pickup and chords with lengths in beats.
- A tune with no chart gets chords that fit its notes, one for each 4 beats.
- Styles: `pop` (4 beats), `waltz` (3 beats), `raga` (tanpura drone and tabla, no chords).
- Backing instruments: strings, guitar, bass, kick, snare, hi-hat, tanpura. They are not in the melody picker.
- A tune file keeps the chart. A file with no chart loads as before.

## Limits

- The beat is fixed at 0.4 s. A tune that the player recorded freely can be off the beat.
- After a seek, a chord starts at the next chord change.
