import gsap from 'gsap';
import { $, $$, DESKTOP_MIN_PX, nextFrame, rem } from './dom.js';

const PER_ROW = 20;
const MIN_TILES = 200;
const ITEM_REM = { mobile: 5.4375, desktop: 7.875 };
const LAYOUT_REM = {
  mobile: { title: 1.375, gapX: 4, gapY: 4, rowOffset: 2.45, shiftY: 1.575, top: 5.5, side: 1 },
  desktop: { title: 1.875, gapX: 7.5, gapY: 3, rowOffset: 5.6, shiftY: 4, top: 7.25, side: 2 },
};
const PARALLAX = 1.6;
const SMOOTHING = 0.08;
const INTRO_ROWS = [1, 3, 5, 3, 1];

/**
 * Which artwork sits in each grid slot. The plane needs about 200 tiles to wrap
 * without gaps on large screens, so a smaller selection repeats, shifted
 * sideways to keep copies of the same work apart.
 */
export function tileOrder(count) {
  if (!count) return [];
  const total = Math.ceil(Math.max(count, MIN_TILES) / PER_ROW) * PER_ROW;
  return Array.from({ length: total }, (_, i) => (i + (PER_ROW / 2) * Math.floor(i / count)) % count);
}

function measureLayout(total) {
  const key = innerWidth < DESKTOP_MIN_PX ? 'mobile' : 'desktop';
  const size = rem(ITEM_REM[key]);
  const l = Object.fromEntries(Object.entries(LAYOUT_REM[key]).map(([name, value]) => [name, rem(value)]));
  const rowHeight = size + l.title + l.shiftY + l.gapY;
  const positions = Array.from({ length: total }, (_, i) => {
    const row = Math.floor(i / PER_ROW);
    const col = i % PER_ROW;
    return {
      x: l.side + (row % 2 === 0 ? l.rowOffset : 0) + col * (size + l.gapX),
      y: l.top + row * rowHeight + (col % 2 === 0 ? l.shiftY : 0),
    };
  });
  return {
    positions,
    width: 2 * l.side + l.rowOffset + PER_ROW * size + (PER_ROW - 1) * l.gapX,
    height: Math.ceil(total / PER_ROW) * rowHeight,
  };
}

/** Infinite, draggable plane of tiles. Pans with drag and wheel, drifts with the pointer. */
export function createPlane({ container, plane, initial = null, frozen = false }) {
  const nodes = $$('.tile', plane);
  let tiles = [];
  let tileW = 0;
  let tileH = 0;
  let vw = innerWidth;
  let vh = innerHeight;
  let raf = 0;
  let ready = false;
  let locked = false;
  const pos = { x: 0, y: 0 };
  const target = { x: 0, y: 0 };
  const pointer = { x: 0.5, y: 0.5 };
  const pointerTarget = { x: 0.5, y: 0.5 };
  const drag = { id: null, active: false, moved: false, x: 0, y: 0, originX: 0, originY: 0, timer: 0 };

  const wake = () => {
    if (!raf) raf = requestAnimationFrame(frame);
  };

  function place() {
    const scale = gsap.getProperty(plane, 'scale') || 1;
    const marginX = (vw / scale - vw) / 2 + vw * (PARALLAX / 2);
    const marginY = (vh / scale - vh) / 2 + vh * (PARALLAX / 2);
    for (const tile of tiles) {
      const driftX = frozen ? 0 : -(pointer.x - 0.5) * tile.w * PARALLAX;
      const driftY = frozen ? 0 : -(pointer.y - 0.5) * tile.h * PARALLAX;
      let x = tile.x + pos.x + tile.wrapX + driftX;
      let y = tile.y + pos.y + tile.wrapY + driftY;
      if (!frozen) {
        if (x > vw + marginX) (tile.wrapX -= tileW), (x -= tileW);
        else if (x + tile.w < -marginX) (tile.wrapX += tileW), (x += tileW);
        if (y > vh + marginY) (tile.wrapY -= tileH), (y -= tileH);
        else if (y + tile.h < -marginY) (tile.wrapY += tileH), (y += tileH);
      }
      if (Math.abs(x - tile.lastX) > 0.01 || Math.abs(y - tile.lastY) > 0.01 || Number.isNaN(tile.lastX)) {
        tile.lastX = x;
        tile.lastY = y;
        tile.node.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      }
    }
  }

  function frame() {
    raf = 0;
    pointer.x += (pointerTarget.x - pointer.x) * SMOOTHING;
    pointer.y += (pointerTarget.y - pointer.y) * SMOOTHING;
    pos.x += (target.x - pos.x) * SMOOTHING;
    pos.y += (target.y - pos.y) * SMOOTHING;
    place();
    const moving =
      drag.active ||
      Math.abs(target.x - pos.x) > 0.05 ||
      Math.abs(target.y - pos.y) > 0.05 ||
      Math.abs(pointerTarget.x - pointer.x) > 0.001 ||
      Math.abs(pointerTarget.y - pointer.y) > 0.001;
    if (moving) wake();
  }

  function measure() {
    vw = innerWidth;
    vh = innerHeight;
    const layout = measureLayout(nodes.length);
    tileW = layout.width;
    tileH = layout.height;
    tiles = nodes.map((node, i) => ({
      node,
      ...layout.positions[i],
      w: node.offsetWidth,
      h: node.offsetHeight,
      wrapX: 0,
      wrapY: 0,
      lastX: NaN,
      lastY: NaN,
    }));
    if (!ready) {
      const start = initial ?? { x: (vw - tileW) / 2, y: (vh - tileH) / 2 };
      Object.assign(pos, start);
      Object.assign(target, start);
      ready = true;
    }
    for (const tile of tiles) {
      tile.wrapX = -tileW * Math.round((tile.x + pos.x + tile.w / 2 - vw / 2) / tileW);
      tile.wrapY = -tileH * Math.round((tile.y + pos.y + tile.h / 2 - vh / 2) / tileH);
    }
    place();
  }

  const zoomOut = () => {
    if (vw >= DESKTOP_MIN_PX) gsap.to(plane, { scale: 0.8, duration: 0.4, ease: 'power2.out', overwrite: true });
  };
  const track = (event) => {
    pointerTarget.x = event.clientX / vw;
    pointerTarget.y = event.clientY / vh;
    wake();
  };
  const onWheel = (event) => {
    if (locked || frozen) return;
    event.preventDefault();
    const unit = event.deltaMode === 1 ? 16 : 1;
    target.x -= 0.8 * unit * event.deltaX;
    target.y -= 0.8 * unit * event.deltaY;
    wake();
  };
  const onDown = (event) => {
    if (locked || frozen || (event.pointerType === 'mouse' && event.button !== 0)) return;
    Object.assign(drag, {
      id: event.pointerId,
      active: true,
      moved: false,
      x: event.clientX,
      y: event.clientY,
      originX: target.x,
      originY: target.y,
    });
    track(event);
    container.style.cursor = 'grabbing';
    clearTimeout(drag.timer);
    drag.timer = setTimeout(() => {
      if (drag.active && !drag.moved) {
        drag.moved = true;
        zoomOut();
      }
    }, 300);
  };
  const onMove = (event) => {
    if (locked || frozen) return;
    if (event.pointerId === drag.id || event.pointerType === 'mouse') track(event);
    if (!drag.active || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.moved) {
      if (Math.hypot(dx, dy) <= 8) return;
      clearTimeout(drag.timer);
      drag.moved = true;
      zoomOut();
    }
    const gain = vw < DESKTOP_MIN_PX ? 2.6 : 1;
    target.x = drag.originX + dx * gain;
    target.y = drag.originY + dy * gain;
    wake();
  };
  const onUp = (event) => {
    if (event.pointerId !== drag.id) return;
    clearTimeout(drag.timer);
    drag.active = false;
    drag.id = null;
    container.style.cursor = '';
    if (drag.moved) gsap.to(plane, { scale: 1, duration: 0.4, ease: 'power2.inOut', overwrite: true });
  };
  /** A drag that ends on a tile must not open it. */
  const onClick = (event) => {
    if (!drag.moved) return;
    event.preventDefault();
    event.stopPropagation();
    drag.moved = false;
  };
  /** Keyboard users: bring the focused tile to the middle of the screen. */
  const onFocus = (event) => {
    const tile = tiles.find(({ node }) => node === event.target);
    if (!tile || frozen || !tile.node.matches(':focus-visible')) return;
    container.scrollTo(0, 0);
    target.x = vw / 2 - tile.x - tile.wrapX - tile.w / 2;
    target.y = vh / 2 - tile.y - tile.wrapY - tile.h / 2;
    wake();
  };

  measure();
  container.addEventListener('wheel', onWheel, { passive: false });
  container.addEventListener('pointerdown', onDown);
  container.addEventListener('click', onClick, true);
  container.addEventListener('focusin', onFocus);
  addEventListener('pointermove', onMove);
  addEventListener('pointerup', onUp);
  addEventListener('pointercancel', onUp);
  addEventListener('resize', measure);

  return {
    unfreeze() {
      frozen = false;
      wake();
    },
    lock(value) {
      locked = value;
    },
    position: () => ({ ...pos }),
    destroy() {
      clearTimeout(drag.timer);
      cancelAnimationFrame(raf);
      gsap.killTweensOf(plane);
      removeEventListener('pointermove', onMove);
      removeEventListener('pointerup', onUp);
      removeEventListener('pointercancel', onUp);
      removeEventListener('resize', measure);
    },
  };
}

/** Tiles on or just outside the screen, nearest to `origin` first. */
export function visibleTiles(plane, origin = { x: innerWidth / 2, y: innerHeight / 2 }) {
  return $$('.tile', plane)
    .map((node) => {
      const r = node.getBoundingClientRect();
      return {
        node,
        card: $('.tile__card', node),
        line: $('.tile__line', node),
        inner: $('.tile__inner', node),
        img: $('img', node),
        x: r.left,
        y: r.top,
        w: r.width,
        h: r.height,
        dist: Math.hypot(r.left + r.width / 2 - origin.x, r.top + r.height / 2 - origin.y),
      };
    })
    .filter((t) => t.x + t.w > -t.w && t.y + t.h > -t.h && t.x < innerWidth + t.w && t.y < innerHeight + t.h)
    .sort((a, b) => a.dist - b.dist);
}

const decode = (img) => (img?.decode ? img.decode().catch(() => {}) : Promise.resolve());

/** Swap pairs until the total travel distance stops improving, so paths do not cross. */
function matchSlots(items, slots) {
  const order = items.map((_, i) => i);
  const cost = (i, s) => Math.hypot(items[i].x - slots[s].x, items[i].y - slots[s].y);
  for (let improved = true; improved;) {
    improved = false;
    for (let a = 0; a < order.length; a++) {
      for (let b = a + 1; b < order.length; b++) {
        if (cost(a, order[b]) + cost(b, order[a]) < cost(a, order[a]) + cost(b, order[b]) - 1e-6) {
          [order[a], order[b]] = [order[b], order[a]];
          improved = true;
        }
      }
    }
  }
  return order;
}

/**
 * First entrance: 13 small tiles flicker into a diamond, then everything flies to its place.
 * Resolves to { timeline }, not to the timeline itself: GSAP timelines are thenable, so
 * returning one from an async function would wait until the animation has finished.
 */
export async function playDiamondReveal(plane, { isAlive, onReady }) {
  const all = visibleTiles(plane);
  if (!all.length) return { timeline: null };
  const core = all.slice(0, 13).sort((a, b) => a.y - b.y || a.x - b.x);
  const rest = all.filter((tile) => !core.includes(tile));
  const { w, h } = core[0];
  const cx = innerWidth / 2;
  const cy = innerHeight / 2;
  const fit = Math.min(1, (0.92 * innerWidth) / (4 * 0.8 * w + w));
  const step = 0.8 * w * fit;
  const slots = INTRO_ROWS.flatMap((count, row) =>
    Array.from({ length: count }, (_, i) => ({
      x: cx + (i - (count - 1) / 2) * step - w / 2,
      y: cy + (row - 2) * step - h / 2,
    })),
  )
    .sort((a, b) => Math.hypot(a.x + w / 2 - cx, a.y + h / 2 - cy) - Math.hypot(b.x + w / 2 - cx, b.y + h / 2 - cy))
    .slice(0, core.length)
    .sort((a, b) => a.y - b.y || a.x - b.x);
  const order = matchSlots(core, slots);

  gsap.set(all.map((t) => t.card), { autoAlpha: 0 });
  core.forEach((tile, i) => gsap.set(tile.node, { x: slots[order[i]].x, y: slots[order[i]].y, scale: 0.6 * fit }));
  rest.forEach((tile) => {
    // Start off-screen, along the ray from the centre through the final position.
    const dx = tile.x + w / 2 - cx;
    const dy = tile.y + h / 2 - cy;
    const length = Math.hypot(dx, dy) || 1;
    const ux = dx / length;
    const uy = dy / length;
    const exitX = ux > 0 ? (innerWidth - tile.x) / ux : ux < 0 ? -(tile.x + w) / ux : Infinity;
    const exitY = uy > 0 ? (innerHeight - tile.y) / uy : uy < 0 ? -(tile.y + h) / uy : Infinity;
    const travel = Math.max(0, Math.min(exitX, exitY)) + w / 2;
    gsap.set(tile.node, { x: tile.x + ux * travel, y: tile.y + uy * travel });
  });

  await Promise.all(core.map((tile) => decode(tile.img)));
  if (!isAlive()) return { timeline: null };
  onReady();
  await nextFrame();
  if (!isAlive()) return { timeline: null };

  const tl = gsap.timeline();
  let at = 0.5;
  gsap.utils.shuffle([...core]).forEach((tile) => {
    at += gsap.utils.random(0.06, 0.14);
    tl.set(tile.card, { autoAlpha: 1 }, at);
  });
  const spread = at + 0.8;
  core.forEach((tile) =>
    tl.to(
      tile.node,
      { x: tile.x, y: tile.y, scale: 1, duration: 1.8, ease: 'expo.inOut' },
      spread + gsap.utils.random(0, 0.1),
    ),
  );
  if (rest.length) {
    tl.set(rest.map((t) => t.card), { autoAlpha: 1 }, 0);
    const near = rest[0].dist;
    const range = rest.at(-1).dist - near || 1;
    rest.forEach((tile) =>
      tl.to(
        tile.node,
        { x: tile.x, y: tile.y, duration: 1.8, ease: 'expo.inOut' },
        spread + 0.1 + ((tile.dist - near) / range) * 0.4 + gsap.utils.random(0, 0.08),
      ),
    );
  }
  tl.addLabel('captions', spread + 0.9);
  tl.set(all.map((t) => t.card), { clearProps: 'opacity,visibility' });
  return { timeline: tl };
}

/** Returning from another page: tiles slide open in place, from the centre outwards. */
export function playReturnReveal(plane) {
  const tiles = visibleTiles(plane);
  const tl = gsap.timeline();
  tiles.forEach((tile, i) => {
    const at = (i / tiles.length) * 0.25;
    tl.fromTo(tile.inner, { yPercent: 100 }, { yPercent: 0, duration: 0.9, ease: 'expo.out' }, at);
    tl.fromTo(tile.img, { yPercent: -100, scale: 1.15 }, { yPercent: 0, scale: 1, duration: 0.9, ease: 'expo.out' }, at);
    tl.fromTo(tile.line, { yPercent: -100 }, { yPercent: 0, duration: 0.9, ease: 'expo.out' }, at);
  });
  tl.set(tiles.flatMap((t) => [t.inner, t.img, t.line]), { clearProps: 'transform' });
  return tl;
}

/** Leaving the grid: tiles close in a wave from the clicked one, which goes last. */
export function playGridLeave(plane, clicked) {
  const rect = clicked?.getBoundingClientRect();
  const origin = rect && { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  const tiles = visibleTiles(plane, origin);
  const far = tiles.at(-1)?.dist || 1;
  const tl = gsap.timeline();
  tiles.forEach((tile) => {
    const at = tile.node === clicked ? 0.25 : (tile.dist / far) * 0.15;
    const common = { duration: 0.35, ease: 'power3.inOut', overwrite: true };
    tl.to(tile.inner, { yPercent: 100, ...common }, at);
    tl.to(tile.img, { yPercent: -100, scale: 1.15, ...common }, at);
    tl.to(tile.line, { yPercent: -100, ...common }, at);
  });
  return tl;
}
