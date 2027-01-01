import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import sharp from 'sharp';
import { photoRights } from '../scripts/photo-rights.mjs';
import photoService from '../scripts/photo-service.mjs';
import { readCapture } from '../scripts/capture.mjs';
import { photoRows } from '../src/photoRows.ts';
import { isSeriesId, resolveSharedSeries, selectWorks } from '../src/seriesPaths.ts';

const run = promisify(execFile);
const importer = fileURLToPath(new URL('../scripts/add-photo.mjs', import.meta.url));

test('portfolio JPEGs in the public repository contain only the creator credit', async () => {
  const root = fileURLToPath(new URL('../src/photography/', import.meta.url));
  const files = (await readdir(root, { recursive: true })).filter(file => /\.jpe?g$/i.test(file));
  assert.ok(files.length);
  for (const file of files) {
    const { xmpAsString, exif, iptc } = await sharp(join(root, file)).metadata();
    assert.equal(xmpAsString, photoRights, file);
    assert.ok(!exif && !iptc, file);
  }
});

test('new series cannot replace photostream, index or redirect pages', () => {
  for (const id of ['photostream', 'archive', 'series', 'night-skies', 'arc-line-disc', '../foo', 'a--b']) {
    assert.equal(isSeriesId(id), false, id);
  }
  assert.equal(isSeriesId('new-work'), true);
});

test('editions select and order photos without changing the archive', () => {
  const photos = new Map(['sky/a', 'sky/b', 'dawn/c', 'dawn/b'].map(key => [key, { id: key.split('/')[1], key }]));
  const select = ids => selectWorks(photos, 'sky', ids);
  assert.deepEqual(select(['dawn/c', 'a']).map(p => p.key), ['dawn/c', 'sky/a']);
  assert.deepEqual([...photos.keys()], ['sky/a', 'sky/b', 'dawn/c', 'dawn/b']);
  assert.throws(() => select(['missing']), /Unknown or repeated/);
  assert.throws(() => select(['b', 'b']), /Unknown or repeated/);
  assert.throws(() => select(['b', 'dawn/b']), /Unknown or repeated/);
});

test('shared series resolve exact original keys in sequence and keep routes unique', () => {
  const entries = [
    { id: 'north', data: { order: 1, photos: [{ id: 'sky' }] } },
    { id: 'south', data: { order: 2, photos: [{ id: 'sky' }, { id: 'sea' }] } },
  ];
  const shared = { id: 'trip', title: 'Trip', order: 3, photos: ['south/sea', 'north/sky'] };
  const [trip] = resolveSharedSeries(entries, [shared]);
  assert.equal(trip.shared, true);
  assert.equal(trip.data.photos[0], entries[1].data.photos[1]);
  assert.equal(trip.data.photos[1], entries[0].data.photos[0]);
  const resolve = changes => resolveSharedSeries(entries, [{ ...shared, ...changes }]);
  assert.throws(() => resolve({ id: 'north' }), /Duplicate series path/);
  assert.throws(() => resolve({ id: 'archive' }), /reserved series path/);
  assert.throws(() => resolve({ id: 'photostream' }), /reserved series path/);
  assert.throws(() => resolve({ order: 2 }), /Duplicate series order/);
  assert.throws(() => resolve({ photos: [] }), /Missing photos/);
  assert.throws(() => resolve({ photos: ['north/sky', 'south/sky'] }), /Duplicate photograph path/);
  assert.throws(() => resolve({ photos: ['north/sky/extra'] }), /Unknown original/);
  assert.throws(() => resolve({ photos: ['north/sea'] }), /Unknown original/);
  assert.throws(() => resolveSharedSeries(entries, [shared, shared]), /Duplicate series path/);
});

test('parallel new series follow the highest order across original and shared series', async t => {
  const cwd = await mkdtemp(join(tmpdir(), 'portfolio-order-'));
  t.after(() => rm(cwd, { recursive: true, force: true }));
  const root = join(cwd, 'src/photography');
  await mkdir(join(root, 'original'), { recursive: true });
  await mkdir(join(cwd, 'src/data'));
  await writeFile(join(root, 'original/series.json'), JSON.stringify({ order: 7 }));
  await writeFile(join(cwd, 'src/data/portfolio.json'), JSON.stringify({
    sharedSeries: [{ id: 'trip', order: 12 }],
  }));
  await sharp({ create: { width: 24, height: 32, channels: 3, background: 'white' } })
    .jpeg().toFile(join(cwd, 'sky.jpg'));
  const add = slug => run(process.execPath, [importer, slug, 'sky.jpg', 'Sky'], { cwd });
  await assert.rejects(add('trip'), /Edit shared series/);
  const slugs = ['north', 'south', 'west'];
  await Promise.all(slugs.map(add));
  const orders = await Promise.all(slugs.map(async slug =>
    JSON.parse(await readFile(join(root, slug, 'series.json'), 'utf8')).order));
  assert.deepEqual(orders.sort((a, b) => a - b), [13, 14, 15]);
  assert.deepEqual((await readdir(root)).sort(), ['north', 'original', 'south', 'west']);
});

test('parallel imports preserve all photos, strip EXIF and never overwrite an existing file', async t => {
  const cwd = await mkdtemp(join(tmpdir(), 'portfolio-test-'));
  t.after(() => rm(cwd, { recursive: true, force: true }));
  const dir = join(cwd, 'src/photography/new-work');
  const manifest = join(dir, 'series.json');
  const add = id => run(process.execPath, [importer, 'new-work', id + '.jpg', 'Example', '2024-02-29'], { cwd });
  const ids = ['one', 'two', 'three', 'four'];
  const photo = sharp({ create: { width: 24, height: 32, channels: 3, background: 'white' } })
    .withExif({ IFD0: { Model: 'Test camera', Artist: 'Private name' } });
  for (const id of ids) await photo.clone().jpeg().toFile(join(cwd, id + '.jpg'));
  await Promise.all(ids.map(add));
  const before = await readFile(manifest, 'utf8');
  const { photos } = JSON.parse(before);
  assert.deepEqual(photos.map(p => p.id).sort(), ids.sort());
  for (const { src, capture } of photos) {
    assert.deepEqual(capture, { camera: 'Test camera' });
    assert.equal((await sharp(join(dir, src)).metadata()).exif, undefined);
  }
  await assert.rejects(add('one'), /Photo ID already exists/);
  assert.equal(await readFile(manifest, 'utf8'), before);
  assert.equal((await readdir(dir)).length, ids.length + 1);
});

test('photostream rows keep mixed aspect ratios and a short last row at a reasonable height', () => {
  for (const width of [340, 800, 1200, 1480]) {
    for (const count of [11, 1000]) {
      const ratios = Array.from({ length: count }, (_, i) => i % 3 === 0 ? 2 / 3 : 1.5);
      const heights = photoRows(ratios, width, 4);
      assert.equal(heights.length, count);
      assert.ok(heights.every((height, i) => height > 0 && height * ratios[i] <= width + .01));
      const average = heights.reduce((a, b) => a + b) / count;
      assert.ok(heights.at(-1) <= average * 1.3);
    }
  }
});

test('imports default to a 3840px long edge and never enlarge smaller originals', async t => {
  const cwd = await mkdtemp(join(tmpdir(), 'portfolio-zoom-'));
  t.after(() => rm(cwd, { recursive: true, force: true }));
  for (const [id, height, limit, flags] of [
    ['regular', 4000, 3840, []],
    ['large', 4000, 3840, ['--hi-res']],
    ['medium', 3000, 3000, []],
    ['small', 1000, 1000, ['--no-exif']],
  ]) {
    const file = id + '.jpg';
    await sharp({ create: { width: 120, height, channels: 3, background: 'white' } })
      .withExif({ IFD0: { Artist: 'Private name' } }).withXmp('<private>location</private>')
      .jpeg().toFile(join(cwd, file));
    await run(process.execPath, [importer, 'vertical', file, 'Portrait', ...flags], { cwd });
    const image = await sharp(join(cwd, 'src/photography/vertical', file)).metadata();
    assert.equal(image.height, limit);
    assert.equal(image.exif, undefined);
    assert.equal(image.xmpAsString, photoRights);
  }
});

test('Canon EOS R6m2 imports use the full Mark II model name', async () => {
  const source = await sharp({ create: { width: 16, height: 16, channels: 3, background: 'white' } })
    .withExif({ IFD0: { Model: 'Canon EOS R6m2' } }).jpeg().toBuffer();
  assert.equal(readCapture((await sharp(source).metadata()).exif).camera, 'Canon EOS R6 Mark II');
});

test('photo credits follow every format and do not appear on unrelated illustrations', async () => {
  assert.match(photoRights, /<dc:creator><rdf:Seq><rdf:li>Ryota Maeda<\/rdf:li><\/rdf:Seq><\/dc:creator>/);
  assert.doesNotMatch(photoRights, /dc:rights|xmpRights|elerac\.github\.io/);
  const sample = sharp({ create: { width: 100, height: 50, channels: 3, background: 'teal' } });
  const photo = await sample.clone().withXmp(photoRights).jpeg().toBuffer();
  const figure = await sample.clone().jpeg().toBuffer();
  for (const format of ['jpg', 'webp', 'avif']) {
    const options = { format, width: 60, quality: 87 };
    const render = async input => (await photoService.transform(input, options, { service: { config: {} } }, console)).data;
    const a = await render(photo);
    const b = await render(figure);
    assert.equal((await sharp(a).metadata()).xmpAsString, photoRights);
    assert.equal((await sharp(b).metadata()).xmp, undefined);
    assert.deepEqual(await sharp(a).raw().toBuffer(), await sharp(b).raw().toBuffer());
  }
});
