// Adds the shared head tags to each page: description, canonical link, social tags and analytics.
// The data is in `shared/pages.js`.
import { pageAt, SITE, titleOf, urlOf } from '../shared/pages.js';

export const THEME = '#221a47';
export const SOCIAL_IMAGE = `${SITE.url}/og.png`;

const meta = (key, name, content) => ({ tag: 'meta', attrs: { [key]: name, content }, injectTo: 'head' });

// Every page needs one h1 and a message for browsers without JavaScript.
export function bodyTags(page, html) {
  const tags = [{ tag: 'noscript', children: `${page.name} needs JavaScript.`, injectTo: 'body-prepend' }];
  if (!/<h1[\s>]/.test(html)) tags.unshift({ tag: 'h1', attrs: { class: 'sr-only' }, children: page.name, injectTo: 'body-prepend' });
  return tags;
}

export function headTags(page) {
  const title = titleOf(page);
  const url = urlOf(page);
  return [
    meta('name', 'description', page.description),
    meta('name', 'theme-color', THEME),
    { tag: 'link', attrs: { rel: 'canonical', href: url }, injectTo: 'head' },
    meta('property', 'og:type', 'website'),
    meta('property', 'og:site_name', SITE.name),
    meta('property', 'og:title', title),
    meta('property', 'og:description', page.description),
    meta('property', 'og:url', url),
    meta('property', 'og:image', SOCIAL_IMAGE),
    meta('property', 'og:image:width', '1200'),
    meta('property', 'og:image:height', '630'),
    meta('property', 'og:image:alt', 'Spud, a round brown potato with a leaf on top, and the name Curious Potato'),
    meta('name', 'twitter:card', 'summary_large_image'),
    meta('name', 'twitter:title', title),
    meta('name', 'twitter:description', page.description),
    meta('name', 'twitter:image', SOCIAL_IMAGE),
    { tag: 'script', attrs: { type: 'module', src: '/shared/analytics.js' }, injectTo: 'head' },
  ];
}

export const headPlugin = () => ({
  name: 'potato-head',
  transformIndexHtml: {
    order: 'pre',
    handler(html, { path }) {
      const page = pageAt(path);
      return page ? { html, tags: [...headTags(page), ...bodyTags(page, html)] } : html;
    },
  },
});

