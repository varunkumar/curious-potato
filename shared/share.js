// The share button. It makes a PNG card of what the player made.
// Phones open the share sheet. Other browsers save the file.
import { track } from './analytics.js';
import { makeCard } from './share-card.js';
import { SITE } from './pages.js';

const SHARE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V4M8 8l4-4 4 4M5 13v6h14v-6"/></svg>';

export const slugOf = (name) => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// A canvas of WebGL is blank after its frame. Draw the card inside the next frame,
// after the toy has drawn, so that the picture is whole.
const nextFrame = (work) => new Promise((resolve, reject) => {
  requestAnimationFrame(() => { try { resolve(work()); } catch (error) { reject(error); } });
});

const toBlob = (canvas) => new Promise((resolve, reject) =>
  canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('No picture'))), 'image/png'));

function save(blob, name) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
}

function toast(message) {
  let box = document.querySelector('.toast');
  if (!box) {
    box = document.createElement('div');
    box.className = 'toast';
    box.setAttribute('role', 'status');
    document.body.append(box);
  }
  box.textContent = message;
  box.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => box.classList.remove('show'), 2200);
}

// `name` is the name of the toy. `capture()` returns the canvases to show, or `lines` is text to show.
// `caption` is a short line under the picture, or a function that returns it. `fill` is the color behind transparent canvases.
export function mountShare({ name, capture, lines, caption, fill }) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'button share';
  button.setAttribute('aria-label', 'Share');
  button.innerHTML = SHARE;
  let busy = false;

  button.addEventListener('click', async () => {
    if (busy) return;
    busy = true;
    try {
      const card = await nextFrame(() => makeCard({
        title: name, fill, caption: typeof caption === 'function' ? caption() : caption ?? '', sources: capture?.() ?? [], lines: lines?.() ?? [],
      }));
      const blob = await toBlob(card);
      const file = new File([blob], `${slugOf(name)}.png`, { type: 'image/png' });
      const data = { files: [file], title: `${name} | ${SITE.name}`, text: `${name} on Curious Potato`, url: `${SITE.url}/${slugOf(name)}/` };
      if (navigator.canShare?.(data)) {
        await navigator.share(data);
        track('share', { toy: name, method: 'sheet' });
      } else {
        save(blob, file.name);
        toast('Picture saved');
        track('share', { toy: name, method: 'download' });
      }
    } catch (error) {
      if (error?.name !== 'AbortError') toast('Could not make the picture');
    } finally {
      busy = false;
    }
  });
  document.body.append(button);
  return button;
}
