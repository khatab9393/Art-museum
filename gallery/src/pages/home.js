import gsap from 'gsap';
import { dict, pathFor } from '../i18n.js';
import { localized, artworkCount } from '../data/artworks.js';
import { $, $$, debounce, el, esc, nextFrame } from '../lib/dom.js';
import { createPlane, playDiamondReveal, playGridLeave, playReturnReveal, tileOrder } from '../lib/grid.js';
import { playIntro, preloadThumbs } from '../lib/intro.js';
import { filterArtworks, readFilters, toggle, writeFilters } from '../lib/search.js';
import { smoothScroll } from '../lib/scroll.js';
import { getState, setState } from '../lib/store.js';
import { categoryChecks, searchField, syncChecks } from '../components/filters.js';

function tileMarkup(work, slot, locale) {
  // Repeated tiles only fill the surface; keep them out of the tab order and screen readers.
  const copy = slot >= artworkCount;
  return `
    <a class="tile" href="${pathFor('artwork', locale, work.id)}" draggable="false"${copy ? ' tabindex="-1" aria-hidden="true"' : ''}>
      <div class="tile__card">
        <div class="tile__caption"><div class="tile__line"><span>${work.id}.</span><span class="tile__name">${esc(work.short)}</span></div></div>
        <div class="tile__media"><div class="tile__inner"><img src="${work.thumb}" alt="${copy ? '' : esc(work.title)}" width="512" height="512" draggable="false" decoding="async" /></div></div>
      </div>
    </a>`;
}

export function mountHome(root, { locale }) {
  const t = dict[locale];
  const works = localized(locale);
  let alive = true;
  let reveal = null;
  let stopIntro = null;

  root.innerHTML = `<h1 class="sr-only">${artworkCount} ${esc(t.titleSuffix)}</h1>`;
  const canvas = el(`
    <main class="canvas is-pending">
      <div class="canvas__plane">${tileOrder(works.length).map((index, slot) => tileMarkup(works[index], slot, locale)).join('')}</div>
    </main>`);
  root.append(canvas);
  const planeNode = $('.canvas__plane', canvas);
  const restored = getState().homeCanvas;
  const plane = createPlane({ container: canvas, plane: planeNode, initial: restored, frozen: true });
  const search = mountGridSearch(root, { locale, works, onOpenChange: (open) => plane.lock(open) });

  const finish = () => {
    if (!alive) return;
    plane.unfreeze();
    setState({ homeRevealing: false });
    search.show();
  };

  async function enterFresh() {
    setState({ homeRevealing: true, introDone: true });
    await nextFrame();
    if (!alive) return;
    let uncover;
    const ready = new Promise((resolve) => (uncover = resolve));
    playDiamondReveal(planeNode, {
      isAlive: () => alive,
      onReady: () => {
        canvas.classList.remove('is-pending');
        uncover();
      },
    }).then(({ timeline: tl }) => {
      uncover();
      if (!alive) return;
      if (!tl) {
        canvas.classList.remove('is-pending');
        canvas.classList.add('has-captions');
        return finish();
      }
      reveal = tl;
      tl.call(() => canvas.classList.add('has-captions'), [], 'captions');
      tl.call(() => alive && (setState({ homeRevealing: false }), search.show()), [], Math.max(0, tl.duration() - 1));
      tl.eventCallback('onComplete', finish);
    });
    await ready;
  }

  if (restored) {
    setState({ introDone: true, homeCanvas: null });
    canvas.classList.remove('is-pending');
    canvas.classList.add('has-captions');
    reveal = playReturnReveal(planeNode);
    finish();
  } else if (getState().introDone) {
    preloadThumbs().then(() => alive && enterFresh());
  } else {
    stopIntro = playIntro(root, locale, enterFresh);
  }

  return {
    title: null,
    leave(clicked, nextPage) {
      setState({ homeCanvas: plane.position() });
      reveal?.kill();
      search.hide(nextPage === 'artwork');
      if (search.isOpen()) return gsap.to(root, { autoAlpha: 0, duration: 0.3, ease: 'linear' });
      return playGridLeave(planeNode, clicked?.closest('.tile'));
    },
    destroy() {
      alive = false;
      stopIntro?.();
      reveal?.kill();
      search.destroy();
      plane.destroy();
      setState({ homeRevealing: false });
    },
  };
}

/** Dark overlay with filters, search and a result list on top of the grid. */
function mountGridSearch(root, { locale, works, onOpenChange }) {
  const t = dict[locale].filter;
  const initial = readFilters();
  let { query, categories } = initial;
  let open = false;
  let filtersOpen = false;
  let stopScroll = null;

  const ui = el(`
    <search class="grid-ui gutter t-sm upper is-hidden">
      <div class="grid-ui__stack">
        <div class="bar"><button type="button" class="upper" aria-expanded="false"></button></div>
        <div class="grid-ui__filters"><div>${categoryChecks(locale, categories)}</div></div>
      </div>
    </search>`);
  const backdrop = el('<div class="results-bg" aria-hidden="true"></div>');
  const panel = el(`<div class="results t-base" role="region" aria-label="${esc(t.searchArtwork)}"><div class="results__content"></div></div>`);
  const content = $('.results__content', panel);
  const filterButton = $('.bar button', ui);
  const filterBox = $('.grid-ui__filters', ui);
  root.append(backdrop, panel, ui);

  const runSearch = debounce(() => render(), 250);
  const field = searchField({
    locale,
    label: t.searchArtwork,
    query,
    onInput: (value) => {
      query = value;
      runSearch();
    },
    onToggle: (isOpen) => (isOpen ? setOpen(true) : close()),
  });
  $('.bar', ui).append(field.node);

  function syncUi() {
    ui.classList.toggle('is-open', open);
    filterBox.classList.toggle('is-open', filtersOpen);
    panel.classList.toggle('has-filters', filtersOpen);
    filterButton.innerHTML = `${esc(t.filters)} <span class="tone">${filtersOpen ? '[-]' : '[+]'}</span>`;
    filterButton.setAttribute('aria-expanded', filtersOpen);
    syncChecks(ui, categories);
  }

  function render() {
    const results = filterArtworks(works, { query, categories });
    content.innerHTML =
      `<p class="sr-only" aria-live="polite">${esc(t.count(results.length))}</p>` +
      (results.length
        ? `<ul>${results
            .map(
              (work) => `
          <li><a class="result fill-host" href="${pathFor('artwork', locale, work.id)}">
            <img src="${work.thumb}" alt="" width="128" height="128" />
            <div class="result__text"><p>${esc(work.title)}</p><p>${esc(work.artist)}</p></div>
            <span class="label-row t-sm upper"><span class="bracket">[</span><span class="label label--inverse"><span>${esc(t.more)}</span></span><span class="bracket">]</span></span>
          </a></li>`,
            )
            .join('')}</ul>`
        : `<div class="results__empty"><p>${esc(t.searchEmpty)}</p><button type="button" class="t-sm upper">${esc(t.backToGrid)}</button></div>`);
    $('.results__empty button', content)?.addEventListener('click', close);
    if (open) writeFilters({ query, categories });
    stopScroll?.lenis?.resize();
    stopScroll?.lenis?.scrollTo(0, { immediate: true });
  }

  function setOpen(value) {
    if (value === open) return;
    open = value;
    onOpenChange(open);
    if (!open) return;
    render();
    syncUi();
    gsap.killTweensOf([backdrop, panel]);
    gsap.fromTo(backdrop, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5, ease: 'power2.out' });
    gsap.set(panel, { autoAlpha: 1 });
    const items = $$('li', content);
    gsap.fromTo(
      items.length ? items : content,
      { autoAlpha: 0, y: 32 },
      { autoAlpha: 1, y: 0, duration: 0.8, stagger: (i) => Math.min(i, 12) * 0.07, ease: 'power3.out', delay: 0.12 },
    );
    stopScroll = smoothScroll({ wrapper: panel, content });
    if (!stopScroll.lenis) panel.style.overflowY = 'auto';
  }

  function close() {
    if (!open) return;
    runSearch.cancel();
    gsap
      .timeline({
        onComplete: () => {
          query = '';
          categories = [];
          filtersOpen = false;
          open = false;
          field.setOpen(false);
          stopScroll?.();
          stopScroll = null;
          onOpenChange(false);
          writeFilters({ query, categories });
          syncUi();
        },
      })
      .to(panel, { autoAlpha: 0, duration: 0.22, ease: 'power2.in' })
      .to(backdrop, { autoAlpha: 0, duration: 0.28, ease: 'power2.in' }, 0);
  }

  filterButton.addEventListener('click', () => {
    if (!open) {
      filtersOpen = true;
      setOpen(true);
    } else if (filtersOpen && !field.isOpen()) {
      return close();
    } else {
      filtersOpen = !filtersOpen;
    }
    syncUi();
  });
  ui.addEventListener('click', (event) => {
    const check = event.target.closest('[data-category]');
    if (!check) return;
    categories = toggle(categories, check.dataset.category);
    syncUi();
    render();
  });
  backdrop.addEventListener('click', close);
  const onKey = (event) => event.key === 'Escape' && close();
  addEventListener('keydown', onKey);

  syncUi();
  return {
    show() {
      ui.classList.remove('is-hidden');
      if (!open && (query || categories.length)) {
        filtersOpen = categories.length > 0;
        setOpen(true);
      }
    },
    hide(instant) {
      if (instant) ui.style.transition = 'none';
      ui.classList.add('is-hidden');
    },
    isOpen: () => open,
    destroy() {
      runSearch.cancel();
      stopScroll?.();
      removeEventListener('keydown', onKey);
      gsap.killTweensOf([backdrop, panel]);
    },
  };
}
