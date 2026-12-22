/**
 * Walks through the whole site in a real browser and fails on any broken step or console error.
 * Uses the Chrome installed on this machine:  npm run test:browser
 */
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright-core';
import { preview } from 'vite';

const external = process.env.SITE_URL;
const server = external ? null : await preview({ preview: { port: 4199, strictPort: true } });
const SITE = external ?? 'http://localhost:4199';
const SHOTS = process.env.SHOTS;
if (SHOTS) await mkdir(SHOTS, { recursive: true });

const browser = await chromium.launch({ channel: 'chrome' });
const problems = [];
let failed = 0;

async function open(options, path = '/') {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...options });
  const page = await context.newPage();
  page.on('console', (message) => message.type() === 'error' && problems.push(`${page.url()} ${message.text()}`));
  page.on('pageerror', (error) => problems.push(`${page.url()} ${error.stack}`));
  page.on('response', (response) => response.status() >= 400 && problems.push(`${response.status()} ${response.url()}`));
  await page.goto(SITE + path);
  return page;
}
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function step(name, run) {
  try {
    await run();
    console.log(`✔ ${name}`);
  } catch (error) {
    failed += 1;
    console.log(`✖ ${name}\n  ${String(error.message).split('\n').slice(0, 6).join('\n  ')}`);
  }
}
const shot = (page, name) => (SHOTS ? page.screenshot({ path: `${SHOTS}/${name}.png` }) : null);
const tileAt = (page, x, y) =>
  page.evaluate(([px, py]) => document.elementFromPoint(px, py)?.closest('.tile')?.getAttribute('href') ?? null, [x, y]);
const firstTile = (page) =>
  page.evaluate(() => {
    for (const tile of document.querySelectorAll('.tile')) {
      const r = tile.getBoundingClientRect();
      if (r.top > 250 && r.bottom < innerHeight - 100 && r.left > 250 && r.right < innerWidth - 250)
        return { href: tile.getAttribute('href'), x: r.left + r.width / 2, y: r.top + r.height / 2 + 10 };
    }
    return null;
  });
const pathOf = (page) => new URL(page.url()).pathname;

/* ---------- Desktop ---------- */
{
  const page = await open();
  await step('the opening titles play to the end without help', async () => {
    await page.waitForSelector('.intro', { state: 'detached', timeout: 40000 });
    await page.waitForSelector('.canvas.has-captions', { timeout: 15000 });
    await page.waitForSelector('.header:not(.is-hidden)', { timeout: 5000 });
    await pause(1500);
  });
  await step('dragging pans the grid and does not open a work', async () => {
    const before = await firstTile(page);
    await page.mouse.move(before.x, before.y);
    await page.mouse.down();
    await page.mouse.move(before.x - 200, before.y - 120, { steps: 10 });
    await page.mouse.up();
    await pause(1500);
    assert.equal(pathOf(page), '/');
    const moved = await page.evaluate(
      (href) => [...document.querySelectorAll('.tile')].filter((t) => t.getAttribute('href') === href).map((t) => t.getBoundingClientRect().left),
      before.href,
    );
    assert.ok(!moved.some((x) => Math.abs(x - before.x) < 40), 'the grid did not move');
  });
  await step('the grid has no end: the screen stays full after a long scroll', async () => {
    await page.mouse.move(720, 450);
    for (let i = 0; i < 12; i += 1) await page.mouse.wheel(900, 1400);
    await pause(2500);
    const visible = await page.evaluate(() => [...document.querySelectorAll('.tile')].filter((t) => {
      const r = t.getBoundingClientRect();
      return r.right > 0 && r.left < innerWidth && r.bottom > 0 && r.top < innerHeight;
    }).length);
    assert.ok(visible >= 18, `only ${visible} tiles on screen`);
  });
  let opened;
  await step('clicking a tile opens that work', async () => {
    opened = await firstTile(page);
    await page.mouse.click(opened.x, opened.y);
    await page.waitForURL(`**${opened.href}`);
    await page.waitForSelector('.artwork');
    await pause(1800);
    await shot(page, 'artwork');
    assert.equal(await page.locator('.facts dt').count(), 6);
  });
  await step('"Close" returns to the same place in the grid', async () => {
    await page.locator('.header__right a').click();
    await page.waitForSelector('.canvas.has-captions');
    await pause(1500);
    assert.equal(await page.locator('.intro').count(), 0);
    const tile = await page.evaluate((href) => [...document.querySelectorAll('.tile')].some((t) => {
      const r = t.getBoundingClientRect();
      return t.getAttribute('href') === href && r.left > 0 && r.right < innerWidth && r.top > 0 && r.bottom < innerHeight;
    }), opened.href);
    assert.ok(tile, 'the opened work is no longer on screen');
  });
  await step('filters and search narrow the results', async () => {
    const toggle = page.locator('.grid-ui .bar > button').first();
    await toggle.click();
    await pause(900);
    const all = await page.locator('.result').count();
    await page.locator('.grid-ui [data-category="stilllife"]').click();
    await pause(700);
    const some = await page.locator('.result').count();
    assert.ok(some > 0 && some < all, `${all} -> ${some}`);
    assert.match(page.url(), /c=stilllife/);
    await page.locator('.grid-ui [data-category="stilllife"]').click();
    await page.locator('.grid-ui .search__toggle').click();
    await page.keyboard.type('VERMEER');
    await pause(900);
    assert.equal(await page.locator('.result').count(), 3);
    await shot(page, 'search');
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.type('qqqqqqq');
    await pause(900);
    assert.equal(await page.locator('.results__empty').count(), 1);
    await page.locator('.results__empty button').click();
    await pause(1000);
    assert.ok(await tileAt(page, (await firstTile(page)).x, (await firstTile(page)).y), 'the overlay is still in the way');
  });
  await step('the list shows every work, filters and searches', async () => {
    await page.locator('.header__nav a').nth(1).click();
    await page.waitForSelector('.list');
    await pause(1500);
    assert.equal(await page.locator('.row').count(), 100);
    await page.locator('.row').nth(5).hover();
    await pause(500);
    await shot(page, 'list-hover');
    assert.equal(await page.locator('.row').nth(5).locator('.row__thumb').evaluate((n) => getComputedStyle(n).opacity), '1');
    await page.locator('.filter-toggle').click();
    await pause(1300);
    await page.locator('.list__filters [data-category="paper"]').click();
    await pause(900);
    await shot(page, 'list-filter');
    assert.equal(await page.locator('.row').count(), 9);
    await page.goBack();
    await page.waitForSelector('.canvas');
    await page.goForward();
    await page.waitForSelector('.row');
    assert.equal(await page.locator('.row').count(), 9, 'the filter is lost after back and forward');
  });
  await step('the gallery draws, scrolls and opens the work on screen', async () => {
    await page.locator('.header__nav a').nth(2).click();
    await page.waitForSelector('canvas');
    await pause(3000);
    await page.mouse.move(700, 500);
    for (let i = 0; i < 8; i += 1) {
      await page.mouse.wheel(0, 400);
      await pause(60);
    }
    await pause(2500);
    await shot(page, 'gallery');
    const tip = await page.locator('.gallery__tip').innerText();
    assert.ok(tip.trim().length > 3, 'no title next to the pointer');
    await page.mouse.click(700, 500);
    await page.waitForURL('**/eser/*');
  });
  await step('the story folds, pictures load and the strip of other works links on', async () => {
    await page.waitForSelector('.story');
    await pause(1200);
    await page.locator('.story__toggle').click();
    assert.equal(await page.locator('.story__toggle').getAttribute('aria-expanded'), 'false');
    await page.locator('.story__toggle').click();
    for (let i = 0; i < 30; i += 1) {
      await page.mouse.wheel(0, 300);
      await pause(90);
    }
    await pause(1500);
    await shot(page, 'artwork-end');
    const credit = await page.locator('.artwork__info .reveal-lines').innerText();
    assert.match(credit, /Envanter no\./);
    assert.doesNotMatch(credit, /\b(Gift|Bequest|Purchase|Collection)\b/);
    assert.equal(await page.locator('.player').count(), 0);
    const broken = await page.evaluate(() => [...document.querySelectorAll('.artwork__images img')].filter((i) => !i.naturalWidth).length);
    assert.equal(broken, 0);
    const from = pathOf(page);
    const next = page.locator('[data-related] a').filter({ visible: true }).nth(3);
    await next.scrollIntoViewIfNeeded();
    await next.click();
    await page.waitForFunction((path) => location.pathname !== path, from);
    await page.waitForSelector('.artwork');
    assert.equal(await page.evaluate(() => scrollY), 0);
  });
  await step('the language switch keeps the page', async () => {
    await pause(800);
    const id = pathOf(page).split('/').pop();
    await page.locator('.lang a').nth(1).click();
    await page.waitForURL(`**/en/artwork/${id}`);
    await page.waitForSelector('.artwork');
    assert.equal(await page.evaluate(() => document.documentElement.lang), 'en');
    assert.match(await page.locator('.story__toggle').innerText(), /story/i);
  });
  await step('the about page shows its pictures and finds an artist', async () => {
    await page.goto(`${SITE}/hakkinda`);
    await pause(2500);
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < height; y += 500) {
      await page.mouse.wheel(0, 500);
      await pause(180);
      if (y === 1500) await shot(page, 'about-mid');
    }
    const hidden = await page.evaluate(() => document.querySelectorAll('.about__desktop .reveal-image:not(.is-loaded.is-inview)').length);
    assert.equal(hidden, 0, `${hidden} pictures never appeared`);
    await page.locator('.artists .search__toggle').click();
    await page.keyboard.type('gogh');
    await pause(600);
    assert.equal(await page.locator('.artist').count(), 1);
    await shot(page, 'artists');
  });
  await step('unknown addresses get a way back', async () => {
    await page.goto(`${SITE}/eser/999`);
    await page.waitForSelector('.not-found a');
    await page.locator('.not-found a').click();
    await page.waitForSelector('.canvas');
  });
  await page.context().close();
}

/* ---------- Phone ---------- */
{
  const page = await open({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  await step('phone: skipping the titles leads to the grid', async () => {
    await page.locator('.intro__skip button').tap();
    await page.waitForSelector('.canvas.has-captions', { timeout: 20000 });
    await pause(2000);
    await shot(page, 'phone-home');
  });
  await step('phone: the menu opens and navigates', async () => {
    await page.locator('.header__menu').tap();
    await pause(1600);
    await shot(page, 'phone-menu');
    await page.locator('.menu__nav a').nth(1).tap();
    await page.waitForSelector('.row');
    await pause(1600);
    await shot(page, 'phone-list');
    assert.equal(await page.locator('.menu').evaluate((n) => getComputedStyle(n).display), 'none');
  });
  for (const [name, path] of [['gallery', '/galeri'], ['artwork', '/eser/5'], ['about', '/hakkinda']]) {
    await step(`phone: ${name} fits the screen`, async () => {
      await page.goto(SITE + path);
      await pause(2500);
      await shot(page, `phone-${name}`);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
      assert.ok(overflow <= 0, `${overflow}px wider than the screen`);
    });
  }
  await page.context().close();
}

/* ---------- Reduced motion ---------- */
{
  const page = await open({ reducedMotion: 'reduce' }, '/eser/2');
  await step('reduced motion: the work is readable', async () => {
    await pause(1500);
    assert.ok(await page.locator('.story__text').isVisible());
  });
  await page.context().close();
}

if (!external) {
  await step('shared links carry their own title and picture', async () => {
    const head = async (path) => (await fetch(SITE + path)).text();
    const tag = (html, name) => html.match(new RegExp(`property="og:${name}" content="([^"]*)"`))?.[1];
    const home = await head('/');
    const work = await head('/eser/2');
    const english = await head('/en/artwork/2');
    assert.equal(tag(home, 'title'), '100 Başyapıt');
    assert.match(tag(work, 'title'), /Büyük Dalga/);
    assert.match(work, /<html lang="tr">/);
    assert.match(tag(english, 'title'), /Great Wave/);
    assert.match(english, /<html lang="en">/);
    for (const html of [home, work, english]) assert.match(tag(html, 'image'), /^https:\/\//);
  });
}

await step('no console errors or failed requests', async () => assert.deepEqual([...new Set(problems)], []));
await browser.close();
await server?.close();
console.log(failed ? `\n${failed} failed` : '\nAll steps passed');
process.exit(failed ? 1 : 0);
