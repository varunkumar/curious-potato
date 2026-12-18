const eye = '<path d="M2 12Q12 -2 22 12Q12 26 2 12Z"/><circle cx="12" cy="12" r="3"/>';
const again = '<path d="M4 12a8 8 0 1 1 3 6M4 5v7h7"/>';
export const sections = [
  { heading: 'Watch the flock', items: [
    [eye, 'One bird stays still.'],
    [eye, 'The clock counts up until you find the bird. There is no time limit.'],
    [eye, 'Find it on your first try for a special message.'],
    [eye, 'The other birds hop and come back. Watch for a few seconds.'],
    [eye, 'Tap the title to hear birdsong. Use the speaker to mute all sounds.'],
    [eye, 'Press Pause to stop the hops. Press Play to continue.'],
    [eye, 'With reduced motion, press Play to see one set of hops.'],
    [eye, 'Tap the bird that stays still.'],
  ] },
  { heading: 'Try again', items: [
    [again, 'A coral ring marks a moving bird for a few seconds. Try another bird.'],
    [again, 'A gold star marks the correct bird. Tap the round arrow for a new flock.'],
  ] },
];
