import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { order, works } from '../content/index.mjs';
import { turkishCredit } from '../content/credits.mjs';
import recipes from '../content/images.mjs';
import { CATEGORIES } from '../src/i18n.js';

const data = JSON.parse(readFileSync(new URL('../src/data/artworks.json', import.meta.url)));
const isPublicFile = (src) => existsSync(new URL(`../public${src}`, import.meta.url));

test('the generated data matches the content files', () => {
  assert.deepEqual(data.map((work) => work.met), order);
  assert.equal(new Set(order).size, order.length, 'a work is listed twice');
  assert.deepEqual(data.map((work) => work.id), order.map((_, i) => i + 1));
  for (const id of order) assert.ok(works[id] && recipes[id], `${id} is missing from the content files`);
  for (const work of data) {
    assert.deepEqual([work.tr.title, work.tr.short, ...work.tr.story], works[work.met].tr, `${work.met}: run "npm run artworks"`);
    assert.deepEqual([work.en.title, work.en.short, ...work.en.story], works[work.met].en, `${work.met}: run "npm run artworks"`);
  }
});

test('every work is complete in both languages', () => {
  const categories = CATEGORIES.map((category) => category.id);
  for (const work of data) {
    assert.ok(categories.includes(work.category), `${work.met}: unknown category ${work.category}`);
    assert.ok(work.accession, `${work.met}: no accession number`);
    for (const locale of ['tr', 'en']) {
      const texts = work[locale];
      for (const key of ['title', 'short', 'artist', 'date', 'medium', 'size', 'credit'])
        assert.ok(texts[key]?.trim(), `${work.met}: no ${locale} ${key}`);
      assert.equal(texts.story.length, 2, `${work.met}: the ${locale} story needs two paragraphs`);
      assert.ok(texts.story.every((paragraph) => paragraph.length > 60), `${work.met}: ${locale} story too short`);
    }
  }
});

test('credit lines are translated, not copied, into Turkish', () => {
  for (const work of data) {
    assert.notEqual(work.tr.credit, work.en.credit, `${work.met}`);
    assert.doesNotMatch(work.tr.credit, /\b(Gift|Bequest|Purchase|Collection|Funds?,)/, `${work.met}`);
  }
  assert.equal(turkishCredit('Rogers Fund, 1919'), 'Rogers Fonu, 1919');
  assert.equal(turkishCredit('Gift of Nobody, 1900'), null);
});

test('every category has works', () => {
  for (const { id } of CATEGORIES) assert.ok(data.some((work) => work.category === id), id);
});

test('every picture exists and has a size', () => {
  for (const work of data) {
    for (const name of ['thumb', 'full', 'blur']) assert.ok(isPublicFile(`/art/${work.met}/${name}.webp`), `${work.met}/${name}`);
    assert.ok(work.images.length >= 4, `${work.met}: only ${work.images.length} pictures`);
    for (const image of work.images) assert.ok(isPublicFile(image.src) && image.w > 300 && image.h > 100, image.src);
  }
});
