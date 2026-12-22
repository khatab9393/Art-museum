import gsap from 'gsap';
import './styles/main.css';
import { dict, matchPath, pathFor } from './i18n.js';
import { artworkCount } from './data/artworks.js';
import { $, $$, esc } from './lib/dom.js';
import { setState, getState } from './lib/store.js';
import { createChrome } from './components/chrome.js';
import { mountHome } from './pages/home.js';
import { mountList } from './pages/list.js';
import { mountAbout } from './pages/about.js';
import { mountArtwork } from './pages/artwork.js';

const app = $('#app');
const chrome = createChrome();
const pages = {
  home: mountHome,
  list: mountList,
  about: mountAbout,
  artwork: mountArtwork,
  // three.js is only needed here, so it loads on demand.
  gallery: async (root, route) => (await import('./pages/gallery.js')).mountGallery(root, route),
};

let current = null;
let navigation = 0;

function mountNotFound(root, { locale }) {
  const t = dict[locale].notFound;
  root.innerHTML = `<main class="not-found gutter t-sm"><p>${esc(t.text)}</p><a class="upper" href="${pathFor('home', locale)}">[ ${esc(t.back)} ]</a></main>`;
  return { title: '404', destroy() {} };
}

function setHead(title, locale) {
  const t = dict[locale];
  const site = `${artworkCount} ${t.titleSuffix}`;
  document.documentElement.lang = locale;
  document.title = title ? `${title} — ${site}` : site;
  $('meta[name="description"]').content = t.description;
}

async function render() {
  const id = ++navigation;
  const locale = location.pathname.startsWith('/en') ? 'en' : 'tr';
  const route = matchPath(location.pathname) ?? { page: 'notFound', locale, id: null };
  current?.page.destroy();
  current = null;
  if (route.page !== 'home') setState({ introDone: true });

  const root = document.createElement('div');
  app.replaceChildren(root);
  document.documentElement.lang = route.locale;
  scrollTo(0, 0);
  const mount = pages[route.page] ?? mountNotFound;
  const page = (await mount(root, route)) ?? mountNotFound(root, route);
  if (id !== navigation) return page.destroy();
  current = { page, route };
  chrome.update(route);
  setHead(page.title, route.locale);
}

/** Fade the parts of a regular page out, one after the other. */
function fadeOut() {
  const sections = $$('main > *:not(.filter-bar)', app);
  const rest = $$('.footer, [data-related]', app);
  const bar = $('.filter-bar', app);
  const tl = gsap.timeline();
  if (bar) tl.to(bar, { autoAlpha: 0, duration: 0.6, ease: 'power2.in' }, 0);
  if (sections.length) tl.to(sections, { autoAlpha: 0, duration: 0.3, ease: 'linear', stagger: 0.15 }, 0);
  if (rest.length) tl.to(rest, { autoAlpha: 0, duration: 0.3, ease: 'linear' }, 0.15 * Math.max(0, sections.length - 1));
  return tl;
}

let leaving = false;
async function navigate(href, clicked) {
  if (leaving) return;
  const url = new URL(href, location.href);
  if (url.pathname === location.pathname && url.search === location.search) return chrome.closeMenu();
  leaving = true;
  const next = matchPath(url.pathname);
  if (getState().menuOpen) chrome.closeMenu();
  // Nothing to animate while the opening titles are still on screen.
  const animate = current && !(current.route.page === 'home' && !getState().introDone);
  if (animate) await (current.page.leave?.(clicked, next?.page) ?? fadeOut());
  history.pushState(null, '', url);
  leaving = false;
  await render();
}

document.addEventListener('click', (event) => {
  const link = event.target.closest('a[href]');
  if (!link || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  if (link.target === '_blank' || link.origin !== location.origin || link.hasAttribute('download')) return;
  event.preventDefault();
  navigate(link.href, link);
});
addEventListener('popstate', render);
history.scrollRestoration = 'manual';

render();
