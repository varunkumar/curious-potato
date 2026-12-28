// A reflected copy joins both edges of the landscape. Repeat the first
// panel after it so the camera can travel two full widths without a cut.
export function scrollLayers(art) {
  const ns = 'http://www.w3.org/2000/svg';
  for (const panel of art.querySelectorAll('[data-scroll]')) {
    const layer = document.createElementNS(ns, 'g');
    layer.classList.add('scenery');
    layer.style.setProperty('--period', panel.dataset.scroll + 's');
    panel.replaceWith(layer);
    layer.append(panel);
    for (const direction of [-1, 1]) {
      const copy = document.createElementNS(ns, 'use');
      copy.setAttribute('href', '#' + panel.id);
      copy.setAttribute('transform', 'translate(1800 0) scale(' + direction + ' 1)');
      layer.append(copy);
    }
  }
}
