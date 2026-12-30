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
