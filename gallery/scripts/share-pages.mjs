/**
 * Vite plugin: after the build, writes one small HTML file per page (dist/eser/2.html, dist/en/list.html …).
 * They all start the same app, but each has its own title, text and picture in the head, because
 * WhatsApp and other apps read only the HTML of a shared link and do not run the site's JavaScript.
 *
 * Preview pictures must have a full address. The museum's own open access files are used, so the
 * previews work on any host without knowing the site's address beforehand.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { LOCALES, dict, pathFor } from '../src/i18n.js';

const COVER = 45434; // The Great Wave stands for the site itself.
const DATA = new URL('../src/data/artworks.json', import.meta.url);

const esc = (text) => text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** Put the language, title and sharing tags of one page into the built index.html. */
export function pageHtml(html, { locale, title, description, image }) {
  const tags = [
    ['og:type', 'website'],
    ['og:title', title],
    ['og:description', description],
    ['og:image', image],
    ['og:locale', locale === 'tr' ? 'tr_TR' : 'en_US'],
  ].map(([name, value]) => `    <meta property="${name}" content="${esc(value)}" />\n`);
  tags.push('    <meta name="twitter:card" content="summary_large_image" />\n');
  return html
    .replace(/<html lang="[^"]*"/, () => `<html lang="${locale}"`)
    .replace(/<meta name="description" content="[^"]*"/, () => `<meta name="description" content="${esc(description)}"`)
    .replace(/<title>[^<]*<\/title>/, () => `<title>${esc(title)}</title>`)
    .replace('</head>', () => `${tags.join('')}  </head>`);
}

/** Every page of the site with the texts of its preview. */
export function listPages(works) {
  const cover = works.find((work) => work.met === COVER) ?? works[0];
  return LOCALES.flatMap((locale) => {
    const t = dict[locale];
    const site = `${works.length} ${t.titleSuffix}`;
    const names = { home: null, list: t.nav.list, gallery: t.nav.gallery, about: t.nav.about };
    const pages = Object.entries(names).map(([page, name]) => ({
      url: pathFor(page, locale),
      locale,
      title: name ? `${name} — ${site}` : site,
      description: t.description,
      image: cover.preview,
    }));
    const artworks = works.map((work) => ({
      url: pathFor('artwork', locale, work.id),
      locale,
      title: `${work[locale].title} — ${site}`,
      description: `${work[locale].artist}, ${work[locale].date}. ${work[locale].story[0]}`,
      image: work.preview,
    }));
    return [...pages, ...artworks];
  });
}

export function sharePages() {
  let outDir;
  return {
    name: 'share-pages',
    apply: 'build',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    async closeBundle() {
      const html = await readFile(path.join(outDir, 'index.html'), 'utf8');
      for (const page of listPages(JSON.parse(await readFile(DATA, 'utf8')))) {
        const file = path.join(outDir, page.url === '/' ? 'index.html' : `${page.url}.html`);
        await mkdir(path.dirname(file), { recursive: true });
        await writeFile(file, pageHtml(html, page));
      }
    },
  };
}
