export const submarine = `<svg viewBox="0 0 200 120" stroke="#25254e" stroke-width="5" stroke-linejoin="round">
<path fill="#f96b43" d="M62 48 19 18 26 69 18 101 66 81Z"/>
<path fill="none" d="M95 40V13H117" stroke-width="10"/>
<path fill="#ffdf70" d="M66 51V28Q67 23 75 23H114Q127 25 136 44"/>
<path fill="#ffad29" d="M17 64Q38 31 118 32Q174 32 191 64Q177 101 114 100Q36 100 17 64Z"/>
<path fill="#fb6c42" d="M26 79H179Q160 100 114 100Q55 100 26 79Z"/>
<path fill="#fff1a4" d="M87 68 35 111 96 99 125 68Z"/>
<circle cx="148" cy="60" r="25" fill="#fff2c8"/><circle cx="148" cy="60" r="18" fill="#6eddee"/>
<path d="M139 61Q141 51 151 51" stroke="#fff" stroke-linecap="round" fill="none"/>
<circle cx="71" cy="54" r="8" fill="#70dcef"/><circle cx="99" cy="54" r="8" fill="#70dcef"/>
<path id="propeller" d="M14 65Q-2 25 16 32Q27 37 14 65Q30 103 13 98Q1 95 14 65" fill="#ffe974"/>
</svg>`;

export function ocean() {
  return `<svg viewBox="0 0 900 360" preserveAspectRatio="none" aria-hidden="true">
  <path id="sea-cloud" data-scroll="115" fill="white" opacity=".75" d="M55 95q7-20 40-15q25-48 64-7q43-7 52 22Zm425 15q18-29 47-18q32-48 72 0q48-5 62 18Z"/>
  <path id="islands" data-scroll="165" fill="#4696a0" d="M0 181V170Q31 167 68 144T139 150Q163 166 199 151T276 161Q302 174 324 181M579 181Q669 169 727 134T827 132Q866 158 900 150V181"/>
  <path id="waves" data-scroll="58" d="M0 180${'q15-5 30 0t30 0'.repeat(15)}" stroke="white" stroke-width="4" fill="none"/>
  <path fill="#aaffe8" opacity=".2" d="M350 182L265 358H355L400 182ZM435 182L390 360H419L455 182Z"/>
  <path id="reef" data-scroll="82" fill="#154a78" d="M0 260Q95 353 220 308T450 310T750 300L900 235V360H0Z"/>
  <path id="seabed" data-scroll="44" fill="#1a305d" d="M0 310Q270 287 380 339T900 282V360H0Z"/>
  </svg><div class="marine">${marineLife()}</div>`;
}

function marineLife() {
  const bubbles = Array.from({ length: 34 }, (_, i) => {
    const size = 4 + ((i * 7) % 13);
    return `<i class="bubble" style="left:${[11, 43, 67, 87][i % 4] + Math.sin(i * 4) * 5}%;top:${((i * 37) % 84) + 6}%;width:${size}px;--rise:${6 + (i % 6)}s;--delay:-${(i * 1.618) % 11}s"></i>`;
  });
  const fish = Array.from({ length: 8 }, (_, i) => {
    const id = 'scales' + i;
    const gold = i % 3 === 0;
    const fin = gold ? '#f68a3f' : '#267e9c';
    return `<div class="fish ${i < 4 ? 'east' : 'west'}" style="--depth:${[20, 31, 22, 38, 49, 58, 30, 54][i]}%;--size:${48 + ((i * 7) % 39)}px;--delay:-${i * 3.3}s;--pace:${i < 4 ? 26 : 32}s;--face:${i < 4 ? 1 : -1};--beat:${0.34 + i * 0.027}s">
      <svg viewBox="0 0 100 56">
      <defs><linearGradient id="${id}" x2="0" y2="1">
        <stop stop-color="${gold ? '#a44d2c' : '#164669'}"/>
        <stop offset=".4" stop-color="${gold ? '#ffb249' : '#43b6bf'}"/>
        <stop offset=".82" stop-color="${gold ? '#ffe5a2' : '#bde8df'}"/>
        <stop offset="1" stop-color="#fffce9"/>
      </linearGradient></defs>
      <g fill="${fin}" stroke="#15455e" stroke-width="1" stroke-linejoin="round">
        <path class="tail" d="M28 26Q12 12 2 12L9 28 2 44Q10 44 28 30Z"/>
        <path d="M36 19Q45 8 62 4L67 16ZM35 37L47 49 54 41Z"/>
        <path fill="url(#${id})" d="M21 26C37 24 48 8 68 13Q83 15 96 28Q82 45 60 43C44 42 36 31 21 30Z"/>
        <path opacity=".65" d="M66 29Q58 30 50 37Q63 37 66 29"/>
      </g>
      <path fill="none" stroke="#133952" stroke-width="2" opacity=".54" d="M71 17Q62 30 73 38M41 21Q46 23 46 30M53 16Q58 19 57 27M93 30l-6 1"/>
      <path fill="none" stroke="white" stroke-width="1.3" opacity=".6" d="M36 27Q54 19 66 22"/>
      <circle cx="81" cy="23" r="4.5" fill="#fff2bd"/><circle cx="81" cy="23" r="3" fill="#102741"/><circle cx="82" cy="22" r="1" fill="white"/>
      </svg></div>`;
  });
  return bubbles.join('') + fish.join('');
}

export function splash(scene, player, diving) {
  const box = player.getBoundingClientRect();
  const hull = player.querySelector(diving ? '.helicopter' : 'svg:last-child').getBoundingClientRect();
  const spray = document.createElement('div');
  spray.className = 'splash';
  spray.setAttribute('aria-hidden', 'true');
  spray.style.left = hull.left + hull.width / 2 - scene.getBoundingClientRect().left + 'px';
  spray.style.width = box.width * 0.4 + 'px';
  scene.append(spray);
  const ring = document.createElement('i');
  spray.append(ring);
  const ripple = ring.animate(
    [
      { transform: 'scale(.4)', opacity: 1 },
      { transform: 'scale(2.6)', opacity: 0 },
    ],
    { duration: 820, easing: 'ease-out' },
  );
  ripple.onfinish = () => spray.remove();
  for (let j = 0; j < 16; j++) {
    const drop = document.createElement('b');
    const side = j % 2 ? 1 : -1;
    const height = (diving ? 21 : 32) + Math.random() * 26;
    const reach = side * (16 + Math.random() * box.width * 0.26);
    drop.style.width = 3 + Math.random() * 6 + 'px';
    spray.append(drop);
    const frames = Array.from({ length: 21 }, (_, n) => {
      const t = n / 20;
      const x = side * box.width * 0.09 + reach * t;
      const y = -4 * height * t * (1 - t);
      return {
        transform: `translate(${x}px,${y}px) rotate(${side * 35 * (1 - 2 * t)}deg)`,
        opacity: Math.min(1, 4 * (1 - t)),
      };
    });
    drop.animate(frames, { duration: 430 + height * 5 });
  }
}
