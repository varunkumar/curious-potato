# Web rules

## Page head

- `shared/pages.js` is the one list of pages. It has the name, path, group, tagline and description.
- `scripts/vite-head.js` adds the description, canonical link, theme color, social tags and analytics.
- Do not write these tags in a page. Change the list.
- Keep the `<title>` of a page as `<Name> | Curious Potato`. A unit test checks it.
- Keep each description between 40 and 160 characters. Each one is unique.
- Never disable zoom. Keep `viewport-fit=cover`.

## robots.txt and sitemap.xml

- Each host needs its own `robots.txt` and `sitemap.xml`. Do not rely on the main site.
- `public/robots.txt` follows RFC 9309. It has `User-agent`, `Allow` and a `Sitemap:` line with the full URL.
- `public/sitemap.xml` lists only the pages with status 200 and no redirect. These are the pages of `shared/pages.js`.
- `public/404.html` has `noindex`.
- A new toy needs a new line in the sitemap. `tests/unit/pages.test.js` fails without it.
- After a deploy, check that `/robots.txt` is `text/plain` and `/sitemap.xml` is XML.
  An SPA fallback can return HTML with status 200.

## Analytics

- Google Analytics 4. The ID is in `shared/pages.js`.
- Google Analytics sets its cookies. There is no banner and no Consent Mode. Ad features are off.
- Do not deny `analytics_storage`. GA4 Realtime and reports then show no data.
- Only the live host sends data. Local and preview hosts, Do Not Track and Global Privacy Control send nothing.
- To send an event, call `track(name, params)` from `shared/analytics.js`.
- Do not send names, text or any personal data.

## Web guidance

Before you write HTML, CSS or client JavaScript, use the `modern-web-guidance` skill.
Search the guide for your task, then follow it. One rule differs: the guide says not to use `title`
for tooltips, but this site keeps a `title` on each icon button. The `aria-label` stays too.
