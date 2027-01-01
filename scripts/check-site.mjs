import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { parse } from 'parse5';
import sharp from 'sharp';
import config from '../astro.config.mjs';
import { photoRights } from './photo-rights.mjs';

// Use the emitted filenames, including case, even on a case-insensitive Mac.
const origin = new URL(config.site).origin;
const files = new Set(readdirSync('dist', { recursive: true, withFileTypes: true })
  .filter(entry => entry.isFile())
  .map(entry => relative('dist', join(entry.parentPath, entry.name)).split(sep).join('/')));
const anchors = new Map();
const references = [];
const photoAssets = new Set();
const pages = [];
const errors = [];

function* elements(node) {
  if (node.tagName) yield node;
  for (const child of node.childNodes ?? []) yield* elements(child);
}

for (const file of files) {
  if (!file.endsWith('.html')) continue;
  const document = parse(readFileSync('dist/' + file, 'utf8'));
  const page = new URL('/' + file.replace(/(^|\/)index\.html$/, '$1'), origin);
  const ids = new Set();
  anchors.set(file, ids);
  let canonical;
  let noindex = false;
  const viewerLinks = [];
  const viewerPhotos = [];
  let direct = false;
  const check = value => {
    if (!value) return;
    const url = new URL(value, page);
    if (url.origin === origin) references.push({ file, url });
  };

  for (const { tagName, attrs } of elements(document)) {
    const a = Object.fromEntries(attrs.map(({ name, value }) => [name, value]));
    if (a.id) {
      if (ids.has(a.id)) errors.push(file + ' duplicate id #' + a.id);
      ids.add(a.id);
    }
    // Absolute links to other GitHub Pages projects can share this origin.
    if (tagName !== 'a' || !/^(?:https?:)?\/\//i.test(a.href)) check(a.href);
    check(a.src);
    check(a.poster);
    if (tagName === 'dialog' && a['data-context'] === 'series' && 'open' in a) direct = true;
    if (tagName === 'a' && 'data-viewer' in a) viewerLinks.push(a.href);
    const photo = a['data-photo'] && JSON.parse(a['data-photo']);
    if (photo) {
      viewerPhotos.push(photo.href);
      for (const key of ['href', 'seriesUrl', 'display', 'full', 'cover']) check(photo[key]);
    }
    for (const set of [a.srcset, photo?.srcset]) {
      if (!set || set.includes('data:')) continue;
      for (const image of set.split(',')) check(image.trim().split(/\s+/)[0]);
    }
    if (a.property === 'og:image' || a.property === 'og:url') check(a.content);
    if (a.name === 'robots' && /\bnoindex\b/i.test(a.content)) noindex = true;
    if (a.rel === 'canonical') canonical = a.href;
  }
  // The viewer steps in template order and returns to the matching link in the source gallery.
  if (viewerLinks.length !== viewerPhotos.length || new Set(viewerLinks).size !== viewerLinks.length ||
      viewerLinks.some((url, i) => url !== viewerPhotos[i])) {
    errors.push(file + ' viewer photos must match the gallery links in order');
  }
  if (direct && !viewerPhotos.includes(page.pathname)) errors.push(file + ' missing initial viewer photo');
  if (!noindex) {
    if (canonical !== page.href) errors.push(file + ' expected canonical ' + page.href);
    pages.push(page.href);
  }
}

for (const { file, url } of references) {
  const target = decodeURIComponent(url.pathname.slice(1)) + (url.pathname.endsWith('/') ? 'index.html' : '');
  if ((file === 'photo.html' || file.startsWith('photo/')) && /^_astro\/.*\.(?:avif|webp|jpe?g)$/i.test(target)) {
    photoAssets.add(target);
  }
  const id = decodeURIComponent(url.hash.slice(1));
  if (!files.has(target) || (id && anchors.has(target) && !anchors.get(target).has(id))) {
    errors.push(file + ' → ' + url.pathname + url.hash);
  }
}
if (!pages.length) errors.push('No indexable pages found');
if (errors.length) throw new Error([...new Set(errors)].join('\n'));

// Catch missing credits and accidental metadata leaks, including cached
// renditions, social previews and the full-size links in the viewer.
if (files.has('photo.html') && !photoAssets.size) throw new Error('No portfolio images found');
for (const file of photoAssets) {
  const { xmpAsString, exif, iptc } = await sharp(join('dist', file)).metadata();
  if (exif || iptc || xmpAsString !== photoRights) throw new Error('Unexpected photo metadata: ' + file);
}
console.log(`Checked rights metadata on ${photoAssets.size} portfolio images.`);

const entries = pages.sort().map(url => '  <url><loc>' + url.replaceAll('&', '&amp;') + '</loc></url>');
writeFileSync('dist/sitemap.xml', [
  '<?xml version="1.0" encoding="UTF-8"?>',
  '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
  ...entries, '</urlset>', '',
].join('\n'));
writeFileSync('dist/robots.txt', 'Sitemap: ' + origin + '/sitemap.xml\n');
console.log(`Checked ${references.length} local references in ${anchors.size} HTML files. Sitemap contains ${pages.length} pages.`);
