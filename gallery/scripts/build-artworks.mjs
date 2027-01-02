/**
 * Builds everything the site shows about the artworks:
 *   content/*.mjs + The Met's open access API  ->  src/data/artworks.json + public/art/<objectID>/*.webp
 *
 * Usage:  npm run artworks              all works, skipping pictures that already exist
 *         npm run artworks -- 436535    only these object IDs (their pictures are made again)
 *
 * API records and original photographs are cached in .cache/met, so a second run needs no network.
 */
import { access, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { order, works } from '../content/index.mjs';
import recipes from '../content/images.mjs';
import { artistNames } from '../content/artists.mjs';
import { turkishCredit } from '../content/credits.mjs';
import { metricSize } from './lib/size.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const CACHE = path.join(ROOT, '.cache/met');
const ART = path.join(ROOT, 'public/art');
const API = 'https://collectionapi.metmuseum.org/public/collection/v1/objects';
const PAUSE = 700; // The API blocks clients that ask quickly, so requests go one by one.

const only = process.argv.slice(2).map(Number);
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const exists = (file) => access(file).then(() => true, () => false);

async function download(url) {
  for (let attempt = 1; ; attempt += 1) {
    const response = await fetch(url);
    if (response.ok) {
      await wait(PAUSE);
      return Buffer.from(await response.arrayBuffer());
    }
    if (attempt === 4) throw new Error(`${response.status} for ${url}`);
    await wait(PAUSE * 10 * attempt);
  }
}

async function cached(file, url, prepare = (data) => data) {
  const target = path.join(CACHE, file);
  if (await exists(target)) return readFile(target);
  const data = await prepare(await download(url));
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, data);
  return data;
}

/** Additional photographs are only shown whole, so their cached copy can be smaller than the original. */
const shrink = (data) =>
  sharp(data).rotate().resize({ width: 2000, height: 2000, fit: 'inside', withoutEnlargement: true }).jpeg({ quality: 93 }).toBuffer();

/** Cuts the black studio backdrop around a photographed painting. Dark paint is noisier than the backdrop. */
async function findBackdrop(input) {
  const { data, info } = await sharp(input).rotate().resize({ width: 600 }).greyscale().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const isBackdrop = (values) => {
    values.sort((a, b) => a - b);
    return values[Math.floor(values.length * 0.9)] < 12;
  };
  const row = (y) => isBackdrop(Array.from({ length: width }, (_, x) => data[y * width + x]));
  const column = (x) => isBackdrop(Array.from({ length: height }, (_, y) => data[y * width + x]));
  const edge = (test, size) => {
    const limit = Math.floor(size * 0.15);
    let n = 0;
    while (n < limit && test(n)) n += 1;
    // A run that never ends is a dark painting, not a backdrop. Otherwise cut a little into the canvas edge.
    return n === limit || n === 0 ? 0 : n / size + 0.011;
  };
  return [
    edge(column, width),
    edge(row, height),
    edge((i) => column(width - 1 - i), width),
    edge((i) => row(height - 1 - i), height),
  ];
}

async function cropMain(input, crop) {
  const { width, height } = await sharp(input).rotate().toBuffer({ resolveWithObject: true }).then((r) => r.info);
  const [left, top, right, bottom] = crop ?? (await findBackdrop(input));
  return sharp(input)
    .rotate()
    .extract({
      left: Math.round(left * width),
      top: Math.round(top * height),
      width: Math.round((1 - left - right) * width),
      height: Math.round((1 - top - bottom) * height),
    })
    .jpeg({ quality: 97 })
    .toBuffer();
}

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

/** A region of the given width share and pixel ratio, kept inside the image. */
function region({ width, height }, [x, y, share], ratio) {
  let w = Math.round(width * share);
  let h = Math.round(w / ratio);
  if (h > height) [w, h] = [Math.round(height * ratio), height];
  return {
    left: clamp(Math.round(x * width - w / 2), 0, width - w),
    top: clamp(Math.round(y * height - h / 2), 0, height - h),
    width: w,
    height: h,
  };
}

async function makePictures(id, record, recipe) {
  const folder = path.join(ART, String(id));
  await rm(folder, { recursive: true, force: true });
  await mkdir(folder, { recursive: true });

  const main = await cropMain(await cached(`${id}/0.jpg`, record.primaryImage), recipe.crop);
  const size = await sharp(main).metadata();
  const [fx, fy] = recipe.focus ?? [0.5, 0.5];
  const square = region(size, [fx, fy, Math.min(1, size.height / size.width)], 1);
  const save = async (name, image, quality) => {
    const { width: w, height: h } = await image.webp({ quality, effort: 5 }).toFile(path.join(folder, `${name}.webp`));
    return { src: `/art/${id}/${name}.webp`, w, h };
  };

  await save('thumb', sharp(main).extract(square).resize(512, 512), 78);
  await save('full', sharp(main).resize({ width: 1920, height: 1920, fit: 'inside', withoutEnlargement: true }), 80);
  await save('blur', sharp(main).resize({ width: 48, height: 48, fit: 'inside' }).blur(1.2), 60);

  const inside = { width: 1280, height: 1600, fit: 'inside', withoutEnlargement: true };
  const images = [await save('1', sharp(main).resize(inside), 82)];
  for (const n of recipe.use ?? []) {
    const extra = await cached(`${id}/extra-${n}.jpg`, record.additionalImages[n - 1], shrink);
    const trimmed = await cropMain(extra);
    images.push(await save(String(images.length + 1), sharp(trimmed).resize(inside), 82));
  }
  for (const detail of recipe.details ?? []) {
    const area = region(size, detail, images.length % 2 ? 4 / 5 : 5 / 4);
    images.push(await save(String(images.length + 1), sharp(main).extract(area).resize(inside), 82));
  }
  return images;
}

const clean = (text) => (text ?? '').replace(/\s+/g, ' ').trim();

async function build() {
  const unknown = only.filter((id) => !order.includes(id));
  if (unknown.length) throw new Error(`Not in content/index.mjs: ${unknown.join(', ')}`);

  const dataFile = path.join(ROOT, 'src/data/artworks.json');
  const previous = (await exists(dataFile)) ? JSON.parse(await readFile(dataFile, 'utf8')) : [];
  const result = [];

  for (const [index, id] of order.entries()) {
    const entry = works[id];
    const recipe = recipes[id];
    if (!entry || !recipe) throw new Error(`Work ${id} needs an entry in content/part-*.mjs and content/images.mjs`);
    const record = JSON.parse(await cached(`${id}/record.json`, `${API}/${id}`));
    if (!record.isPublicDomain) throw new Error(`Work ${id} is not in the public domain`);

    const before = previous.find((item) => item.met === id);
    const keep = before && !only.includes(id) && (await exists(path.join(ART, String(id), 'thumb.webp')));
    const images = keep ? before.images : await makePictures(id, record, recipe);
    const artist = entry.artist ?? artistNames(record.artistDisplayName);
    if (!artist[0]) throw new Error(`Work ${id} has no artist; add "artist" to its entry`);
    // One museum record already ends with a full stop; the page adds its own.
    const credit = clean(record.creditLine).replace(/(\d)\.$/, '$1');
    const creditTr = turkishCredit(credit);
    if (!creditTr) throw new Error(`Work ${id}: translate "${credit}" in content/credits.mjs`);
    const size = entry.size ?? metricSize(record.dimensions);

    result.push({
      id: index + 1,
      met: id,
      category: entry.cat,
      accession: record.accessionNumber,
      preview: encodeURI(decodeURI(record.primaryImageSmall)),
      url: `https://www.metmuseum.org/art/collection/search/${id}`,
      room: record.GalleryNumber ? record.GalleryNumber.replace(/^0+/, '') : '',
      cloisters: record.department === 'The Cloisters',
      images,
      tr: {
        title: entry.tr[0], short: entry.tr[1], story: entry.tr.slice(2),
        artist: artist[0], date: entry.date, medium: entry.medium, size: size.replace(/(\d)\.(\d)/g, '$1,$2'), credit: creditTr,
      },
      en: {
        title: entry.en[0], short: entry.en[1], story: entry.en.slice(2),
        artist: artist[1], date: clean(entry.dateEn ?? record.objectDate), medium: clean(entry.mediumEn ?? record.medium), size, credit,
      },
    });
    process.stdout.write(`\r${index + 1}/${order.length}`);
  }
  await mkdir(path.dirname(dataFile), { recursive: true });
  await writeFile(dataFile, `${JSON.stringify(result, null, 1)}\n`);
  process.stdout.write(`\nWrote ${result.length} works\n`);
}

await build();
