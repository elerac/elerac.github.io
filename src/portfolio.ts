import { ordered } from './collections';
import portfolio from './data/portfolio.json';
import { resolveSharedSeries } from './seriesPaths';

// Reuse the same generated files and browser cache across galleries.
export const thumbnail = { width: 800, widths: [160, 240, 320, 360, 480, 640, 800, 1024], quality: 87 };

// Reserve the full resolution for zoom. Round down to keep portraits within 2560px.
export function photograph(src: Work['src']) {
  const width = Math.max(1, Math.min(src.width, 2560, Math.floor(src.width * 2560 / src.height)));
  const widths = [360, 480, 720, 960, 1200, 1440, 1600, 2048].filter(w => w < width);
  return { width, widths: [...widths, width], quality: 92 };
}

export async function getSeries() {
  const entries = await ordered('series');
  const series = entries.map(({ id, data }) => ({ id, data, shared: false }));
  series.push(...resolveSharedSeries(entries, portfolio.sharedSeries));
  series.sort((a, b) => a.data.order - b.data.order);
  return series.map(({ id, data, shared }) => {
    const url = `/photo/${id}.html`;
    const number = (value: number) => String(value).padStart(2, '0');
    const works = data.photos.map((photo, i) => ({
      title: (photo.location ?? photo.subject)
        ? `${photo.location ?? photo.subject} · ${data.title}`
        : `${data.title} · ${number(i + 1)} / ${number(data.photos.length)}`,
      ...photo,
      label: photo.location ?? photo.subject,
      key: `${id}/${photo.id}`,
      href: `/photo/${id}/${photo.id}.html`,
      seriesUrl: url,
      series: data.title,
    }));
    const cover = data.cover === undefined ? works[0] : works.find(work => work.id === data.cover);
    if (!cover) throw new Error(`Missing cover for ${id}: ${data.cover}`);
    const years = works.flatMap(work => work.date ? [work.date.slice(0, 4)] : []).sort();
    const period = [...new Set([years[0], years.at(-1)])].join('–');
    return { ...data, id, url, works, cover, period, shared };
  });
}

export type Work = Awaited<ReturnType<typeof getSeries>>[number]['works'][number];

export async function getPhotoHome() {
  const series = await getSeries();
  const works = series.flatMap(album => album.works);
  const byKey = new Map(works.map(work => [work.key, work]));
  function resolve(key: string) {
    const work = byKey.get(key);
    if (!work) throw new Error(`Unknown photograph in portfolio.json: ${key}`);
    return work;
  }
  const lead = portfolio.cover ? resolve(portfolio.cover) : series[0].cover;
  const opening = [lead, ...portfolio.slideshow.map(resolve)];
  // Shared series reuse the image object. Reading its .src URL here would
  // also make Astro ship the full JPEG alongside the optimized images.
  const openingImages = new Set(opening.map(work => work.src));
  if (openingImages.size !== opening.length) {
    throw new Error('Duplicate photograph in cover or slideshow in portfolio.json.');
  }
  const featured = new Set<string>();
  const albums = portfolio.previews.map(({ series: id, photos }) => {
    const album = series.find(entry => entry.id === id);
    if (!album) throw new Error(`Unknown featured series: ${id}`);
    if (featured.has(id)) throw new Error(`Duplicate featured series: ${id}`);
    featured.add(id);
    if (new Set(photos).size !== photos.length) throw new Error(`Duplicate preview photograph in ${id}`);
    const picks = photos.map(photo => resolve(`${id}/${photo}`));
    const candidates = new Set([...picks, ...album.works]);
    const previews = [...candidates].filter(work => !openingImages.has(work.src)).slice(0, 3);
    return { title: album.title, url: album.url, previews: previews.length ? previews : [album.cover] };
  });
  const cropY: Record<string, number> = portfolio.cropY;
  for (const [key, percent] of Object.entries(cropY)) {
    resolve(key);
    if (!Number.isFinite(percent) || percent < 0 || percent > 100) {
      throw new Error(`Use a cropY percentage from 0 to 100 for ${key}.`);
    }
  }
  return { opening, cropY, albums, hasMore: series.length > albums.length };
}
