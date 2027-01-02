import { dict, pathFor } from '../i18n.js';
import { localized } from '../data/artworks.js';
import { $, $$, debounce, esc } from '../lib/dom.js';
import { normalizeText } from '../lib/search.js';
import { gsap, observeInView, paintText, parallax, refreshOnResize, smoothScroll } from '../lib/scroll.js';
import { searchField } from '../components/filters.js';
import { footer } from '../components/chrome.js';

/** Photo slots of the original layout: position and size in px, parallax speed, artwork number. */
const FIGURES = [
  { css: 'top:0;right:6rem;width:222px;height:313px', speed: -0.2, work: 41 },
  { css: 'top:423px;left:0;width:221px;height:166px', speed: 0.2, work: 18 },
  { css: 'top:1045px;left:0;width:343px;height:397px', speed: -0.3, work: 35 },
  { css: 'top:852px;right:0;width:221px;height:147px', speed: -0.1, work: 33 },
  { css: 'top:1547px;right:6px;width:339px;height:226px', speed: -0.1, work: 8 },
  { css: 'top:1815px;left:111px;width:221px;height:298px', speed: -0.1, work: 61 },
  { css: 'top:2134px;right:0;width:459px;height:345px', speed: -0.1, work: 45 },
];

export function mountAbout(root, { locale }) {
  const t = dict[locale];
  const works = localized(locale);
  // Not lazy: until it is revealed the picture is fully clipped, and browsers never load a lazy image they cannot see.
  const image = (id) => {
    const work = works.find((item) => item.id === id) ?? works[0];
    return `<div class="reveal-image" data-inview data-inview-offset="10"><img src="${work.images[0].src}" alt="${esc(work.title)}" fetchpriority="low" decoding="async" /></div>`;
  };
  const p = t.about.paragraphs;
  const mobileFigure = (slot, ratio, half) =>
    `<div${half ? ' class="half"' : ''} style="aspect-ratio:${ratio}">${image(FIGURES[slot].work)}</div>`;
  const paint = (text) => `<div class="text-paint"><p>${esc(text)}</p></div>`;

  root.innerHTML = `
    <main class="about gutter t-sm">
      <section class="about__desktop">
        ${FIGURES.map(({ css, speed, work }) => `<figure style="${css}" data-speed="${speed}">${image(work)}</figure>`).join('')}
        <article>
          <h1>${esc(t.about.heading)}</h1>
          <div class="text-paint">${p.map((text) => `<p>${esc(text)}</p>`).join('')}</div>
        </article>
      </section>
      <section class="about__mobile">
        <h1>${esc(t.about.heading)}</h1>
        <p>${esc(p[0])}</p>
        ${mobileFigure(1, '406/306')}${mobileFigure(0, '172/250', true)}
        ${paint(p[1])}${paint(p[2])}
        ${mobileFigure(2, '348/403')}
        ${paint(p[3])}${paint(p[4])}
        ${mobileFigure(6, '577/434')}${mobileFigure(3, '458/305')}
        ${paint(p[5])}
        ${mobileFigure(5, '221/298', true)}${mobileFigure(4, '339/226')}
      </section>
      <section class="artists">
        <div class="artists__head"><h2 class="upper">${esc(t.about.artists)}</h2></div>
        <div class="artists__rule"></div>
        <ul></ul>
        <p class="sr-only" aria-live="polite"></p>
      </section>
    </main>
    ${footer(locale)}`;

  // Group works by artist, in alphabetical order.
  const byArtist = new Map();
  works.forEach((work) => byArtist.set(work.artist, [...(byArtist.get(work.artist) ?? []), work]));
  const artists = [...byArtist].sort(([a], [b]) => a.localeCompare(b, locale));
  const list = $('.artists ul', root);
  let query = '';
  const renderArtists = () => {
    const needle = normalizeText(query);
    const shown = needle ? artists.filter(([name]) => normalizeText(name).includes(needle)) : artists;
    list.innerHTML = shown.length
      ? shown
          .map(
            ([name, items]) => `
        <li><a class="artist" href="${pathFor('artwork', locale, items[0].id)}">
          <span>${esc(name)}</span>
          <span class="artist__works">${items.map((item) => esc(item.short)).join(', ')}</span>
          <span class="artist__more upper">[ ${esc(t.about.meet)} ]</span>
        </a></li>`,
          )
          .join('')
      : `<li class="gutter muted">${esc(t.filter.noResults)}.</li>`;
    $('.artists [aria-live]', root).textContent = needle ? String(shown.length) : '';
  };
  const runSearch = debounce(renderArtists, 150);
  const field = searchField({
    locale,
    label: t.filter.searchArtist.replace('…', ''),
    placeholder: t.filter.searchArtist,
    onInput: (value) => {
      query = value;
      runSearch();
    },
  });
  $('.artists__head', root).append(field.node);
  renderArtists();

  $$('.reveal-image', root).forEach((box) => {
    const img = $('img', box);
    const loaded = () => box.classList.add('is-loaded');
    if (img.complete && img.naturalWidth) loaded();
    else img.addEventListener('load', loaded, { once: true });
  });

  const stopScroll = smoothScroll();
  const stopRefresh = refreshOnResize();
  const stopParallax = parallax(root);
  const stopInView = observeInView(root);
  const context = gsap.context(() => paintText(root), root);

  return {
    title: t.about.heading,
    destroy() {
      runSearch.cancel();
      stopScroll();
      stopRefresh();
      stopParallax();
      stopInView();
      context.revert();
    },
  };
}
