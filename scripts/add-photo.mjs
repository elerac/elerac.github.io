import { mkdir, open, readFile, readdir, rename, unlink, writeFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { basename, extname, join } from 'node:path';
import sharp from 'sharp';
import { readCapture } from './capture.mjs';
import { photoRights } from './photo-rights.mjs';
import { isSeriesId } from '../src/seriesPaths.ts';

const args = process.argv.slice(2);
// Older invocations used --hi-res to request what is now the default.
const [slug, source, alt, fourth, fifth] = args.filter(arg => arg !== '--no-exif' && arg !== '--hi-res');
// Also accept the previous optional caption before the date.
const dateOnly = fifth === undefined && /^\d{4}-\d{2}-\d{2}$/.test(fourth ?? '');
const date = dateOnly ? fourth : fifth;
const caption = dateOnly ? undefined : fourth;
if (!isSeriesId(slug ?? '') || !source || !alt?.trim()) {
  console.error('Usage: npm run photo:add -- series-name /path/to/photo.jpg "Image description" [YYYY-MM-DD] [--no-exif]');
  process.exit(1);
}

if (date && (!/^\d{4}-\d{2}-\d{2}$/.test(date) || isNaN(Date.parse(date)) || new Date(date).toISOString().slice(0,10) !== date)) {
  throw new Error('Use a valid date in YYYY-MM-DD format.');
}
const root = 'src/photography';
const dir = join(root, slug);
const manifest = join(dir, 'series.json');
const name = basename(source, extname(source)).toLowerCase().replace(/[^a-z0-9_-]+/g, '-');
if (!/[a-z0-9]/.test(name)) throw new Error('Use a filename containing Latin letters or digits.');
const filename = name + '.jpg';

async function readJson(path) {
  try {
    return JSON.parse(await readFile(path, 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
}

const portfolio = await readJson('src/data/portfolio.json');
const shared = portfolio?.sharedSeries ?? [];
if (shared.some(series => series.id === slug)) {
  throw new Error('Edit shared series in src/data/portfolio.json: ' + slug);
}

async function nextOrder() {
  const entries = await readdir(root, { withFileTypes: true });
  const manifests = await Promise.all(entries.filter(entry => entry.isDirectory())
    .map(entry => readJson(join(root, entry.name, 'series.json'))));
  const orders = [...manifests, ...shared].filter(Boolean).map(series => series.order);
  if (!orders.every(Number.isFinite)) throw new Error('Every series needs a numeric order.');
  return orders.length ? Math.max(...orders) + 1 : 1;
}

// Keep the original outside the repository. Sharp strips EXIF, including GPS.
const image = sharp(source);
const capture = args.includes('--no-exif') ? undefined : readCapture((await image.metadata()).exif);
const longEdge = 3840;
const jpeg = await image.autoOrient()
  .resize(longEdge, longEdge, { fit: 'inside', withoutEnlargement: true })
  .withXmp(photoRights)
  .jpeg({ quality: 95, chromaSubsampling: '4:4:4' }).toBuffer();
await mkdir(dir, { recursive: true });

// The order is global, so parallel imports into different series also share
// this lock. Renaming the finished manifest releases it atomically.
const temp = join(root, 'series.json.tmp');
async function beginUpdate() {
  for (let attempt = 0; ; attempt++) {
    try {
      return await open(temp, 'wx');
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
      if (attempt === 80) throw new Error('Photo import is busy or an interrupted import left ' + temp);
      await delay(25);
    }
  }
}

const update = await beginUpdate();
try {
  let series = await readJson(manifest);
  if (series === undefined) {
    const title = slug.split('-').map(word => word[0].toUpperCase() + word.slice(1)).join(' ');
    series = { title, order: await nextOrder(), photos: [] };
  }
  if (series.photos.some(photo => photo.id === name)) throw new Error('Photo ID already exists: ' + name);
  series.photos.push({ id: name, src: './' + filename, alt, caption: caption || undefined, date, capture });
  await update.writeFile(JSON.stringify(series, null, 2) + '\n');
  await update.close();
  const output = join(dir, filename);
  await writeFile(output, jpeg, { flag: 'wx' });
  try {
    await rename(temp, manifest);
  } catch (error) {
    await unlink(output);
    throw error;
  }
} catch (error) {
  await update.close();
  await unlink(temp);
  throw error;
}
console.log('Added', filename, 'to', manifest);
