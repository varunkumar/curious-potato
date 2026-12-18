# UI rules

All toy pages look and work the same way. The tests in `tests/e2e/consistency.spec.js` check these rules.

## Buttons and tooltips

- Buttons are icons with an `aria-label`.
- Each icon button has a tooltip: a `title` with the same text as the `aria-label`.
- `shared/tooltips.js` sets the `title` for you. Do not write a different `title`.
- Use the `button` class from `shared/base.css`. The icons are 24 x 24 SVG paths with a 2.2 stroke.
- Corner places:
  - Home is top left. Mute is top right.
  - Help is below Mute. Share is below Help.
  - A toy puts its own buttons in other places and never on top of these.

## Help

- Instructions are only in the help panel (`shared/help.js`), behind the help button.
- Each toy has a `help.js`. Update it when a control changes.
- The panel title is `How to play <Toy name>`.
- A help item shows the same icon as the control that it names.

## Page content

- Each toy page shows the name of the toy and Spud, as the home page does.
- Each page has one `h1`. A page that shows its name in a picture gets a hidden `h1` from the build.
- Use `.sr-only` for text that only screen readers need.

## Share

- A toy with a result has a share button: `mountShare` in `shared/share.js`.
- The button makes a PNG card. A phone opens the share sheet. A desktop browser saves the file.
- A toy with no result (Key Garden, Song Bloom) has no share button.
- A WebGL canvas is blank after its frame. `mountShare` reads the canvases in the next frame.
