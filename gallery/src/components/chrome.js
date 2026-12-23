import gsap from 'gsap';
import { dict, pathFor, matchPath, LOCALES } from '../i18n.js';
import { artworkCount } from '../data/artworks.js';
import { $, $$, el, esc, padZeros } from '../lib/dom.js';
import { getState, setState, subscribe } from '../lib/store.js';
import { labelLink } from './label.js';

const langLinks = (route) =>
  LOCALES.map((locale) =>
    labelLink({
      href: pathFor(route.page, locale, route.id),
      text: locale.toUpperCase(),
      brackets: false,
      current: locale === route.locale,
      attrs: `hreflang="${locale}"`,
    }),
  ).join('<span class="tone" aria-hidden="true">/</span>');

/** Header, language switch and mobile menu. They persist across pages. */
export function createChrome() {
  const header = el('<header class="header gutter t-sm upper is-hidden"></header>');
  const lang = el('<div class="lang t-sm upper"></div>');
  const menu = el('<div class="menu gutter t-sm" role="dialog" aria-modal="true"></div>');
  document.body.append(header, lang, menu);

  const counter = { value: artworkCount };
  let menuTimeline = null;
  let route = null;

  const syncVisibility = () => {
    const { introDone, homeRevealing } = getState();
    header.classList.toggle('is-hidden', route?.page === 'home' && (!introDone || homeRevealing));
  };

  const setCounter = (value) => {
    const node = $('.logo__number', header);
    const write = () => (node.textContent = padZeros(Math.round(counter.value)));
    write();
    gsap.to(counter, { value, duration: 0.65, ease: 'power2.inOut', overwrite: true, onUpdate: write });
  };

  const closeMenu = () => setState({ menuOpen: false });

  function buildMenu() {
    menuTimeline?.kill();
    gsap.set(menu, { display: 'none', clipPath: 'polygon(-1% 0%, -1% 0%, -1% 100%, -1% 100%)' });
    menuTimeline = gsap
      .timeline({ paused: true })
      .set(menu, { display: 'flex' })
      .to(menu, { clipPath: 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)', duration: 0.85, ease: 'power3.inOut' })
      .from($('.menu__footer', menu), { autoAlpha: 0, duration: 0.6, ease: 'power3.out' }, '<50%');
  }

  let wasOpen = false;
  function syncMenu() {
    const { menuOpen } = getState();
    if (menuOpen === wasOpen) return;
    wasOpen = menuOpen;
    const button = $('.header__menu', header);
    const t = dict[route.locale].nav;
    button.textContent = menuOpen ? t.close : t.menu;
    button.setAttribute('aria-expanded', menuOpen);
    const items = $$('.reveal-block', menu);
    gsap.killTweensOf(menuTimeline);
    if (menuOpen) {
      menuTimeline.play(0);
      gsap.delayedCall(0.15, () => items.forEach((item) => item.classList.add('is-inview')));
    } else {
      items.forEach((item) => item.classList.remove('is-inview'));
      menuTimeline.pause();
      gsap.to(menuTimeline, {
        progress: 0,
        duration: 0.9,
        ease: 'power3.out',
        onComplete: () => gsap.set(menu, { display: 'none' }),
      });
    }
  }

  subscribe(() => {
    syncVisibility();
    syncMenu();
  });
  addEventListener('keydown', (event) => event.key === 'Escape' && getState().menuOpen && closeMenu());

  function update(nextRoute) {
    const localeChanged = route?.locale !== nextRoute.locale;
    route = nextRoute;
    const { page, locale } = route;
    const t = dict[locale];
    const nav = [
      ['home', t.nav.grid],
      ['list', t.nav.list],
      ['gallery', t.nav.gallery],
    ];
    header.dataset.page = page;
    header.innerHTML = `
      <div class="header__row">
        <a class="logo" href="${pathFor('home', locale)}" aria-label="${artworkCount} ${esc(t.titleSuffix)}">
          <span class="logo__number"></span> <span class="logo__suffix">${esc(t.titleSuffix)}</span>
        </a>
        <nav class="header__nav">
          ${nav.map(([key, text]) => labelLink({ href: pathFor(key, locale), text, current: page === key })).join('')}
        </nav>
        <div class="header__right">${
          page === 'artwork'
            ? labelLink({ href: pathFor('home', locale), text: t.nav.close })
            : labelLink({ href: pathFor('about', locale), text: t.nav.about, brackets: false, current: page === 'about' })
        }</div>
        <button type="button" class="header__menu upper" aria-expanded="false">${esc(t.nav.menu)}</button>
      </div>`;
    const logo = $('.logo', header);
    const restValue = page === 'artwork' ? route.id : artworkCount;
    setCounter(restValue);
    if (page === 'artwork') {
      logo.addEventListener('mouseenter', () => setCounter(artworkCount));
      logo.addEventListener('mouseleave', () => setCounter(restValue));
    }
    $('.header__menu', header).addEventListener('click', () => setState({ menuOpen: !getState().menuOpen }));

    const langRoute = matchPath(location.pathname) ? route : { page: 'home', locale };
    lang.innerHTML = langLinks(langRoute);
    lang.classList.toggle('lang--always', page === 'home');

    if (localeChanged || !menu.firstChild) {
      wasOpen = false;
      getState().menuOpen = false;
    }
    menu.innerHTML = `
      <nav class="menu__nav">
        ${[...nav, ['about', t.nav.aboutShort]]
          .map(
            ([key, text], i) =>
              `<a class="upper" href="${pathFor(key, locale)}"${page === key ? ' aria-current="page"' : ''}><span class="reveal-block" style="--i:${i}">${esc(text)}</span></a>`,
          )
          .join('')}
      </nav>
      <div class="menu__footer upper">
        <div class="menu__lang">${langLinks(langRoute)}</div>
        <p class="menu__title">${artworkCount} ${esc(t.titleSuffix)}</p>
        <div class="menu__meta"><span><i style="font-style:normal">© ${new Date().getFullYear()}</i><i style="font-style:normal">${esc(t.footer.city)}</i></span><span>${esc(t.footer.credit)}</span></div>
      </div>`;
    buildMenu();
    syncVisibility();
  }

  return { update, closeMenu };
}

export function footer(locale) {
  const t = dict[locale];
  return `
    <footer class="footer gutter t-sm upper">
      <div class="footer__rule"></div>
      <div class="footer__title">${artworkCount} ${esc(t.titleSuffix)}</div>
      <div class="footer__row">
        <p>${esc(t.footer.rights)}</p>
        <p>${esc(t.footer.city)}</p>
        <a class="label-row" href="https://www.metmuseum.org/hubs/open-access" target="_blank" rel="noreferrer"><span class="label"><span>${esc(t.footer.credit)}</span></span></a>
      </div>
    </footer>`;
}
