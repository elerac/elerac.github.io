import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import sharp from 'sharp';
import config from '../astro.config.mjs';
import { photoRights } from '../scripts/photo-rights.mjs';

test('build checks case, fragments and image candidates and omits redirects from the sitemap', async t => {
  const cwd = await mkdtemp(join(tmpdir(), 'check-site-'));
  t.after(() => rm(cwd, { recursive: true, force: true }));
  const check = () => promisify(execFile)(process.execPath, [
    fileURLToPath(new URL('../scripts/check-site.mjs', import.meta.url)),
  ], { cwd });
  const dir = join(cwd, 'dist');
  await mkdir(dir);
  const home = '<link rel="canonical" href="' + new URL('/', config.site) + '"><h1 id="one two">Example</h1>';
  await writeFile(join(dir, 'old.html'), '<meta name="robots" content="noindex"><a href="/#one%20two">Home</a>');
  await writeFile(join(dir, 'index.html'), home + '<a href="/Old.html">Old</a><a href="#absent">Section</a><img srcset="missing.webp 2x">');
  await assert.rejects(check(), error => {
    assert.match(error.stderr, /Old\.html/);
    assert.match(error.stderr, /#absent/);
    assert.match(error.stderr, /missing\.webp/);
    return true;
  });
  await writeFile(join(dir, 'index.html'), home + '<a href="/old.html">Old</a>');
  await check();
  const sitemap = await readFile(join(dir, 'sitemap.xml'), 'utf8');
  assert.ok(sitemap.includes('<loc>' + new URL('/', config.site) + '</loc>'));
  assert.ok(!sitemap.includes('old.html'));
});

test('the photo build rejects missing rights and private EXIF on zoom images', async t => {
  const cwd = await mkdtemp(join(tmpdir(), 'check-photo-'));
  t.after(() => rm(cwd, { recursive: true, force: true }));
  const check = () => promisify(execFile)(process.execPath, [
    fileURLToPath(new URL('../scripts/check-site.mjs', import.meta.url)),
  ], { cwd });
  await mkdir(join(cwd, 'dist/_astro'), { recursive: true });
  const photo = { href: '/photo.html', srcset: '/_astro/small.webp 360w, /_astro/full.webp 3840w' };
  await writeFile(join(cwd, 'dist/photo.html'),
    `<link rel="canonical" href="${new URL('/photo.html', config.site)}">
     <a href="/photo.html" data-viewer>Zoom</a>
     <template data-photo='${JSON.stringify(photo)}'></template>`);
  const path = join(cwd, 'dist/_astro/full.webp');
  const sample = sharp({ create: { width: 10, height: 10, channels: 3, background: 'teal' } });
  await sample.clone().withXmp(photoRights).webp().toFile(join(cwd, 'dist/_astro/small.webp'));
  await assert.rejects(check(), /full\.webp/);
  await sample.clone().webp().toFile(path);
  await assert.rejects(check(), /Unexpected photo metadata/);
  await sample.clone().withXmp(photoRights).withExif({ IFD0: { Artist: 'Private' } }).webp().toFile(path);
  await assert.rejects(check(), /Unexpected photo metadata/);
  await sample.clone().withXmp(photoRights).webp().toFile(path);
  await check();
});
