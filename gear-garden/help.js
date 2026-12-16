const gear = '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/>';
const arrow = '<path d="M12 21V3m-7 7 7-7 7 7"/>';
export const sections = [
  { heading: 'Grow flowers', items: [
    [arrow, 'Drag a gear from the tray to a peg.'],
    [gear, 'Or tap an empty peg to add a gear.'],
    [gear, 'Connect gears to the gold gear beside Spud.'],
    [arrow, 'Reach the top pegs to open the flowers.'],
  ] },
  { heading: 'Change the garden', items: [
    [arrow, 'Drag a gear to another empty peg.'],
    [gear, 'Tap a gear to remove it.'],
    [arrow, 'Drag the red handle in a circle to turn the gears.'],
    [gear, 'Tap the gold crank to reverse it. With reduced motion, tap to turn it one step.'],
    [arrow, 'In 3D, tap Rotate garden. Drag in any direction to look around. Tap the button again to play.'],
  ] },
];
