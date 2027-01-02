import Fuse from 'fuse.js';

/** Lowercase and strip diacritics so "Süleyman", "suleyman" and "SÜLEYMAN" all match. */
export const normalizeText = (text) =>
  text
    .replace(/[ıİ]/g, 'i')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .trim();

/**
 * Filter by category, then search by title and artist. Works that contain the text at the
 * start of a word win; only when there are none does a fuzzy search forgive typing mistakes.
 */
export function filterArtworks(items, { query = '', categories = [] } = {}) {
  const pool = categories.length ? items.filter((item) => categories.includes(item.category)) : items;
  const needle = normalizeText(query);
  if (!needle) return pool;
  const indexed = pool.map((item) => ({
    item,
    title: normalizeText(item.title),
    artist: normalizeText(item.artist),
  }));
  const exact = indexed.filter(({ title, artist }) => [title, artist].some((text) => ` ${text.replace(/[(“]/g, ' ')}`.includes(` ${needle}`)));
  if (exact.length) return exact.map(({ item }) => item);
  const fuse = new Fuse(indexed, { keys: ['title', 'artist'], threshold: 0.35, ignoreLocation: true });
  return fuse.search(needle).map((hit) => hit.item.item);
}

export const toggle = (list, value) =>
  list.includes(value) ? list.filter((v) => v !== value) : [...list, value];

/** Read the filter state from the URL (?q=…&c=a,b). */
export function readFilters(search = location.search) {
  const params = new URLSearchParams(search);
  return {
    query: params.get('q') ?? '',
    categories: (params.get('c') ?? '').split(',').filter(Boolean),
  };
}

/** Mirror the filter state into the URL without adding a history entry. */
export function writeFilters({ query, categories }) {
  const params = new URLSearchParams();
  if (query.trim()) params.set('q', query.trim());
  if (categories.length) params.set('c', categories.join(','));
  const qs = params.toString();
  history.replaceState(history.state, '', location.pathname + (qs ? `?${qs}` : ''));
}
