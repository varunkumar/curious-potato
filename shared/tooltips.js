// Gives each icon control a tooltip (`title`) with the same text as its `aria-label`.
// The rule is the same on all pages, and a label that changes later keeps its tooltip.

const CONTROLS = 'button[aria-label], a[aria-label], select[aria-label], input[type="range"][aria-label]';

// A control with visible text does not need a tooltip. An icon control does.
export const needsTip = (el) => !el.textContent.trim() || el.querySelector('svg') !== null || el.matches('select, input');

export function syncTooltips(root = document) {
  for (const el of root.querySelectorAll?.(CONTROLS) ?? []) {
    const label = el.getAttribute('aria-label');
    if (needsTip(el) && el.title !== label) el.title = label;
  }
}

// Watches the page, so that a button or a label that comes later gets its tooltip too.
export function watchTooltips(root = document) {
  syncTooltips(root);
  let queued = false;
  new MutationObserver(() => {
    if (queued) return;
    queued = true;
    queueMicrotask(() => { queued = false; syncTooltips(root); });
  }).observe(root.body ?? root, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-label'] });
}
