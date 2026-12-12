import { execFileSync } from 'node:child_process';
import { cpSync, rmSync } from 'node:fs';
import sharp from 'sharp';

// Keep the CV workflow and the standalone paper sites at their original paths.
// Only tracked project files are public. There are local drafts alongside them.
const files = execFileSync('git', ['ls-files', '-z', 'projects'], { encoding: 'utf8' }).split('\0').filter(Boolean);
rmSync('public/projects', { recursive: true, force: true });
for (const path of files) cpSync(path, 'public/' + path);
cpSync('CV/cv_ryota_maeda.pdf', 'public/CV/cv_ryota_maeda.pdf');

// Keep the paper figures at their original URLs for access to full resolution.
// The standalone pages use these smaller copies only for inline display.
for (const path of files.filter(path => path.endsWith('.jpg') && !path.endsWith('_social.jpg'))) {
  const image = sharp(path);
  const { width } = await image.metadata();
  await Promise.all([640, 960, 1280, 1800].filter(size => size < width).map(size =>
    image.clone().resize(size).webp({ quality: 90 })
      .toFile('public/' + path.replace(/\.jpg$/, '-' + size + '.webp'))
  ));
}
