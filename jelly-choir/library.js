// The panel for songs and files. Words are fine here: a picture cannot name a song.
import { SONGS } from './songs.js';
import { parseTune } from './song.js';

const MAX_BYTES = 100_000;
const REPLACE = 'Tap again to replace your tune';

export function mountLibrary({ button, notes, onLoad, onSave, onDownload }) {
  const panel = document.createElement('div');
  panel.className = 'library';
  panel.id = 'library';
  panel.popover = 'auto';
  panel.setAttribute('aria-label', 'Songs and files');

  const add = (tag, text = '') => {
    const element = document.createElement(tag);
    element.textContent = text;
    panel.append(element);
    return element;
  };
  const item = (label, onClick) => {
    const element = add('button', label);
    element.type = 'button';
    element.addEventListener('click', onClick);
    return element;
  };

  // A tune that is on disk or built in can be replaced with no question.
  let kept = '';
  const unsaved = () => notes().length > 0 && JSON.stringify(notes()) !== kept;

  // Replacing your own work needs a second tap.
  let armed = null;
  let timer = 0;
  const disarm = () => {
    clearTimeout(timer);
    if (!armed) return;
    armed.element.textContent = armed.label;
    armed.element.classList.remove('armed');
    armed = null;
  };
  const careful = (label, act) => {
    const element = item(label, () => {
      if (armed?.element !== element && unsaved()) {
        disarm();
        armed = { element, label: element.textContent };
        element.textContent = REPLACE;
        element.classList.add('armed');
        timer = setTimeout(disarm, 4000);
        return;
      }
      disarm();
      status.textContent = '';
      act();
    });
    return element;
  };

  const load = (list) => {
    onLoad(list);
    kept = JSON.stringify(notes());
    panel.hidePopover();
  };
  const fail = (message) => { status.textContent = message; };

  add('h2', 'Songs');
  for (const { id, name, emoji } of SONGS) {
    const element = careful(name, async () => {
      try {
        const response = await fetch(`/songs/${id}.json`);
        const list = response.ok && parseTune(await response.text());
        if (list) return load(list);
      } catch { /* no network */ }
      fail('That song did not load.');
    });
    element.dataset.emoji = emoji;
  }

  add('h2', 'Your tune');
  const save = item('Save notes', () => {
    onSave();
    kept = JSON.stringify(notes());
  });
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json,application/json';
  input.hidden = true;
  input.addEventListener('change', async () => {
    const [chosen] = input.files;
    input.value = ''; // so that the same file can be chosen again
    if (!chosen) return;
    const list = chosen.size <= MAX_BYTES && parseTune(await chosen.text());
    if (list) load(list);
    else fail('That file is not a tune.');
  });
  careful('Load notes', () => input.click());
  const download = item('Download audio (WAV)', async () => {
    download.disabled = true;
    try {
      await onDownload();
    } catch {
      fail('This browser could not make the audio file.');
    }
    download.disabled = false;
  });
  const status = add('p');
  status.setAttribute('role', 'status');
  panel.append(input);

  panel.addEventListener('beforetoggle', (event) => {
    if (event.newState !== 'open') return;
    disarm();
    status.textContent = '';
    save.disabled = download.disabled = !notes().length;
  });
  document.body.append(panel);
  button.setAttribute('popovertarget', panel.id);
}
