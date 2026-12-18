// Draws the picture that the share button saves: a PNG for social media.
import { createSpud } from './spud.js';

export const SIZE = 1080; // a square card works in all feeds
export const BANNER = { width: 1200, height: 630 }; // the size of a link preview
export const INK = '#3a2340';
export const CREAM = '#fff6ea';
export const FONT = 'ui-rounded, "SF Pro Rounded", system-ui, sans-serif';
export const HOST = 'curious-potato.varunkumar.dev';

// Returns the part of a source that fills a box with no empty edges.
export function coverRect(sourceWidth, sourceHeight, boxWidth, boxHeight) {
  const scale = Math.max(boxWidth / sourceWidth, boxHeight / sourceHeight);
  const width = boxWidth / scale;
  const height = boxHeight / scale;
  return { x: (sourceWidth - width) / 2, y: (sourceHeight - height) / 2, width, height };
}

// Splits text into lines of at most `max` characters. It does not break a word.
export function wrapText(text, max) {
  const lines = [];
  let line = '';
  for (const word of text.split(/\s+/).filter(Boolean)) {
    if (line && `${line} ${word}`.length > max) {
      lines.push(line);
      line = word;
    } else {
      line = line ? `${line} ${word}` : word;
    }
  }
  return line ? [...lines, line] : lines;
}

function background(ctx, width, height) {
  const sky = ctx.createRadialGradient(width / 2, height / 2, 0, width / 2, height / 2, Math.max(width, height) * 0.75);
  sky.addColorStop(0, '#9a90c8');
  sky.addColorStop(0.5, '#4a3a86');
  sky.addColorStop(1, '#221a47');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);
}

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
}

function drawSpud(ctx, x, y, r) {
  const spud = createSpud({ calm: true });
  spud.update(0);
  spud.draw(ctx, { x, y, r });
}

function text(ctx, value, x, y, { size, weight = 800, color = CREAM, align = 'center' }) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

// `sources` are canvases of the same size, from back to front. `lines` is text for a toy with no picture.
export function drawCard(ctx, { title, caption = '', sources = [], lines = [], fill = '#221a47' }) {
  const width = SIZE;
  background(ctx, width, width);
  text(ctx, title, width / 2, 100, { size: 76 });

  const frame = { x: 90, y: 180, width: 900, height: 640 };
  ctx.save();
  roundRect(ctx, frame.x, frame.y, frame.width, frame.height, 56);
  ctx.clip();
  ctx.fillStyle = fill;
  ctx.fillRect(frame.x, frame.y, frame.width, frame.height);
  if (sources.length) {
    // Each layer has its own pixel size, but all of them show the same area.
    for (const source of sources) {
      const rect = coverRect(source.width, source.height, frame.width, frame.height);
      ctx.drawImage(source, rect.x, rect.y, rect.width, rect.height, frame.x, frame.y, frame.width, frame.height);
    }
  } else {
    const size = Math.min(88, Math.floor(frame.height / (lines.length + 1)));
    lines.forEach((line, i) => text(ctx, line, width / 2, frame.y + frame.height / 2 + (i - (lines.length - 1) / 2) * size * 1.25, { size, color: CREAM }));
  }
  ctx.restore();
  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgb(255 246 234 / 0.9)';
  roundRect(ctx, frame.x, frame.y, frame.width, frame.height, 56);
  ctx.stroke();

  if (caption) text(ctx, caption, width / 2, 876, { size: 44, weight: 700 });
  drawSpud(ctx, 150, 975, 70);
  text(ctx, 'Curious Potato', 250, 960, { size: 40, align: 'left' });
  text(ctx, HOST, 250, 1006, { size: 30, weight: 600, align: 'left', color: '#d9d3ea' });
  return ctx.canvas;
}

// The picture for link previews (Open Graph): the name, a line, and Spud.
export function drawBanner(ctx, { tagline = 'Small toys to touch, with Spud.' } = {}) {
  const { width, height } = BANNER;
  background(ctx, width, height);
  text(ctx, 'Curious', 80, 215, { size: 128, align: 'left' });
  text(ctx, 'Potato', 80, 345, { size: 128, align: 'left' });
  text(ctx, tagline, 84, 460, { size: 40, weight: 700, align: 'left', color: '#d9d3ea' });
  text(ctx, HOST, 84, 540, { size: 32, weight: 600, align: 'left', color: '#d9d3ea' });
  drawSpud(ctx, 900, 330, 215);
  return ctx.canvas;
}

export function makeCard(options) {
  const canvas = document.createElement('canvas');
  canvas.width = SIZE;
  canvas.height = SIZE;
  return drawCard(canvas.getContext('2d'), options);
}
