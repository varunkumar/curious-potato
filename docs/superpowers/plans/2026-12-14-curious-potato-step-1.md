# Curious Potato step 1: plan

Status: done. This is a short record. The code and the tests are the source of truth.

Spec: `docs/superpowers/specs/2026-12-14-curious-potato-design.md`

## Goal

Build the base site, Spud and Jelly Choir. Serve them at https://curious-potato.varunkumar.dev.

## Architecture

- Vite builds one HTML page for each toy, so each toy gets its own bundle.
- Shared modules in `shared/` give sound, touch input, canvas setup, buttons and Spud.
- Toy logic is pure JavaScript with no DOM, so Vitest can test it.
- Cloudflare Workers static assets serve `dist/`.

## Constraints

- No runtime UI framework, accounts, backend, scores, menus or text instructions in a toy.
- Sound starts after the first tap. A mute button is always on a toy page.
- With reduced motion, stop idle motion and make the wobble half as large. Touch reactions stay.
- `robots.txt` follows RFC 9309. `sitemap.xml` lists only live pages.

## Cases to check

1. Two or more fingers, or a `pointercancel`: each finger owns its blob, and no blob stays stretched.
2. First touch on iPhone, or return after screen lock: the tap starts the audio and sings.
3. A rotation or a small screen (320x568, 568x320): the 7 blobs and Spud are visible.
4. A fast swipe over a blob between two events: the blob sings one time.
5. No Web Audio, or `localStorage` that throws: the toy moves and shows no error.

## Tasks

1. Site shell: Vite, Wrangler, home page, `robots.txt`, `sitemap.xml`, 404 page.
2. Sound.
3. Touch input and canvas setup.
4. Spud.
5. Jelly Choir layout and wobble physics.
6. Jelly Choir input rules and drawing.
7. Home page with Spud.
8. Deploy and check the live host.
