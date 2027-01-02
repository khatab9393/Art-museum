import gsap from 'gsap';
import ScrollTrigger from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { $$, prefersReducedMotion } from './dom.js';

gsap.registerPlugin(ScrollTrigger);

/** Smooth scrolling for one page. Returns a cleanup function. */
export function smoothScroll(options = {}) {
  if (prefersReducedMotion()) return () => {};
  const lenis = new Lenis(options);
  if (!options.wrapper) lenis.on('scroll', ScrollTrigger.update);
  const tick = (time) => lenis.raf(time * 1000);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);
  const stop = () => {
    gsap.ticker.remove(tick);
    lenis.destroy();
  };
  stop.lenis = lenis;
  return stop;
}

/** Re-measure scroll triggers whenever lazy content changes the document height. */
export function refreshOnResize() {
  let last = 0;
  let timer = 0;
  const observer = new ResizeObserver(() => {
    const height = document.documentElement.scrollHeight;
    if (height === last) return;
    last = height;
    clearTimeout(timer);
    timer = setTimeout(() => ScrollTrigger.refresh(), 120);
  });
  observer.observe(document.body);
  return () => {
    clearTimeout(timer);
    observer.disconnect();
  };
}

/**
 * Add `.is-inview` once an element enters the viewport.
 * `data-inview-offset` is the share of the viewport height it must clear first.
 */
export function observeInView(root) {
  const observers = new Map();
  const getObserver = (offset) => {
    if (!observers.has(offset)) {
      const observer = new IntersectionObserver(
        (entries) =>
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return;
            entry.target.classList.add('is-inview');
            observer.unobserve(entry.target);
          }),
        { rootMargin: `0px 0px -${offset}% 0px` },
      );
      observers.set(offset, observer);
    }
    return observers.get(offset);
  };
  $$('[data-inview]', root).forEach((node) => getObserver(Number(node.dataset.inviewOffset ?? 0)).observe(node));
  return () => observers.forEach((observer) => observer.disconnect());
}

/** Scroll parallax: `data-speed` shifts an element by a share of the viewport height. */
export function parallax(root) {
  if (prefersReducedMotion()) return () => {};
  let items = [];
  const measure = () => {
    items = $$('[data-speed]', root).map((node) => {
      node.style.transform = '';
      const rect = node.getBoundingClientRect();
      const top = rect.top + scrollY;
      const startsVisible = top < innerHeight;
      return {
        node,
        speed: Number(node.dataset.speed),
        start: startsVisible ? 0 : top - innerHeight,
        end: top + rect.height,
        from: startsVisible ? 0 : -1,
      };
    });
    update();
  };
  const update = () => {
    for (const { node, speed, start, end, from } of items) {
      const progress = gsap.utils.clamp(from, 1, gsap.utils.mapRange(start, end, from, 1, scrollY));
      node.style.transform = `translate3d(0, ${(progress * innerHeight * speed * -1).toFixed(2)}px, 0)`;
    }
  };
  measure();
  addEventListener('scroll', update, { passive: true });
  addEventListener('resize', measure);
  return () => {
    removeEventListener('scroll', update);
    removeEventListener('resize', measure);
  };
}

/** Darken text line by line as it scrolls past 80% of the viewport. */
export function paintText(root) {
  $$('.text-paint', root).forEach((node) => {
    if (prefersReducedMotion()) return gsap.set(node, { '--paint': '100%' });
    gsap.fromTo(
      node,
      { '--paint': '0%' },
      {
        '--paint': '100%',
        ease: 'none',
        scrollTrigger: { trigger: node, start: 'clamp(top 80%)', end: 'bottom 80%', scrub: true },
      },
    );
  });
}

export { gsap, ScrollTrigger };
