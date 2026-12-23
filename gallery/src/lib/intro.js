import gsap from 'gsap';
import SplitText from 'gsap/SplitText';
import TextPlugin from 'gsap/TextPlugin';
import { dict } from '../i18n.js';
import { artworks, artworkCount } from '../data/artworks.js';
import { $, $$, el, esc, padZeros } from './dom.js';

gsap.registerPlugin(SplitText, TextPlugin);

let preloading = null;

/** Load every grid thumbnail once, reporting progress. */
export function preloadThumbs(onProgress) {
  preloading ??= (() => {
    const job = { loaded: 0, listeners: new Set() };
    job.done = Promise.all(
      artworks.map(
        ({ thumb }) =>
          new Promise((resolve) => {
            const img = new Image();
            img.onload = img.onerror = () => {
              job.loaded += 1;
              job.listeners.forEach((fn) => fn(job.loaded));
              resolve();
            };
            img.src = thumb;
          }),
      ),
    );
    return job;
  })();
  if (onProgress) {
    preloading.listeners.add(onProgress);
    onProgress(preloading.loaded);
  }
  return preloading.done;
}

/** Type a line character by character, hold, flicker and disappear. */
function typeLayer(layer) {
  const split = SplitText.create(layer.firstElementChild, { type: 'words,chars' });
  return gsap
    .timeline()
    .set(layer, { autoAlpha: 1 })
    .from(split.chars, { autoAlpha: 0, duration: 0.01, stagger: 0.03, ease: 'none' })
    .to({}, { duration: 1.2 })
    .to(layer, { repeat: 4, autoAlpha: 0, duration: 0.02, repeatDelay: 0.02, ease: 'none', delay: 1 })
    .to({}, { duration: 0.5 })
    .set(layer, { autoAlpha: 0 });
}

function titleLayer(layer, title) {
  const [number, suffix] = $$('span', layer);
  const split = SplitText.create(number, { type: 'chars' });
  return gsap
    .timeline()
    .set(layer, { autoAlpha: 1 })
    .from(split.chars, { autoAlpha: 0, duration: 0.01, stagger: 0.8, ease: 'none' })
    .to(suffix, { text: title, duration: 1, delay: 0.8, ease: 'none' })
    .to('.intro__skip', { autoAlpha: 0, duration: 0.4 })
    .to(layer, { repeat: 3, autoAlpha: 0, duration: 0.02, repeatDelay: 0.02, ease: 'none', delay: 1.2 }, '<');
}

/**
 * Opening titles. `onLeave` runs once the text is over (or skipped) and every
 * thumbnail is in; it must return a promise that settles when the grid is ready
 * to be uncovered.
 */
export function playIntro(root, locale, onLeave) {
  const t = dict[locale].intro;
  const title = dict[locale].titleSuffix.toLocaleUpperCase(locale);
  const node = el(`
    <div class="intro">
      <div class="intro__layer gutter t-sm"><p>${esc(t.layer1)}</p></div>
      <div class="intro__layer gutter t-sm"><p>${esc(t.layer2a)}<br>${esc(t.layer2b)}</p></div>
      <div class="intro__layer gutter t-sm"><p><span>${artworkCount}</span><span style="padding-left:.5rem"></span></p></div>
      <div class="intro__skip"><button type="button" class="label-row t-sm upper"><span class="bracket">[</span><span class="label"><span>${esc(t.skip)}</span></span><span class="bracket">]</span></button></div>
    </div>`);
  const progress = el('<div class="preload t-sm" aria-hidden="true"></div>');
  root.append(node, progress);

  let alive = true;
  let leaving = false;
  let loaded = false;
  let skipped = false;
  let waiting = false;
  const tl = gsap.timeline({ paused: true });

  const leave = async () => {
    if (leaving || !alive) return;
    leaving = true;
    tl.kill();
    document.documentElement.classList.remove('is-loading');
    await onLeave();
    if (!alive) return;
    gsap.to(node, { autoAlpha: 0, duration: 0.4, ease: 'none', onComplete: () => node.remove() });
  };

  preloadThumbs((n) => (progress.textContent = `${padZeros(n)} / ${artworkCount}`)).then(() => {
    loaded = true;
    progress.style.opacity = 0;
    if (skipped) leave();
    else if (waiting) tl.play();
  });

  document.fonts.ready.then(() => {
    if (!alive || leaving) return;
    const [first, second, third] = $$('.intro__layer', node);
    tl.add(typeLayer(first))
      .add(typeLayer(second))
      .add(titleLayer(third, title))
      .call(() => {
        if (loaded) return;
        waiting = true;
        tl.pause();
      })
      .to({}, { duration: 0.01 })
      .call(leave);
    tl.play();
  });

  const button = $('button', node);
  button.addEventListener('click', () => {
    if (loaded) return leave();
    skipped = true;
    button.disabled = true;
    $('.label > span', button).textContent = t.loading;
    document.documentElement.classList.add('is-loading');
  });

  return () => {
    alive = false;
    tl.kill();
    document.documentElement.classList.remove('is-loading');
  };
}
