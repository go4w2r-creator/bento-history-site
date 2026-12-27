#!/usr/bin/env node
// Сборка статики для GitHub Pages в docs/ (web/ + public/media, все пути относительные).
// Запуск: node scripts/build_pages.mjs
import { cp, mkdir, readdir, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WEB = path.join(ROOT, 'web');
const MEDIA = path.join(ROOT, 'public', 'media');
const OUT = path.join(ROOT, 'docs');

// Что пересобираем в docs/: только артефакты сайта, markdown-документацию не трогаем
const GENERATED = ['index.html', 'manifest.webmanifest', 'sw.js', 'css', 'js', 'assets', 'media', '.nojekyll'];

async function exists(p) {
  try { await stat(p); return true; } catch { return false; }
}

async function countFiles(dir) {
  let n = 0;
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    n += entry.isDirectory() ? await countFiles(path.join(dir, entry.name)) : 1;
  }
  return n;
}

if (!(await exists(path.join(MEDIA, 'manifest.json')))) {
  console.error('Нет public/media/manifest.json — сначала запусти: python3 scripts/process_media.py');
  process.exit(1);
}

await mkdir(OUT, { recursive: true });
for (const name of GENERATED) {
  await rm(path.join(OUT, name), { recursive: true, force: true });
}

await cp(WEB, OUT, { recursive: true });
await cp(MEDIA, path.join(OUT, 'media'), { recursive: true });
await writeFile(path.join(OUT, '.nojekyll'), '');

const mediaFiles = await countFiles(path.join(OUT, 'media'));
console.log(`docs/ собрана: web/ + media/ (${mediaFiles} файлов) + .nojekyll`);
console.log('GitHub Pages: Settings → Pages → Source: Deploy from a branch → main / docs');
