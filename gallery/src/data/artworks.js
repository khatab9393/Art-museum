import data from './artworks.json';

const file = (work, name) => `/art/${work.met}/${name}.webp`;

/** Every work in display order, without texts. */
export const artworks = data.map((work) => ({
  id: work.id,
  category: work.category,
  accession: work.accession,
  url: work.url,
  room: work.room,
  cloisters: work.cloisters,
  images: work.images,
  thumb: file(work, 'thumb'),
  blur: file(work, 'blur'),
  full: file(work, 'full'),
}));

export const artworkCount = artworks.length;

const cache = {};
/** The works with their title, artist, date, medium, size, credit line and story in one language. */
export const localized = (locale) =>
  (cache[locale] ??= artworks.map((work, i) => ({ ...work, ...data[i][locale] })));
