import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import config from '../astro.config.mjs';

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
