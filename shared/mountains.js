// Rounded ridgelines, with smaller variations on the nearer slopes.
function ridge(points, roughness) {
  const path = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [x, y] = points[i],
      [next, top] = points[i + 1];
    for (let j = x; j < next; j += 2) {
      const t = (j - x) / (next - x);
      const h = y + (top - y) * t * t * (3 - 2 * t);
      const edge = Math.sin(j * 0.17) + 0.52 * Math.sin(j * 0.53) + 0.24 * Math.sin(j * 1.37);
      path.push(j + ',' + (h + edge * roughness).toFixed(1));
    }
  }
  return 'M' + path.join(' ') + ' L902 360 H-2Z';
}

export function mountains() {
  const far = ridge(
    [
      [-2, 195],
      [54, 160],
      [93, 167],
      [196, 100],
      [248, 133],
      [272, 128],
      [363, 177],
      [461, 131],
      [491, 143],
      [582, 88],
      [647, 130],
      [666, 125],
      [755, 177],
      [848, 139],
      [902, 163],
    ],
    1.3,
  );
  const middle = ridge(
    [
      [-2, 151],
      [42, 157],
      [131, 202],
      [182, 192],
      [314, 226],
      [393, 207],
      [517, 230],
      [660, 167],
      [711, 179],
      [809, 131],
      [902, 153],
    ],
    1.25,
  );
  const near = ridge(
    [
      [-2, 217],
      [84, 228],
      [182, 255],
      [282, 249],
      [449, 285],
      [607, 253],
      [652, 258],
      [830, 204],
      [902, 216],
    ],
    0.75,
  );
  return `<svg viewBox="0 0 900 360" preserveAspectRatio="none" aria-hidden="true">
    <defs>
      <linearGradient id="rock" x2="0" y2="1"><stop stop-color="#7891ac"/><stop offset=".42" stop-color="#c9dedc"/></linearGradient>
      <linearGradient id="hills" x2="0" y2="1"><stop stop-color="#477c89"/><stop offset=".65" stop-color="#93c6ad"/></linearGradient>
      <linearGradient id="pines" x2="0" y2="1"><stop stop-color="#286a68"/><stop offset="1" stop-color="#153e52"/></linearGradient>
      <clipPath id="summits"><path d="${far}"/></clipPath>
    </defs>
    <g id="cloud-bank" data-scroll="115" fill="#fff" opacity=".68">
      <path d="M-10 80Q35 69 52 70C75 41 111 47 121 65Q166 58 196 80Z"/>
      <path d="M600 69Q643 56 666 61Q701 35 734 57Q755 54 799 69Z"/>
    </g>
    <g id="peaks" data-scroll="190"><path fill="url(#rock)" d="${far}"/>
    <g clip-path="url(#summits)">
      <path fill="#526c91" opacity=".42" d="M196 100Q176 135 143 150L100 205L25 200V80ZM582 88L550 141L497 152L443 191L358 179V66Z"/>
      <path fill="#f4f7ed" d="M119 145L165 126L154 137L183 119L196 125L207 115L242 139L231 125L278 142L306 78L113 72ZM497 151L547 118L533 140L566 111L577 119L584 103L611 130L607 115L658 146V58H491Z"/>
    </g>
    </g><path id="ridges" data-scroll="103" fill="url(#hills)" d="${middle}"/>
    <path fill="#c3dfcd" opacity=".3" d="M0 169Q230 248 402 208T900 169V300H0Z"/>
    <path fill="#61b9bd" d="M0 268H900V360H0Z"/>
    <path id="forest" data-scroll="68" fill="url(#pines)" d="${near}"/>
    <path id="meadow" data-scroll="42" fill="#489898" d="M0 307Q180 285 391 313T900 280V360H0Z"/>
  </svg>`;
}
