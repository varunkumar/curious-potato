import { mountains } from '../shared/mountains.js';
import { scrollLayers } from '../shared/parallax.js';
import { $ } from '../shared/sky.js';

export function stage(world, sequence, widths, calm) {
  document.querySelector('main').dataset.world = world;
  $('art').innerHTML = mountains();
  scrollLayers($('art'));
  const positions = [135];
  for (const [j, action] of sequence.entries()) {
    const distance = ['Stop', 'Wait', 'Rest'].includes(action) ? 0 : world === 1 ? 244 : 220 + widths[j];
    positions.push(positions.at(-1) + distance);
  }
  const track = [...new Set(positions)]
    .map((x, j) => {
      const island =
        world === 1
          ? '<path fill="#49668e" d="M-90 34Q-90 0-55 0H55Q90 0 90 34L80 78H-80Z"/><rect x="-83" y="0" width="166" height="18" rx="9" fill="#bdeee3"/>'
          : `<path fill="${world === 2 ? '#674462' : '#a95f4d'}" d="M-110 8H110L96 150H-96Z"/>
   <rect x="-114" y="0" width="228" height="28" fill="#27735e" rx="14"/>
   <rect x="-114" width="228" height="15" fill="${world === 2 ? '#b7c990' : '#b7ed71'}" rx="8"/>
   <path stroke="#fff3c5" opacity=".38" stroke-width="8" stroke-linecap="round" d="M-80 52h20M15 73h29M70 43h15"/> `;
      const decoration =
        world === 2
          ? '<path stroke="#382343" stroke-width="5" d="M83 0V-86H55V-74"/><circle cx="55" cy="-60" r="30" fill="#ffe080" opacity=".25"/><rect x="42" y="-75" width="26" height="34" rx="9" fill="#ffd261" stroke="#744264" stroke-width="3"/>'
          : world === 0
            ? '<path stroke="#318258" stroke-width="5" d="M71 0v-18"/><path fill="#fff8d9" d="M71-26c-15-24-28 5-10 5-17 10 4 24 10 7 12 19 27-6 10-7 15-14-8-22-10-5"/><circle cx="71" cy="-21" r="6" fill="#ff9b34"/>'
            : '';
      return `<g transform="translate(${x} 252)">${island}${j === 0 ? '' : decoration}</g>`;
    })
    .join('');
  $('course').innerHTML = `<svg viewBox="0 0 900 360" preserveAspectRatio="none">
 <rect y="278" width="900" height="92" fill="${world === 1 ? '#268dc6' : '#248e9c'}"/>
 <path stroke="#b6f7ff" stroke-width="4" stroke-linecap="round" d="M0 285h900m-730 38h124m-225-18h40m450 25h130m80-20h90"/>
 <g id="track">${track}<g transform="translate(${positions.at(-1) - 56} 252)">
 <path d="M0 0V-126" stroke="#41254d" stroke-width="7"/><path fill="#ff5270" d="M4-126l88 24L4-75Z"/><circle cy="-126" r="7" fill="#fff2aa"/>
 </g></g></svg>`;
  const player = $('player'),
    camera = $('track');
  let motion, scroll;
  function stop() {
    motion?.cancel();
    scroll?.cancel();
    player.classList.remove('glide');
  }
  const lead = positions.map((x) => Math.min(198, (x - positions[0]) * 0.21));
  function offset(i) {
    return 135 + lead[i] - positions[i];
  }
  function place(i) {
    player.style.left = 15 + lead[i] / 9 + '%';
    camera.setAttribute('transform', 'translate(' + offset(i) + ' 0)');
  }
  function step(j, preview = false) {
    stop();
    const action = sequence[j];
    const still = positions[j] === positions[j + 1];
    if (!preview) place(j + 1);
    if (calm.matches || still) return;
    const leap = ['Jump', 'Glide', 'Tap', 'Hold'].includes(action);
    const duration = action === 'Glide' || action === 'Hold' ? 760 : 420;
    const rise = action === 'Glide' ? 135 : leap ? 105 : 26;
    const x = preview ? 0 : ((lead[j] - lead[j + 1]) * $('scene').clientWidth) / 900;
    player.classList.toggle('glide', action === 'Glide');
    const frames = Array.from({ length: 17 }, (_, i) => {
      const t = i / 16;
      return { translate: x * (1 - t) + 'px ' + -4 * rise * t * (1 - t) + '%' };
    });
    motion = player.animate(frames, { duration });
    motion.onfinish = () => player.classList.remove('glide');
    if (!preview)
      scroll = camera.animate(
        [j, j + 1].map((n) => ({ transform: 'translateX(' + offset(n) + 'px)' })),
        { duration },
      );
  }
  place(0);
  return { stop, step };
}
