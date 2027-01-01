// Spud on a sundal seller's bicycle.
import { ring as oval, strip } from './kit.js';
import { head, wheel } from './spud.js';

const SHADE = '#b07a45', DEEP = '#8f6236', DARK = '#2d2d35', FRAME = '#d9542f';
const back = [62, 250], front = [198, 250], crank = [126, 250], seat = [104, 184], bar = [180, 168];

// `holes` are the open parts of the wheels, where the scene shows through. `track` is where the mark starts.
export const cycle = {
  w: 260, h: 300, anchor: 130, ground: 290, track: 198,
  holes: [[62, 250, 36], [198, 250, 36]],
  paint(cut, frame) {
    const { spin } = frame;
    const leg = (turn, color) => {
      const foot = [crank[0] + Math.cos(turn) * 20, crank[1] + Math.sin(turn) * 20];
      const knee = [(seat[0] + foot[0]) / 2 + 30, (seat[1] + foot[1]) / 2 - 10];
      cut(color, strip(12, [seat[0] + 6, seat[1] - 12], knee, foot));
      cut('#3a2a1c', oval(foot[0] + 4, foot[1], 13, 6));
    };
    leg(spin + Math.PI, DEEP); // the far leg, behind the frame
    for (const [x, y] of [back, front]) wheel(cut, x, y, 42, spin);
    for (const line of [[back, crank], [crank, seat], [seat, back], [crank, bar], [bar, seat], [bar, front]]) cut(FRAME, strip(9, ...line));
    cut(DARK, oval(seat[0] - 2, seat[1] - 4, 20, 6));
    cut(DARK, strip(7, bar, [bar[0] - 2, bar[1] - 22], [bar[0] + 18, bar[1] - 24]));
    head(cut, 112, 132, 1, frame);
    cut(SHADE, strip(11, [140, 166], [160, 164], [bar[0] + 2, bar[1] - 20])); // the arm to the handle
    leg(spin, SHADE);
  },
};
