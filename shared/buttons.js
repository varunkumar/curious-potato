import { watchTooltips } from './tooltips.js';

const HOME = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11.5 12 4l9 7.5M6 10v10h12V10"/></svg>';
const SPEAKER = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9z"/><path class="waves" d="M16 9q2 3 0 6M18.5 6.5q4 5.5 0 11"/><path class="cross" d="m16 9 6 6m0-6-6 6"/></svg>';

export function mountHome() {
  const home = document.createElement('a');
  home.href = '/';
  home.className = 'button home';
  home.setAttribute('aria-label', 'Home');
  home.title = 'Home';
  home.innerHTML = HOME;

  document.body.prepend(home);
  watchTooltips();
}

export function mountButtons(sound) {
  mountHome();
  const mute = document.createElement('button');
  mute.type = 'button';
  mute.className = 'button mute';
  mute.setAttribute('aria-label', 'Mute');
  mute.title = 'Mute';
  mute.setAttribute('aria-pressed', String(sound.isMuted()));
  mute.innerHTML = SPEAKER;
  mute.addEventListener('click', () => {
    sound.setMuted(!sound.isMuted());
    mute.setAttribute('aria-pressed', String(sound.isMuted()));
  });

  document.body.append(mute);

  // Browsers start audio only in a user gesture. A touch counts at pointerup, a mouse at pointerdown.
  for (const type of ['pointerdown', 'pointerup', 'keydown']) {
    window.addEventListener(type, () => sound.unlock(), { capture: true });
  }
}
