// The help button and its panel. Each toy gives its own instructions.

const svg = (paths) => `<svg viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`;
const QUESTION = svg('<path d="M8.500 9a3.500 3.500 0 1 1 5.200 3c-1.200.700-1.700 1.300-1.700 2.500M12 19v.010"/>');
const CLOSE = svg('<path d="M6 6l12 12M18 6 6 18"/>');

// `sections` is a list of { heading, items }. An item is [SVG paths, text].
// `onOpen` runs before the panel opens.
export function mountHelp({ title, sections, onOpen }) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'button help';
  button.setAttribute('aria-label', 'Help');
  button.title = 'Help';
  button.innerHTML = QUESTION;

  const dialog = document.createElement('dialog');
  dialog.className = 'guide';
  dialog.setAttribute('aria-labelledby', 'guide-title');
  dialog.setAttribute('closedby', 'any');
  dialog.innerHTML = `
    <header>
      <h1 id="guide-title">${title}</h1>
      <button type="button" class="button shut" aria-label="Close" title="Close" autofocus>${CLOSE}</button>
    </header>
    <div class="pages">${sections.map(({ heading, items }) => `
      <h2>${heading}</h2>
      <ul>${items.map(([icon, text]) => `<li>${svg(icon)}<span>${text}</span></li>`).join('')}</ul>`).join('')}
    </div>`;
  dialog.querySelector('.shut').addEventListener('click', () => dialog.close());

  // Safari does not have `closedby`: close on a press and a release outside the panel.
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const outside = (event) => {
      const box = dialog.getBoundingClientRect();
      return event.clientX < box.left || event.clientX > box.right
        || event.clientY < box.top || event.clientY > box.bottom;
    };
    let pressedOutside = false;
    dialog.addEventListener('pointerdown', (event) => { pressedOutside = outside(event); });
    dialog.addEventListener('pointerup', (event) => { if (pressedOutside && outside(event)) dialog.close(); });
  }

  button.addEventListener('click', () => {
    onOpen?.();
    dialog.showModal();
    dialog.querySelector('.pages').scrollTop = 0;
  });

  document.body.append(button, dialog);
  return { get isOpen() { return dialog.open; } };
}
