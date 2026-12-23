import assert from 'node:assert/strict';
import { test } from 'node:test';
import { metricSize } from '../scripts/lib/size.mjs';
import { LOCALES, dict, matchPath, pathFor } from '../src/i18n.js';
import { tileOrder } from '../src/lib/grid.js';
import { filterArtworks, normalizeText, toggle } from '../src/lib/search.js';

test('every path leads back to its own page', () => {
  for (const locale of LOCALES) {
    for (const page of ['home', 'list', 'gallery', 'about'])
      assert.deepEqual(matchPath(pathFor(page, locale)), { page, locale, id: null });
    assert.deepEqual(matchPath(pathFor('artwork', locale, 7)), { page: 'artwork', locale, id: 7 });
  }
  assert.equal(matchPath('/liste/').page, 'list');
  assert.equal(matchPath('/nothing-here'), null);
  assert.equal(matchPath('/eser/abc'), null);
});

test('both languages have the same texts', () => {
  const shape = (value) =>
    Array.isArray(value) ? value.length
      : value && typeof value === 'object' ? Object.fromEntries(Object.entries(value).map(([k, v]) => [k, shape(v)]))
        : typeof value;
  assert.deepEqual(shape(dict.tr), shape(dict.en));
});

test('the grid shows every work and keeps copies apart', () => {
  const order = tileOrder(100);
  assert.equal(order.length, 200);
  assert.equal(new Set(order).size, 100);
  for (let i = 0; i < 100; i += 1) assert.notEqual(order[i] % 20, order[order.indexOf(order[i], i + 1)] === undefined ? -1 : order.indexOf(order[i], i + 1) % 20);
  assert.deepEqual(tileOrder(0), []);
});

test('search ignores case, accents and the Turkish dotted i', () => {
  assert.equal(normalizeText('SÜLEYMAN’IN İznik'), 'suleyman’in iznik');
  const items = [
    { title: 'Kanuni Sultan Süleyman’ın Tuğrası', artist: 'Osmanlı saray atölyesi', category: 'paper' },
    { title: 'Çiçekler Arasında İki Kuşlu Tabak', artist: 'İznik, Osmanlı', category: 'stilllife' },
    { title: 'Selviler', artist: 'Vincent van Gogh', category: 'landscape' },
  ];
  assert.equal(filterArtworks(items, { query: 'SULEYMAN' })[0], items[0]);
  assert.equal(filterArtworks(items, { query: 'iznik' })[0], items[1]);
  assert.equal(filterArtworks(items, { query: 'van gog' })[0], items[2]);
  assert.deepEqual(filterArtworks(items, { query: 'selvi' }), [items[2]], 'exact matches must not bring fuzzy ones along');
  assert.equal(filterArtworks(items, { query: 'van gohg' })[0], items[2], 'typing mistakes are forgiven');
  assert.deepEqual(filterArtworks(items, { query: 'qqqqqq' }), []);
  assert.deepEqual(filterArtworks(items, { categories: ['paper', 'landscape'] }), [items[0], items[2]]);
  assert.deepEqual(toggle(['a'], 'a'), []);
  assert.deepEqual(toggle(['a'], 'b'), ['a', 'b']);
});

test('the metric size is picked from The Met’s text', () => {
  assert.equal(metricSize('18 x 16 in. (45.7 x 40.6 cm)'), '45.7 × 40.6 cm');
  assert.equal(metricSize('L. 20 cm (7 7/8 in.); W. 7.5 cm (2 15/16 in.)'), '20 cm');
  assert.equal(metricSize('H. 122 1/2 x W. 24 1/2 x D. 109 in., 15999.8 lb. (311.2 x 62.2 x 276.9 cm, 7257.4 kg)'), '311.2 × 62.2 × 276.9 cm');
  assert.equal(metricSize(''), '');
});
