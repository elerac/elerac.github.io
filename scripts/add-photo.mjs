import { mkdir, open, readFile, readdir, rename, unlink, writeFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';
import { basename, extname, join } from 'node:path';
import sharp from 'sharp';
import { readCapture } from './capture.mjs';
import { isSeriesId } from '../src/seriesPaths.ts';

const args = process.argv.slice(2);
const [slug, source, alt, fourth, fifth] = args.filter(arg => arg !== '--no-exif');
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

// Keep the original outside the repository. Sharp strips EXIF, including GPS.
const image = sharp(source);
const capture = args.includes('--no-exif') ? undefined : readCapture((await image.metadata()).exif);
const jpeg = await image.autoOrient()
  .resize(2560, 2560, { fit: 'inside', withoutEnlargement: true })
  .jpeg({ quality: 95, chromaSubsampling: '4:4:4' }).toBuffer();
await mkdir(dir, { recursive: true });

// Only one importer may read and replace this series at a time. Renaming the
// finished temporary file publishes the complete JSON and releases the lock.
const temp = manifest + '.tmp';
async function beginUpdate() {
  for (let attempt = 0; ; attempt++) {
    try {
      return await open(temp, 'wx');
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
      if (attempt === 80) throw new Error('Series is busy or an interrupted import left ' + temp);
      await delay(25);
    }
  }
}

const update = await beginUpdate();
try {
  let series;
  try {
    series = JSON.parse(await readFile(manifest, 'utf8'));
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    const title = slug.split('-').map(word => word[0].toUpperCase() + word.slice(1)).join(' ');
    const folders = (await readdir(root, { withFileTypes: true })).filter(entry => entry.isDirectory());
    series = { title, order: folders.length, photos: [] };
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
