import gsap from 'gsap';
import { dict, pathFor } from '../i18n.js';
import { localized, artworkCount } from '../data/artworks.js';
import { $, esc } from '../lib/dom.js';
import { createGalleryScene } from '../lib/gallery-scene.js';

export function mountGallery(root, { locale }) {
  const t = dict[locale];
  const works = localized(locale);
  root.innerHTML = `
    <h1 class="sr-only">${artworkCount} ${esc(t.titleSuffix)} - ${esc(t.nav.gallery)}</h1>
    <main class="gallery">
      <canvas aria-hidden="true"></canvas>
      <a class="gallery__link skip-focus" draggable="false"></a>
      <div class="gallery__tip t-xs upper" aria-hidden="true"><p></p><p></p></div>
    </main>`;
  const main = $('main', root);
  const link = $('.gallery__link', root);
  const tip = $('.gallery__tip', root);
  const drive = { current: 0, target: 0 };
  const pointer = { y: innerHeight / 2 };
  const drag = { active: false, moved: false, startY: 0, lastY: 0, lastTime: 0, speed: 0 };

  const setIndex = (index) => {
    const work = works[index];
    link.href = pathFor('artwork', locale, work.id);
    link.setAttribute('aria-label', work.title);
    tip.children[0].textContent = work.id;
    tip.children[1].textContent = work.title;
  };

  const onWheel = (event) => {
    if (event.ctrlKey) return;
    event.preventDefault();
    drive.target += event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY;
  };
  const onDown = (event) => {
    if (!event.isPrimary) return;
    main.classList.add('is-dragging');
    // Pressing while it still glides stops it, and must not open the artwork.
    const gliding = Math.abs(drive.target - drive.current) > 1;
    if (gliding) drive.target = drive.current;
    pointer.y = event.clientY;
    Object.assign(drag, { active: true, moved: gliding, startY: event.clientY, lastY: event.clientY, lastTime: event.timeStamp, speed: 0 });
  };
  const onMove = (event) => {
    if (!event.isPrimary) return;
    pointer.y = event.clientY;
    if (!drag.active) return;
    const dy = event.clientY - drag.lastY;
    const dt = event.timeStamp - drag.lastTime;
    drive.target -= dy;
    if (dt > 0) drag.speed = -dy / dt;
    drag.lastY = event.clientY;
    drag.lastTime = event.timeStamp;
    if (Math.abs(event.clientY - drag.startY) > 5) drag.moved = true;
  };
  const onUp = (event) => {
    if (!event.isPrimary || !drag.active) return;
    main.classList.remove('is-dragging');
    drag.active = false;
    drive.target += drag.speed * 200;
  };
  const onClick = (event) => {
    if (!drag.moved) return;
    event.preventDefault();
    event.stopPropagation();
    drag.moved = false;
  };
  const onKey = (event) => {
    const step = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    drive.target = (Math.round(drive.target / innerHeight) + step) * innerHeight;
  };

  const tipX = gsap.quickTo(tip, 'x', { duration: 0.35, ease: 'power3' });
  const tipY = gsap.quickTo(tip, 'y', { duration: 0.35, ease: 'power3' });
  const onTipMove = (event) => {
    if (event.pointerType !== 'mouse') return;
    tipX(event.clientX + 20);
    tipY(event.clientY + 20);
  };
  let tipShown = false;
  const onTipEnter = (event) => {
    if (event.pointerType !== 'mouse') return;
    if (!tipShown) {
      tipShown = true;
      tipX(event.clientX + 20, event.clientX + 20);
      tipY(event.clientY + 20, event.clientY + 20);
    }
    gsap.to(tip, { opacity: 1, duration: 0.2 });
  };
  const onTipLeave = () => gsap.to(tip, { opacity: 0, duration: 0.2 });

  main.addEventListener('wheel', onWheel, { passive: false });
  main.addEventListener('pointerdown', onDown);
  main.addEventListener('pointermove', onTipMove);
  main.addEventListener('pointerenter', onTipEnter);
  main.addEventListener('pointerleave', onTipLeave);
  link.addEventListener('click', onClick);
  addEventListener('pointermove', onMove);
  addEventListener('pointerup', onUp);
  addEventListener('pointercancel', onUp);
  addEventListener('keydown', onKey);

  setIndex(0);
  const destroyScene = createGalleryScene({ canvas: $('canvas', root), works, drive, pointer, onIndex: setIndex });
  gsap.fromTo(main, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.8, ease: 'power2.out' });

  return {
    title: t.nav.gallery,
    destroy() {
      destroyScene();
      gsap.killTweensOf([main, tip]);
      removeEventListener('pointermove', onMove);
      removeEventListener('pointerup', onUp);
      removeEventListener('pointercancel', onUp);
      removeEventListener('keydown', onKey);
    },
  };
}
