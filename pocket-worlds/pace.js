// Tells when the phone is too slow. It reads the real clock, because the loop caps its own step.
const SLOW = 40; // ms for one frame, under 25 frames per second
const FOR = 2000; // ms of slow frames
const STOP = 1000; // a longer gap is a stopped loop, not a slow frame

export function createPace() {
  let last = null;
  let slow = 0;
  return function frame(now) {
    const ms = last === null ? 0 : now - last;
    last = now;
    slow = ms > SLOW && ms < STOP ? slow + ms : 0;
    if (slow < FOR) return false;
    slow = 0;
    return true;
  };
}

// A phone gets hot, so it draws less. A desktop keeps the full picture. 0 fps means no limit.
export const limitsFor = (phone) => (phone ? { fps: 30, ratio: 1.5 } : { fps: 0, ratio: 2 });
export const isPhone = () => matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600;

// Gives the time to draw, in seconds, or 0 to skip this frame of the screen.
export function createGate(fps) {
  let waited = 0;
  return function gate(dt) {
    if (!fps) return dt;
    waited += dt;
    if (waited < 1 / fps - 0.002) return 0;
    const drawn = waited;
    waited = 0;
    return drawn;
  };
}
