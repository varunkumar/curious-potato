// One set of pictures for the buttons and for the notes on the lines.
export const ICONS = {
  // A singing jelly blob.
  voice: '<circle cx="12" cy="12" r="9"/><path class="solid" d="M9 8.500a1.300 1.300 0 1 0 .1 0zm6 0a1.300 1.300 0 1 0 .1 0zm-3 5a2.800 3 0 1 0 .1 0z"/>',
  piano: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M9 13v6M15 13v6"/><path class="solid" d="M7.5 5h3v8h-3zm6 0h3v8h-3z"/>',
  xylophone: '<path d="M5 4v16M9.5 6v12M14 7v10M18.5 8v8M3 9l18 2M3 16l18-2"/>',
  bell: '<path d="M6 17c1.500-2 1-9 6-11 5 2 4.500 9 6 11zM12 6V3M10 20h4"/>',
  sitar: '<circle cx="7.5" cy="16.500" r="5"/><path d="M11 13 20 4M17 3l4 4M6 18l2-2"/>',
  bansuri: '<path d="M3 18 18 3l3 3L6 21z"/><path class="solid" d="M8 15.8a1.1 1.1 0 1 0 .1 0zm3-3a1.1 1.1 0 1 0 .1 0zm3-3a1.1 1.1 0 1 0 .1 0z"/>',
  tabla: '<ellipse cx="8" cy="9" rx="5" ry="2"/><path d="M3 9c0 6 1 10 5 10s5-4 5-10"/><ellipse cx="17.500" cy="13" rx="3.500" ry="1.500"/><path d="M14 13c0 4 1 6 3.500 6s3.500-2 3.500-6"/>',
  harmonium: '<rect x="3" y="11" width="18" height="9" rx="1"/><path d="M7 15v5M11 15v5M15 15v5M3 15h18M4 11l3-6 3 6 3-6 3 6 3-6"/>',
  // A concert flute: level, with keys, and music from the far end.
  flute: '<rect x="2" y="13" width="20" height="4" rx="2"/><path d="M5 13v4M10 13v-2M13.500 13v-2M17 13v-2M17 8V3l4 1"/><circle class="solid" cx="15.500" cy="8" r="1.700"/>',
  // Three notes that sound together, and a drum with its sticks.
  chords: '<path d="M15 19V2l5 3.500"/><ellipse class="solid" cx="11.500" cy="7" rx="4" ry="2.100"/><ellipse class="solid" cx="11.500" cy="13" rx="4" ry="2.100"/><ellipse class="solid" cx="11.500" cy="19" rx="4" ry="2.100"/>',
  beat: '<ellipse cx="12" cy="13" rx="8" ry="3"/><path d="M4 13v5c0 1.700 3.600 3 8 3s8-1.300 8-3v-5M5 3l6 9M19 3l-6 9"/>',
  songs: '<path d="M9 18V6l11-2v12"/><circle class="solid" cx="6.5" cy="18" r="2.500"/><circle class="solid" cx="17.500" cy="16" r="2.500"/>',
  record: '<circle class="solid" cx="12" cy="12" r="7"/>',
  play: '<path class="solid" d="M7 4.500v15L20 12z"/>',
  stop: '<rect class="solid" x="6" y="6" width="12" height="12" rx="2"/>',
  clear: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5"/>',
};

// The pictures as images, so that the canvas can draw them.
export function iconImages(names, color) {
  return Object.fromEntries(names.map((name) => {
    const image = new Image();
    image.src = 'data:image/svg+xml,' + encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="72" height="72" fill="none" '
      + `stroke="${color}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">`
      + `<style>.solid{fill:${color};stroke:none}</style>${ICONS[name]}</svg>`);
    return [name, image];
  }));
}
