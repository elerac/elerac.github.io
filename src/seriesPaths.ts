// These older albums still have public URLs that redirect to Astrophotography.
export const legacySeries = {
  'arc-line-disc': ['trails', 'streak', 'moon'],
  'night-skies': ['observer', 'pines', 'power-lines', 'bridge'],
};

const reserved = new Set(['archive', 'photostream', 'series', ...Object.keys(legacySeries)]);

export function isSeriesId(id: string) {
  return typeof id === 'string' && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(id) && !reserved.has(id);
}

// The editorial sequence is independent of the original files and their URLs.
export function selectWorks<T extends { id: string }>(byKey: Map<string, T>, series: string, sequence: string[]): T[] {
  const ids = new Set<string>();
  return sequence.map(ref => {
    const key = ref.includes('/') ? ref : series + '/' + ref;
    const photo = byKey.get(key);
    if (!photo || ids.has(photo.id)) throw new Error(`Unknown or repeated photograph in ${series}: ${key}`);
    ids.add(photo.id);
    return photo;
  });
}

type SharedSeries = {
  id: string;
  order: number;
  title: string;
  statement?: string;
  photos: string[];
};

// Shared series reuse the original metadata, but every work still needs a
// unique URL under the destination series, even across source galleries.
export function resolveSharedSeries<Photo extends { id: string }>(
  entries: { id: string; data: { order: number; photos: Photo[] } }[],
  shared: SharedSeries[],
) {
  const orders = new Map<number, string>();
  const paths = new Set<string>();
  function register(id: string, order: number) {
    if (!isSeriesId(id)) throw new Error(`Invalid or reserved series path: ${id}`);
    if (paths.has(id)) throw new Error(`Duplicate series path: ${id}`);
    if (!Number.isFinite(order)) throw new Error(`Invalid order for series: ${id}`);
    if (orders.has(order)) throw new Error(`Duplicate series order ${order}: ${orders.get(order)} and ${id}`);
    paths.add(id);
    orders.set(order, id);
  }
  const originals = new Map<string, Photo>();
  for (const { id, data } of entries) {
    register(id, data.order);
    for (const photo of data.photos) originals.set(`${id}/${photo.id}`, photo);
  }
  return shared.map(({ id, order, title, statement, photos: keys }) => {
    register(id, order);
    if (!title?.trim()) throw new Error(`Missing title for shared series: ${id}`);
    if (!Array.isArray(keys) || !keys.length) throw new Error(`Missing photos for shared series: ${id}`);
    const ids = new Set<string>();
    const photos = keys.map(key => {
      const photo = originals.get(key);
      if (!photo) throw new Error(`Unknown original photograph in ${id}: ${key}`);
      if (ids.has(photo.id)) throw new Error(`Duplicate photograph path: ${id}/${photo.id}`);
      ids.add(photo.id);
      return photo;
    });
    return { id, shared: true, data: { title, statement, order, photos } };
  });
}
