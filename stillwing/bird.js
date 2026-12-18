const colors = [
  ['#60e6ff','#006acd','#102457','#ffb328','#d54a10'],
  ['#ff9b70','#ef3035','#67172f','#ffcc66','#e63322'],
  ['#b4ee49','#159866','#073e45','#fff36b','#f99815'],
  ['#bfa0ff','#7141c3','#31195b','#ff96ae','#b82962'],
  ['#fff790','#ffb000','#522b2a','#ffee42','#f87813'],
];

export function plumage({ color, facing }, i) {
  const [light, mid, dark, breast, shade] = colors[color];
  return `<svg viewBox="0 0 100 100" aria-hidden="true" overflow="visible">
    <defs>
      <radialGradient id="cap${i}" cx=".7" cy=".1" r=".86">
        <stop stop-color="${light}"/><stop offset=".55" stop-color="${mid}"/><stop offset="1" stop-color="${dark}"/>
      </radialGradient>
      <radialGradient id="chest${i}" cx=".8" cy=".24" r=".77">
        <stop stop-color="#fffada"/><stop offset=".36" stop-color="${breast}"/>
        <stop offset=".72" stop-color="${shade}"/><stop offset="1" stop-color="${dark}"/>
      </radialGradient>
    </defs>
    <g transform="translate(50 0) scale(${facing} 1) translate(-50 0)">
      <ellipse cx="52" cy="80" rx="18" ry="2" fill="#291818" opacity=".32"/>
      <path stroke="#46252a" stroke-width="1.7" fill="none" d="M58 65l1 12-5 3m5-3q8 0 8 4M48 65l-3 12-6 3m6-3q7 0 7 4"/>
      <path fill="${dark}" d="M39 47L3 75l10-1-7 7q15-3 39-21Z"/>
      <path fill="${mid}" d="M41 49L6 74l10-3Z"/>
      <path fill="url(#chest${i})" d="M23 59Q36 38 52 33L77 38C72 47 83 54 70 66Q53 82 23 59"/>
      <path fill="url(#cap${i})" d="M22 59Q34 42 46 36C51 11 80 17 78 37Q72 49 55 43L45 58Z"/>
      <path fill="${dark}" d="M78 31L55 34Q59 43 76 40L81 35Z"/>
      <path fill="#fff6df" d="M76 39Q64 43 55 37Q67 53 76 39"/>
      <path fill="#1b1622" d="M77 31L93 36L77 39Z"/>
      <path fill="#ffd080" d="M77 32L91 36L77 35Z"/>
      <circle cx="70" cy="32" r="4" fill="#100f19" stroke="#ffd98a" stroke-width=".8"/>
      <circle cx="71" cy="30.6" r="1.3" fill="white"/>
      <path fill="url(#cap${i})" d="M16 65C26 59 38 34 55 42S51 69 16 65"/>
      <path fill="${dark}" d="M16 65Q37 57 43 48L57 54Q44 68 16 65"/>
      <path fill="none" stroke="${light}" stroke-linecap="round" d="M24 63Q41 57 45 51M31 64Q47 59 50 53M41 63L55 55M41 47l3-2m3 3 4-3m2 4 3-2"/>
      <path fill="#fff9df" d="M37 51Q49 56 61 49Q55 60 37 51"/>
      <path fill="none" stroke="#fff7d1" opacity=".6" stroke-linecap="round" d="M69 51l-1 3m5-5-1 3m-7 3-1 2m5 1-2 3m-8-34q4-4 9-4"/>
    </g>
  </svg>`;
}
