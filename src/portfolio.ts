import { ordered } from './collections';
import portfolio from './data/portfolio.json';
import { isSeriesId } from './seriesPaths';

// Reuse the same generated files and browser cache across galleries.
export const thumbnail = { width: 800, widths: [160, 240, 320, 360, 480, 640, 800, 1024], quality: 87 };
export const photograph = { widths: [360, 480, 720, 960, 1200, 1440, 1600, 2048, 2560], quality: 92 };

export async function getSeries() {
  const series = await ordered('series');
  return series.map(({ id, data }) => {
    if (!isSeriesId(id)) throw new Error(`Invalid or reserved series path: ${id}`);
    const url = `/photo/${id}.html`;
    const works = data.photos.map(photo => ({
      ...photo,
      label: photo.location ?? photo.subject,
      key: `${id}/${photo.id}`,
      href: `/photo/${id}/${photo.id}.html`,
      seriesUrl: url,
      series: data.title,
    }));
    const cover = data.cover ? works.find(work => work.id === data.cover) : works[0];
    if (!cover) throw new Error(`Missing cover for ${id}: ${data.cover}`);
    const years = works.flatMap(work => work.date ? [work.date.slice(0, 4)] : []).sort();
    const period = [...new Set([years[0], years.at(-1)])].join('–');
    return { ...data, id, url, works, cover, period };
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
  if (new Set(opening).size !== opening.length) {
    throw new Error('Duplicate photograph in cover or slideshow in portfolio.json.');
  }
  const previews: Record<string, string[]> = portfolio.previews;
  const albums = series.slice(0, 3).map(album => {
    const picks = (previews[album.id] ?? []).map(id => resolve(`${album.id}/${id}`));
    const candidates = new Set([...picks, ...album.works]);
    const pair = [...candidates].filter(work => !opening.includes(work)).slice(0, 2);
    return { title: album.title, url: album.url, pair: pair.length ? pair : [album.cover] };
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
