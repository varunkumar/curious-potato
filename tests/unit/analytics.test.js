import { expect, test } from 'vitest';
import { shouldTrack, startAnalytics } from '../../shared/analytics.js';
import { SITE } from '../../shared/pages.js';

const host = new URL(SITE.url).hostname;

test('only the live host is tracked', () => {
  expect(shouldTrack({ hostname: host })).toBe(true);
  expect(shouldTrack({ hostname: 'localhost' })).toBe(false);
  expect(shouldTrack({ hostname: '127.0.0.1' })).toBe(false);
  expect(shouldTrack({ hostname: `x.${host}` })).toBe(false);
});

test('Do Not Track and Global Privacy Control stop tracking', () => {
  expect(shouldTrack({ hostname: host, doNotTrack: true })).toBe(false);
});

const fakeWindow = (hostname, navigator = {}) => {
  const scripts = [];
  const win = {
    location: { hostname },
    navigator,
    document: { createElement: () => ({}), head: { append: (s) => scripts.push(s) } },
    requestIdleCallback: (fn) => fn(),
  };
  return { win, scripts };
};

test('the live host denies storage, then loads gtag', () => {
  const { win, scripts } = fakeWindow(host);
  expect(startAnalytics(win)).toBe(true);
  const [consent, , config] = win.dataLayer.map((entry) => [...entry]);
  expect(consent).toEqual(['consent', 'default', expect.objectContaining({ analytics_storage: 'denied', ad_storage: 'denied' })]);
  expect(config.slice(0, 2)).toEqual(['config', SITE.analyticsId]);
  expect(scripts[0].src).toBe(`https://www.googletagmanager.com/gtag/js?id=${SITE.analyticsId}`);
});

test('a local host sends nothing', () => {
  const { win, scripts } = fakeWindow('localhost');
  expect(startAnalytics(win)).toBe(false);
  expect(win.dataLayer).toBeUndefined();
  expect(scripts).toEqual([]);
});

test('Global Privacy Control sends nothing', () => {
  const { win } = fakeWindow(host, { globalPrivacyControl: true });
  expect(startAnalytics(win)).toBe(false);
});
