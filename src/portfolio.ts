import { ordered } from './collections';
import portfolio from './data/portfolio.json';
import { resolveSharedSeries, selectWorks } from './seriesPaths';

const number = (value: number) => String(value).padStart(2, '0');
const stream = '/photo/photostream.html';

export async function getPortfolio() {
  const entries = await ordered('series');
  const sources = entries.map(({ id, data }) => ({ id, data, shared: false }));
  sources.push(...resolveSharedSeries(entries, portfolio.sharedSeries));

  // Files keep their original URLs even when an edit moves a photo to another series.
  const archive = sources.flatMap(({ id, data, shared }) => data.photos.map(photo => {
    const key = id + '/' + photo.id;
    return { ...photo, key, shared, folder: id, href: '/photo/' + key + '.html' };
  }));
  const byKey = new Map(archive.map(photo => [photo.key, photo]));
  if (new Set(portfolio.series).size !== portfolio.series.length) throw new Error('Duplicate series in portfolio.json');
  const selected = portfolio.series.map(id => {
    const source = sources.find(s => s.id === id);
    if (!source) throw new Error('Unknown series in portfolio.json: ' + id);
    const { data } = source;
    const sequence = data.edition?.sequence ?? data.photos.map(photo => photo.id);
    const photos = selectWorks(byKey, id, sequence);
    return { id, data, title: data.title, url: '/photo/' + id + '.html', photos };
  });

  const membership = new Map<string, { title: string; url: string; counter: string }>();
  for (const { title, url, photos } of selected) {
    photos.forEach(({ key }, i) => {
      if (membership.has(key)) throw new Error('Photograph selected twice: ' + key);
      membership.set(key, { title, url, counter: number(i + 1) + ' / ' + number(photos.length) });
    });
  }
  const photos = archive.map(photo => {
    const album = membership.get(photo.key);
    const label = photo.location ?? photo.subject;
    const streamAnchor = 'work-' + photo.key;
    return {
      ...photo, label, streamAnchor,
      series: album?.title ?? 'Photostream',
      seriesUrl: album ? album.url + '#work-' + photo.id : stream + '#' + streamAnchor,
      title: !album ? (label ?? photo.alt) : label ? label + ' · ' + album.title : album.title + ' · ' + album.counter,
    };
  });
  const worksByKey = new Map(photos.map(work => [work.key, work]));
  const series = selected.map(({ id, title, data, url, photos }, index) => {
    const works = photos.map(photo => worksByKey.get(photo.key)!);
    const cover = data.cover === undefined ? works[0] : works.find(work => work.id === data.cover);
    if (!cover) throw new Error(`Missing cover for ${id}: ${data.cover}`);
    const years = works.flatMap(work => work.date ? [work.date.slice(0, 4)] : []).sort();
    const period = [...new Set([years[0], years.at(-1)])].join('–');
    const next = selected[(index + 1) % selected.length];
    return {
      id, title, url, works, cover, period, statement: data.statement, edition: data.edition,
      nextSeries: { title: next.title, url: next.url },
    };
  });

  // Resolve old series bookmarks, including links to a particular photograph.
  const retired = sources.filter(source => !portfolio.series.includes(source.id)).map(({ id, data, shared }) => {
    const originals = shared ? portfolio.sharedSeries.find(item => item.id === id)!.photos : undefined;
    const links = data.photos.map((photo, i) => worksByKey.get(originals?.[i] ?? id + '/' + photo.id)!);
    const first = links.find(work => membership.has(work.key));
    return { id, links, destination: first?.seriesUrl ?? stream, title: first?.series ?? 'Photostream' };
  });
  return { series, photos: photos.filter(photo => !photo.shared), retired };
}

export type Album = Awaited<ReturnType<typeof getPortfolio>>['series'][number];
export type Work = Album['works'][number];

export async function getPhotoHome() {
  const { series, photos } = await getPortfolio();
  const byKey = new Map(photos.map(work => [work.key, work]));
  function resolve(key: string) {
    const work = byKey.get(key);
    if (!work) throw new Error('Unknown photograph in portfolio.json: ' + key);
    return work;
  }
  const lead = portfolio.cover ? resolve(portfolio.cover) : series[0].cover;
  const opening = [lead, ...portfolio.slideshow.map(resolve)];
  if (new Set(opening.map(work => work.src)).size !== opening.length) {
    throw new Error('Duplicate photograph in cover or slideshow in portfolio.json.');
  }
  const cropY: Record<string, number> = portfolio.cropY;
  for (const [key, percent] of Object.entries(cropY)) {
    resolve(key);
    if (!Number.isFinite(percent) || percent < 0 || percent > 100) {
      throw new Error(`Use a cropY percentage from 0 to 100 for ${key}.`);
    }
  }
  return { opening, cropY, albums: series };
}
