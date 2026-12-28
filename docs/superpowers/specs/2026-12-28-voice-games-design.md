# Two 2D games for ages six and up

Each game has its own page, progress and controls.

- [Math Copter](2026-12-28-math-copter-design.md) uses flight to test mathematical ideas. Voice control is optional.
- [Pip Hops](2026-12-28-pip-hops-design.md) uses voice to cross obstacles. It gives practice in listening, timing and control.

## Play again

1. Pick any available world and skill level. Show one example with a picture.
2. Try the example without a score. Let the child skip it.
3. Generate a round. Show one goal and give a short cue.
4. Give feedback on each action. Let the child pause, undo or try again.
5. Show what worked. Offer Another, Next skill and Map.
6. Continue for as many rounds as the child wants. Never require a daily reset.

A round number identifies a skill. Each skill supports unlimited play with fresh examples.
Another keeps the skill and changes the problem or course. Retry restores the same problem and starting state.
Next skill changes one source of difficulty at a time. After the last skill, offer a mix of skills from that world.
Let the child select easier or harder examples at any time. Keep the chosen level on replay.

## Generate varied rounds

- Use a fresh random seed for each new round. Keep the seed, generator version, skill and level for a repeatable test.
- Choose the skill first. Generate within its limits. Apply the checks in each game design before play.
- Shuffle small sets without replacement. For larger sets, exclude the last five problem keys when possible.
- Use the mathematical task or required action sequence as the key. A new background or shuffled answer order alone does not count.
- When choices run out, allow the oldest key again. Avoid an immediate repeat whenever another valid task exists.
- After 20 failed attempts, draw from a tested set for that skill. Keep at least two valid alternatives per skill.
- Store only settings, progress and recent keys on this device. Allow a reset. Play also works without storage.
- Give credit for a new strategy or skill. Do not reward volume, speed or long sessions.

## Picture and sound

Draw original 2D art in code. Use a side view, large targets, clear outlines and a quiet area behind the goal.
Keep the player and the next choice in view on narrow screens. Pause on resize or loss of focus.
Use a static scene and step controls for reduced motion. Remove camera movement, flashes and particle trails.

Make all music and effects in code with the shared audio controls. Start sound after a user action.
Give each game a short original loop with a different instrument for each world.
Keep music below instructions and effects. Provide separate music and effects controls and a master mute.
Stop sound on pause or exit. Resume on request. Use a visible equivalent for each sound.
Fade music out before microphone input. Finish the prompt and let its echo fade before listening.
Keep input and output separate. Muting playback must leave the input choice unchanged.

## Voice and access

- Ask for microphone access only after the child selects voice. Explain the purpose first.
- Measure room noise and a comfortable speaking level. Show a live meter and a test action.
- Smooth short changes. Use separate start and stop thresholds to prevent repeated triggers.
- Cap the response at comfortable volume. Offer a rest after each round. Never require shouting or a long breath.
- If noise hides the signal, keep listening and offer buttons. Preserve progress if access fails.
- Process sound on the device. Do not record, upload or transcribe it. No camera or account is necessary.
- Use the median background level. Wait for a steady hum without a time limit.
- Show the input level while the microphone is on. Keep listening if the room is silent.
- Keep the microphone and its calibration across levels, new rounds and retries in the same game.
- Stop microphone tracks on pause, tab hide, input change or exit. Show when the microphone is active.
- Provide keyboard and touch controls for every goal. Label controls and show focus. Use symbols with colour.
- Announce the goal, available choices and result in text. Avoid repeated announcements of meter changes.

## Checks before release

- Test 1,000 seeds per skill and level. Check limits, answers, reachability, variation and exact replay.
- Force a failed generator, an empty history and an exhausted set. Check recovery and bounded run time.
- Check mute, denied access, noisy rooms, quiet voices, keyboard, touch and reduced motion.
- Test on physical phones with speakers and headphones. Check that music cannot move the player.
- Observe whether a child can explain a choice and solve a fresh example without help.

## Examples of Another at the same level

| Skill | First play | Another |
| --- | --- | --- |
| Find common factors | 12 and 18. Collect 1, 2, 3 and 6. | 16 and 24. Collect 1, 2, 4 and 8. |
| Fill the tank | Start with 1/3. Add 1/2 and 1/6. | Start with 1/4. Add 1/2 and 1/4. |
| Cross the meadow | Walk, jump, walk, glide, stop. | Walk, glide, walk, jump, stop. |
| Echo four beats | Tap, rest, tap, tap. | Tap, tap, rest, tap. |

Keep already solved skills on the map. Let children return to a favourite skill without repeating a tutorial.
