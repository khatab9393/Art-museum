import SplitText from 'gsap/SplitText';
import { dict, pathFor } from '../i18n.js';
import { localized } from '../data/artworks.js';
import { $, $$, esc } from '../lib/dom.js';
import { gsap, observeInView, refreshOnResize, ScrollTrigger, smoothScroll } from '../lib/scroll.js';
import { slideBrackets } from '../components/label.js';
import { footer } from '../components/chrome.js';

gsap.registerPlugin(SplitText);

export function mountArtwork(root, { locale, id }) {
  const t = dict[locale];
  const a = t.artwork;
  const works = localized(locale);
  const work = works.find((item) => item.id === id);
  if (!work) return null;

  const facts = [
    [a.title, work.title, true],
    [a.artist, work.artist],
    [a.year, work.date],
    [a.place, a.location(work)],
    [a.medium, work.medium],
    [a.size, work.size],
  ].filter(([, value]) => value);
  const credit = `<p>${esc(work.credit)}. ${esc(a.inventory)} ${esc(work.accession)}.</p>`;

  root.innerHTML = `
    <h1 class="sr-only">${esc(work.title)}</h1>
    <main class="artwork gutter" data-dim>
      <div class="artwork__side">
        <div class="artwork__top">
          <div class="story is-open">
            <button type="button" class="story__toggle t-sm upper" aria-expanded="true"><span>${esc(a.story)}</span>${slideBrackets('-')}</button>
            <div class="story__body"><div><div class="story__text t-sm">${work.story.map((p) => `<p>${esc(p)}</p>`).join('')}</div></div></div>
          </div>
          <div class="muted t-sm only-mobile"><div class="reveal-lines" data-inview data-inview-offset="10">${credit}</div></div>
        </div>
        <div class="source t-sm">
          <span class="muted">${esc(a.source)}</span>
          <span><span class="reveal-block" data-inview><a class="label-row" href="${esc(work.url)}" target="_blank" rel="noreferrer"><span class="label"><span>${esc(a.sourceLink)}</span></span></a></span></span>
        </div>
      </div>
      <div class="artwork__images">
        <div class="track">
          ${work.images
            .map(
              (image, i) =>
                `<div class="shot"><div class="cover"><img src="${image.src}" width="${image.w}" height="${image.h}" alt="${i ? '' : esc(work.title)}"${i ? ' loading="lazy"' : ' fetchpriority="high"'} /></div></div>`,
            )
            .join('')}
        </div>
      </div>
      <div class="artwork__info">
        <dl class="facts t-sm">
          ${facts
            .map(
              ([label, value, wide], i) =>
                `<div${wide ? ' class="wide"' : ''}><dt>${esc(label)}</dt><dd><span class="reveal-block" data-inview style="--i:${i}">${esc(value)}</span></dd></div>`,
            )
            .join('')}
        </dl>
        <div class="muted t-sm only-desktop"><div class="reveal-lines" data-inview data-inview-offset="35">${credit}</div></div>
      </div>
    </main>
    <div data-related>
      <section class="related gutter">
        <div class="related__rule"><div class="related__scroll"><div class="related__row">
          ${works
            .map(
              (item) => `
            <a class="mini" href="${pathFor('artwork', locale, item.id)}" data-id="${item.id}">
              <div class="mini__head t-xs"><span>${item.id}.</span><span>${esc(item.short)}</span></div>
              <img src="${item.thumb}" alt="" width="512" height="512" loading="lazy" />
            </a>`,
            )
            .join('')}
        </div></div></div>
      </section>
      ${footer(locale)}
    </div>`;

  // Credit paragraph: split into lines so each one gets its own reveal block.
  const splits = $$('.reveal-lines', root).map((node) =>
    SplitText.create($('p', node), {
      type: 'lines',
      autoSplit: true,
      onSplit(self) {
        self.lines.forEach((line, i) => {
          line.classList.add('line-mask');
          line.style.setProperty('--line', i + 1);
        });
      },
    }),
  );

  // Images uncover once they are both loaded and half visible.
  const coverObserver = new IntersectionObserver(
    (entries) =>
      entries.forEach(({ isIntersecting, target }) => {
        if (!isIntersecting) return;
        target.classList.add('is-inview');
        coverObserver.unobserve(target);
      }),
    { threshold: 0.3 },
  );
  $$('.cover', root).forEach((cover) => {
    const img = $('img', cover);
    const loaded = () => cover.classList.add('is-loaded');
    if (img.complete) loaded();
    else {
      img.addEventListener('load', loaded, { once: true });
      img.addEventListener('error', loaded, { once: true });
    }
    coverObserver.observe(cover);
  });

  const story = $('.story', root);
  const storyButton = $('.story__toggle', root);
  storyButton.addEventListener('click', () => {
    const open = story.classList.toggle('is-open');
    storyButton.setAttribute('aria-expanded', open);
    $('i', storyButton).textContent = open ? '-' : '+';
  });

  // Start the strip of other works at the one after this.
  const row = $('.related__scroll', root);
  const next = $(`[data-id="${(id % works.length) + 1}"]`, row);
  row.scrollLeft = next.offsetLeft - row.offsetLeft - parseFloat(getComputedStyle(row).paddingLeft);

  const stopScroll = smoothScroll();
  const stopRefresh = refreshOnResize();
  const stopInView = observeInView(root);
  const context = gsap.context(() => {
    const related = $('[data-related]', root);
    ScrollTrigger.create({
      trigger: related,
      start: 'bottom bottom',
      end: 'top top',
      onToggle: ({ isActive }) => gsap.to('[data-dim]', { opacity: isActive ? 0.3 : 1, duration: 0.5, ease: 'power2.out' }),
    });
  }, root);

  return {
    title: work.title,
    destroy() {
      coverObserver.disconnect();
      stopInView();
      stopRefresh();
      stopScroll();
      context.revert();
      splits.forEach((split) => split.kill());
    },
  };
}
