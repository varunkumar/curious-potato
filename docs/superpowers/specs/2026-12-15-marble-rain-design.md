# Marble Rain: design

Date: 2026-12-15. Step 2 of the first design. The builder made the choices. Review them in the PR.

## Goal
Draw a line. Marbles fall on it, roll and ring.

## Approaches

| Approach | Trade-off | Result |
| --- | --- | --- |
| Own physics: circles and line segments | Small code, easy to test. No complex shapes. | Selected |
| A physics library | Better stacking. A large bundle for a small need. | Rejected |

## Behaviour
- Spud rides a cloud at the top and drops a marble each 1.1 s.
- A tap on the cloud drops a marble. A drag moves the cloud.
- A drag on an empty place draws a line.
- A tap on a line removes that line.
- A tap on an empty place drops a marble there.
- A line has a colour and a note from its length. A long line has a low note.
- A marble rings a line when it hits it. A marble that rolls does not ring.
- A hit line shakes and shines.
- A marble looks like a glass ball. A ribbon inside turns as it rolls.
- A line looks like a glossy candy stick with a soft shadow.
- WebGL2 draws the marbles and lines, on a canvas under the toy. Without WebGL2 they are flat.
- Two lines are on the screen at the start, so that the toy moves and rings with no action.
- The clear button removes all lines and marbles.
- The clear button does not empty the basket.
- Limits: 24 marbles and 40 lines. The oldest goes first. A marble goes after 20 s.
- With reduced motion, the cloud and the lines do not bob or shake.
- A resize moves the lines and marbles to the same relative places.

## Word basket
Added 2026-12-15.

- Each marble has a letter. A basket at the bottom catches marbles. A drag moves it.
- The basket has no limit. It shows its last 10 marbles and a count.
- The star button works when the caught letters give 10 or more words of 3 and 4 letters.
- A round lasts 120 s. The rain waits during a round.
- A word has 3 to 7 letters. A letter can be used more than once. A word counts once.
- Stars: 1 for 3 letters, 1 more for each more letter, 1 more for J, K, Q, V, W, X or Z.
- A word gets 5 stars at most.
- A finished round empties the basket. A closed round keeps the letters.
- The bag gives 2 vowels in each 5 letters. A letter does not come back for 4 marbles.
- Stars stay for one round only. The toy saves nothing.

### Word list
`marble-rain/words.txt` is the words of 3 to 7 letters from ENABLE, a public domain list.
It has some rare words. The toy loads it as a separate file.
