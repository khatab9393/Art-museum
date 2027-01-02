import { dict, pathFor } from '../i18n.js';
import { localized, artworkCount } from '../data/artworks.js';
import { $, $$, debounce, esc } from '../lib/dom.js';
import { filterArtworks, readFilters, toggle, writeFilters } from '../lib/search.js';
import { smoothScroll } from '../lib/scroll.js';
import { categoryChecks, searchField, syncChecks } from '../components/filters.js';
import { footer } from '../components/chrome.js';

export function mountList(root, { locale }) {
  const t = dict[locale];
  const works = localized(locale);
  let { query, categories } = readFilters();
  let filtersOpen = categories.length > 0;

  root.innerHTML = `
    <div class="page">
      <h1 class="sr-only">${artworkCount} ${esc(t.titleSuffix)} - ${esc(t.nav.list)}</h1>
      <main class="list">
        <section class="filter-bar bar gutter t-sm upper">
          <button type="button" class="upper filter-toggle"></button>
        </section>
        <p class="sr-only" aria-live="polite" data-count></p>
        <div class="list__body">
          <aside class="list__filters gutter t-sm"><div>${categoryChecks(locale, categories)}</div></aside>
          <div data-results></div>
        </div>
      </main>
      ${footer(locale)}
    </div>`;

  const main = $('.list', root);
  const button = $('.filter-toggle', root);
  const results = $('[data-results]', root);
  let observer = null;
  let shown = null;

  function syncUi() {
    main.classList.toggle('has-filters', filtersOpen);
    button.innerHTML = `${esc(t.filter.filters)} <span class="tone">${filtersOpen ? '[-]' : '[+]'}</span>`;
    button.setAttribute('aria-expanded', filtersOpen);
    syncChecks(root, categories);
  }

  function reset() {
    query = '';
    categories = [];
    filtersOpen = false;
    field.setOpen(false);
    syncUi();
    render();
  }

  function render() {
    const items = filterArtworks(works, { query, categories });
    writeFilters({ query, categories });
    const key = items.map((item) => item.id).join();
    if (key === shown) return;
    shown = key;
    observer?.disconnect();
    $('[data-count]', root).textContent = t.filter.count(items.length);
    if (!items.length) {
      const term = query.trim();
      results.innerHTML = `<div class="list__empty gutter t-base"><p>${esc(t.filter.noResults)}${
        term ? `: <em>${esc(term)}</em>` : ''
      }.</p><button type="button" class="t-sm upper">${esc(t.filter.clear)}</button></div>`;
      $('button', results).addEventListener('click', reset);
      return;
    }
    results.innerHTML = `<div class="list__rows t-sm">${items
      .map(
        (work) => `
        <a class="row gutter" href="${pathFor('artwork', locale, work.id)}">
          <span class="row__bg" aria-hidden="true"></span>
          <span class="row__name"><span class="reveal-block">${esc(work.title)}</span></span>
          <img class="row__thumb" src="${work.thumb}" alt="" width="256" height="256" loading="lazy" />
        </a>`,
      )
      .join('')}</div>`;
    observer = new IntersectionObserver((entries) =>
      entries.forEach(({ isIntersecting, target }) => {
        if (!isIntersecting) return;
        target.style.setProperty('--reveal-delay', `${Math.floor(Math.random() * 520)}ms`);
        target.classList.add('is-inview');
        observer.unobserve(target);
      }),
    );
    requestAnimationFrame(() => $$('.reveal-block', results).forEach((node) => observer.observe(node)));
  }

  const runSearch = debounce(render, 250);
  const field = searchField({
    locale,
    label: t.filter.searchArtwork,
    query,
    onInput: (value) => {
      query = value;
      runSearch();
    },
  });
  $('.filter-bar', root).append(field.node);

  button.addEventListener('click', () => {
    filtersOpen = !filtersOpen;
    syncUi();
  });
  $('.list__filters', root).addEventListener('click', (event) => {
    const check = event.target.closest('[data-category]');
    if (!check) return;
    categories = toggle(categories, check.dataset.category);
    syncUi();
    render();
  });

  syncUi();
  render();
  const stopScroll = smoothScroll();

  return {
    title: t.nav.list,
    destroy() {
      runSearch.cancel();
      observer?.disconnect();
      stopScroll();
    },
  };
}
