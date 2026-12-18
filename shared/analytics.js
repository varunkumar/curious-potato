// Google Analytics 4 with Consent Mode v2. Storage is denied, so there are no cookies and no banner.
// Google gets page views only. Local, preview and Do Not Track visits send nothing.
import { SITE } from './pages.js';

export const shouldTrack = ({ hostname, doNotTrack = false }) =>
  hostname === new URL(SITE.url).hostname && !doNotTrack;

export function startAnalytics(win = globalThis) {
  const { location, navigator, document } = win;
  const doNotTrack = navigator.globalPrivacyControl === true || navigator.doNotTrack === '1';
  if (!shouldTrack({ hostname: location.hostname, doNotTrack })) return false;
  const layer = (win.dataLayer ??= []);
  // gtag.js needs the real `arguments` object in the data layer, not an array.
  function gtag() { layer.push(arguments); }
  gtag('consent', 'default', { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
  gtag('js', new Date());
  gtag('config', SITE.analyticsId, { allow_google_signals: false, allow_ad_personalization_signals: false });
  win.gtag = gtag;
  // The toys need the first frames. Load the script when the browser is idle.
  const load = () => {
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${SITE.analyticsId}`;
    document.head.append(script);
  };
  (win.requestIdleCallback ?? ((fn) => setTimeout(fn, 1500)))(load, { timeout: 4000 });
  return true;
}

// Sends one named event, for example track('share', { toy: 'Rungs' }).
export function track(name, params = {}) {
  globalThis.gtag?.('event', name, params);
}

if (typeof document !== 'undefined') startAnalytics();
