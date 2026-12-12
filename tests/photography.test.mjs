import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import sharp from 'sharp';
import { photoRows } from '../src/photoRows.ts';
import { isSeriesId } from '../src/seriesPaths.ts';

const run = promisify(execFile);
const importer = fileURLToPath(new URL('../scripts/add-photo.mjs', import.meta.url));

test('new series cannot replace archive, index or redirect pages', () => {
  for (const id of ['archive', 'series', 'night-skies', 'arc-line-disc', '../foo', 'a--b']) {
    assert.equal(isSeriesId(id), false, id);
  }
  assert.equal(isSeriesId('new-work'), true);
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

test('archive rows keep mixed aspect ratios and a short last row at a reasonable height', () => {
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
