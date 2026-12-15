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
- Limits: 24 marbles and 40 lines. The oldest goes first. A marble goes after 20 s.
- With reduced motion, the cloud and the lines do not bob or shake.
- A resize moves the lines and marbles to the same relative places.
