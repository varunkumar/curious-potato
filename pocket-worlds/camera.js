// The camera angles, in rider space: the vehicle faces -z and Spud sits at the seat.
export const CAMERAS = [
  { id: 'chase', label: 'Chase', phrase: 'chase camera that follows close behind the subject' },
  { id: 'side', label: 'Side', phrase: 'side tracking shot that moves beside the subject' },
  { id: 'low', label: 'Low', phrase: 'low hero shot that looks up at the subject from ground level, wide lens' },
  { id: 'high', label: 'High', phrase: 'high three-quarter view that looks down on the subject like a model on a table, long lens' },
  { id: 'top', label: 'Top', phrase: 'top-down view that looks straight down on the layout' },
  { id: 'iso', label: 'Isometric', phrase: 'isometric view, fixed tilt, orthographic with no perspective' },
  { id: 'orbit', label: 'Orbit', phrase: 'slow orbit that circles around the subject' },
];

const SEAT = [0, 1.05, -0.35];
const VIEWS = {
  chase: { position: [0, 3.3, 5.6], target: [0, 1, -2], fov: 55 },
  side: { position: [6.5, 1.8, -0.35], target: [0, 1, -0.35], fov: 42 },
  low: { position: [1.3, 0.35, -4], target: [0, 1.2, 0], fov: 60 },
  high: { position: [4.6, 7.4, 6], target: [0, 0.6, -1.6], fov: 34 },
  top: { position: [0, 12, 0.9], target: [0, 0, -0.8], fov: 40 },
  iso: { position: [5, 8.05, -7.35], target: [-2, 1.05, -0.35], fov: 30 },
};
const ORBIT = 0.4; // radians in one second

export function viewOf(id, t = 0, { seat = SEAT, views = {} } = {}) {
  const view = views[id] ?? VIEWS[id] ?? {
    position: [seat[0] + Math.sin(t * ORBIT + 0.6) * 6, seat[1] + 1.8, seat[2] - Math.cos(t * ORBIT + 0.6) * 6],
    target: seat,
    fov: 45,
  };
  // The angles for the picture of Spud, who faces -z. With no perspective, only the direction counts.
  const from = id === 'iso' ? view.target : seat;
  const [dx, dy, dz] = view.position.map((value, i) => value - from[i]);
  return { ...view, ortho: id === 'iso', yaw: Math.atan2(-dx, -dz), pitch: Math.atan2(dy, Math.hypot(dx, dz)) };
}
