const LOOK = '<path d="M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z"/>';
const CAMERA = '<path d="M3 8h4l2-3h6l2 3h4v11H3zM12 10a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z"/>';
const LAYERS = '<path d="M12 3 2 8l10 5 10-5zM2 13l10 5 10-5"/>';
const COPY = '<path d="M9 9h11v11H9zM5 15H4V4h11v1"/>';
const SOUND = '<path d="M4 9v6h4l5 4V5L8 9zM16 9q2 3 0 6"/>';
const SCENE = '<path d="M3 19l6-9 4 6 3-4 5 7z"/>';
const HORN = '<path d="M4 10v4h3l7 4V6l-7 4zM17 9q2 3 0 6"/>';
const HOME = '<path d="M3 11.5 12 4l9 7.5M6 10v10h12V10"/>';

export const HELP = {
  title: 'How to play Pocket Worlds',
  sections: [
    {
      heading: 'Build a picture',
      items: [
        [SCENE, 'Tap the name at the top and pick a scene.'],
        [LOOK, 'Open Controls. In Style, pick how it is drawn. Each style starts plain.'],
        [LAYERS, 'In Layers, Light and Motion, switch effects on. Sliders tune them.'],
        [CAMERA, 'In Camera, pick a view, distance, turn and tilt.'],
        [LOOK, 'Drag the picture to look around. Pinch to zoom. Double tap to reset.'],
      ],
    },
    {
      heading: 'Buttons',
      items: [
        [COPY, 'Copy a prompt that describes the picture, for an AI helper.'],
        [HORN, 'Sound the horn.'],
        [SOUND, 'Turn all sounds off or on.'],
        [HOME, 'Go back to all the toys.'],
      ],
    },
  ],
};
