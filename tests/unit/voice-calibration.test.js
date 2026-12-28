import { test, expect } from 'vitest';
import { voiceCalibration } from '../../shared/voice-calibration.js';

function room(level, spike = false) {
  const measure = voiceCalibration();
  let time = 0;
  function feed(volume, ms) {
    let result;
    for (let i = 0; i < ms; i += 20) result = measure(volume, (time += 20), 20);
    return result;
  }
  feed(level, 1200);
  feed(spike ? 0.5 : level, 40);
  feed(level, 340);
  return feed;
}

test('silence has no cutoff and a late soft hum stays calibrated', () => {
  const feed = room(0);
  expect(feed(0, 12000).prompt).toContain('No signal');
  expect(feed(0.00012, 500).hum).toBe(0.00012);
  expect(feed(0, 5000).hum).toBe(0.00012);
});

test('a short click does not raise the floor or count as a hum', () => {
  const feed = room(0.001, true);
  expect(feed(0.2, 100).hum).toBeUndefined();
  expect(feed(0.001, 500).hum).toBeUndefined();
  expect(feed(0.003, 500)).toEqual({ noise: 0.001, hum: 0.003 });
});

test('recovers when the player was humming during the quiet prompt', () => {
  const feed = room(0.03);
  expect(feed(0.03, 5000).hum).toBeUndefined();
  feed(0.001, 1000);
  expect(feed(0.03, 500).hum).toBe(0.03);
});
