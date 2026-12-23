const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

/** Escape a value before putting it into an HTML string. */
export const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ESCAPES[c]);

export const $ = (selector, root = document) => root.querySelector(selector);
export const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

/** Build a single element from an HTML string. */
export function el(html) {
  const template = document.createElement('template');
  template.innerHTML = html.trim();
  return template.content.firstElementChild;
}

export const rem = (n) => n * parseFloat(getComputedStyle(document.documentElement).fontSize);
export const padZeros = (n, size = 3) => String(n).padStart(size, '0');
export const mod = (n, m) => ((n % m) + m) % m;
export const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => resolve()));
export const prefersReducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const DESKTOP_MIN_PX = 768;
export const isDesktop = () => innerWidth >= DESKTOP_MIN_PX;

export function debounce(fn, ms) {
  let timer = 0;
  const run = (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
  run.cancel = () => clearTimeout(timer);
  return run;
}
