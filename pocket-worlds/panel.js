// The controls, made with Tweakpane. One closed pane with a folder for each choice.
import { Pane } from 'tweakpane';
import { GROUPS, LOOKS } from './layers.js';
import { camerasOf, looksFor } from './prompt.js';
import { TUNE } from './tune.js';

const options = (list, text) => Object.fromEntries(list.map((item) => [item[text], item.id]));
const FOLDERS = ['Style', 'Layers', 'Light', 'Camera', 'Motion'];
const folderOf = (group) => ({ light: 'Light', motion: 'Motion' })[group] ?? 'Layers';

// `on` has style(id), camera(id), layer(id), tune(), reset() and copy().
export function createPanel(container, on) {
  const values = { ...TUNE };
  const open = new Set();
  let pane = null;
  let rows = '';
  let shown = false; // the whole pane starts closed

  // Builds the pane again for a new state. It keeps what was open.
  function show(state, { others, lacks = [] } = {}) {
    // A new pane only when the rows change, so a tap is never lost.
    const next = [state.look, state.scene, others, ...lacks].join();
    if (next === rows) return;
    rows = next;
    pane?.dispose();
    pane = new Pane({ container, title: 'Controls', expanded: shown });
    pane.on('fold', (event) => { if (event.target === pane) shown = event.expanded; });
    const look = LOOKS.find((l) => l.id === state.look);
    const params = { style: state.look, view: state.camera };
    const folders = Object.fromEntries(FOLDERS.map((title) => {
      const folder = pane.addFolder({ title, expanded: open.has(title) });
      folder.on('fold', (event) => (event.expanded ? open.add(title) : open.delete(title)));
      return [title, folder];
    }));
    const list = (folder, key, label, items, text, change) => folder.addBinding(params, key, { label, options: options(items, text) }).on('change', ({ value }) => change(value));
    list(folders.Style, 'style', 'Style', looksFor(state.scene), 'name', on.style);
    if (!look.flat) list(folders.Camera, 'view', 'View', camerasOf(state.scene), 'label', on.camera);

    for (const group of GROUPS) {
      for (const layer of look.layers.filter((l) => l.group === group.id && !lacks.includes(l.id))) {
        params[layer.id] = state.on.includes(layer.id);
        const label = layer.id === 'traffic' ? others : layer.label;
        folders[folderOf(group.id)].addBinding(params, layer.id, { label }).on('change', () => on.layer(layer.id));
      }
    }
    const slider = (folder, key, label, min, max, step) => folder.addBinding(values, key, { label, min, max, step }).on('change', on.tune);
    slider(folders.Light, 'brightness', 'Brightness', 0.4, 2, 0.05);
    slider(folders.Camera, 'zoom', 'Distance', 0.45, 2.2, 0.05);
    if (!look.flat) {
      slider(folders.Light, 'sun', 'Sun turn', -180, 180, 5);
      slider(folders.Light, 'glow', 'Glow strength', 0, 2, 0.05);
      slider(folders.Camera, 'turn', 'Turn', -180, 180, 5);
      slider(folders.Camera, 'tilt', 'Tilt', -25, 50, 1);
    }
    params.pace = values.speed;
    const pace = folders.Motion.addBinding(params, 'pace', { label: 'Pace', options: { Stop: 0, Slow: 0.35, Normal: 1, Fast: 2.2 } });
    const fine = slider(folders.Motion, 'speed', 'Speed', 0, 3, 0.05);
    pace.on('change', ({ value }) => { values.speed = value; fine.refresh(); on.tune(); });
    pane.addButton({ title: 'Reset sliders' }).on('click', () => {
      Object.assign(values, TUNE);
      params.pace = TUNE.speed;
      pane.refresh();
      on.reset();
    });
  }

  return { show, values, get height() { return container.offsetHeight; } };
}
