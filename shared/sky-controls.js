export const icons = {
  Voice: '<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4m-4 0h8"/>',
  Pause: '<path d="M8 5v14M16 5v14"/>',
  Resume: '<path d="M6 3l14 9-14 9Z"/>',
  Retry: '<path d="M4 11a8 8 0 1 1 2 7M4 4v7h7"/>',
  Another: '<path d="M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3q2 0 4-3m4-6q2-3 4-3h3m-3-3 3 3-3 3"/>',
  'Next skill': '<path d="M5 5l10 7-10 7zM19 5v14"/>',
  'Fly up': '<path d="M12 20V4m-7 7 7-7 7 7"/>',
  'Fly down': '<path d="M12 4v16m-7-7 7 7 7-7"/>',
  Take: '<circle cx="12" cy="12" r="9"/><path d="m7 12 4 4 6-7"/>',
  Undo: '<path d="M4 9h10a6 6 0 0 1 0 12H9M9 4 4 9l5 5"/>',
};
export function setIcon(el, name) {
  el.classList.add('button');
  el.setAttribute('aria-label', name);
  el.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + icons[name] + '</svg>';
}
export const toolbarHelp = {
  heading: 'Game controls',
  items: [
    [icons.Voice, 'Turn voice control on or off. Tap Spud to see a hop.'],
    [icons.Pause, 'Pause the game and stop the microphone.'],
    [icons.Resume, 'Resume play. Select the microphone again for voice control.'],
    [icons.Retry, 'Try the same round again.'],
    [icons.Another, 'Get a new round for this skill.'],
    [icons['Next skill'], 'Go to the next skill.'],
  ],
};
