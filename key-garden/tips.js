const actions = {
  reset: 'Reset view · Return to playing',
  orbit: 'Rotate keyboard · Drag to turn and tilt',
  midi: 'Yamaha MIDI · Connect USB keyboard',
  mic: 'Casio microphone · Detect single notes',
};
const active = {
  orbit: 'Return to playing', midi: 'Disconnect MIDI', mic: 'Stop listening',
  hold: 'Release sustain', record: 'Finish recording', repeat: 'Stop loop',
  Mute: 'Unmute',
};

export function mountTips() {
  const tip = document.createElement('div');
  tip.id = 'garden-tip';
  tip.role = 'tooltip';
  tip.hidden = true;
  let target;
  function hide() {
    target?.removeAttribute('aria-describedby');
    target = null;
    tip.hidden = true;
  }
  function show(event) {
    if (event.pointerType === 'touch' || event.buttons) return;
    const control = event.target.closest('button, a.button, select');
    if (!control || control === target) return;
    hide();
    const name = control.ariaLabel;
    const action = control.ariaPressed === 'true' && active[control.id || name];
    tip.textContent = action || control.dataset.tip || actions[control.id] || name;
    (control.closest('dialog') || document.body).append(tip);
    target = control;
    control.setAttribute('aria-describedby', tip.id);
    tip.hidden = false;
    const box = control.getBoundingClientRect();
    const left = box.left + (box.width - tip.offsetWidth) / 2;
    tip.style.left = Math.max(5, Math.min(innerWidth - tip.offsetWidth - 5, left)) + 'px';
    tip.style.top = (box.top > tip.offsetHeight + 12 ? box.top - tip.offsetHeight - 7 : box.bottom + 7) + 'px';
  }
  document.addEventListener('pointerover', show);
  document.addEventListener('focusin', show);
  document.addEventListener('pointerout', event => {
    if (!target?.contains(event.relatedTarget)) hide();
  });
  for (const type of ['pointerdown', 'focusout', 'keydown', 'resize', 'blur']) {
    window.addEventListener(type, hide);
  }
}
