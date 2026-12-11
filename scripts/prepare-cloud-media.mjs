import sharp from 'sharp';
import { access, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { parseArticle } from '../src/content/parser.mjs';

// The first cloud build restores only previously published posters from our own site.
// It never reads posterSource, TMDB, the reference portfolio, or company files.
const repository = 'groupie620-cyber/hr-personal-website';
const baseline = 'https://groupie620-cyber.github.io/hr-personal-website/images/movies/';
const existingPosters = new Set([
  'brighter-summer-day.webp', 'burning.webp', 'capernaum.webp', 'coda.webp',
  'decision-to-leave.webp', 'inside-out-2.webp', 'inside-out.webp', 'legend-of-hei-2.webp',
  'lost-in-the-stars.webp', 'million-pound-note.webp', 'peppermint-candy.webp', 'poetry.webp',
  'pulp-fiction.webp', 'spirited-away.webp', 'umbrellas-of-cherbourg.webp',
  'vertigo.webp', 'vive-l-amour.webp', 'zootopia.webp',
]);
const cloud = process.env.GITHUB_ACTIONS === 'true' && process.env.GITHUB_REPOSITORY === repository;
const root = new URL('../', import.meta.url);
const articlesFolder = new URL('src/content/articles/movies/', root);
const mediaFolder = new URL('public/images/movies/', root);
const maxBytes = 12 * 1024 * 1024;
const errors = [];
let restored = 0;
let retained = 0;

async function exists(path) {
  try { await access(path); return true; } catch { return false; }
}

async function validate(buffer, where) {
  if (!buffer.length || buffer.length > maxBytes) throw Error(`${where}：图片为空或超过 12 MB。`);
  const options = { limitInputPixels: 40_000_000, failOn: 'error' };
  const metadata = await sharp(buffer, options).metadata();
  if (!metadata.width || !metadata.height || !['webp', 'jpeg', 'png', 'gif', 'avif'].includes(metadata.format)) {
    throw Error(`${where}：不是可读取的图片。`);
  }
  // Force image decoding to catch broken/truncated content; the original bytes are saved unchanged.
  await sharp(buffer, options).resize({ width: 1, height: 1, fit: 'inside', withoutEnlargement: true }).png().toBuffer();
  return metadata;
}

async function download(filename) {
  const url = new URL(filename, baseline);
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const response = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(20_000) });
      if (!response.ok) throw Error(`已发布海报返回 HTTP ${response.status}`);
      if (Number(response.headers.get('content-length')) > maxBytes) throw Error('海报超过 12 MB');
      const chunks = [];
      let size = 0;
      const reader = response.body?.getReader();
      if (!reader) throw Error('海报响应没有内容');
      try {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          size += value.byteLength;
          if (size > maxBytes) { await reader.cancel(); throw Error('海报超过 12 MB'); }
          chunks.push(value);
        }
      } finally { reader.releaseLock(); }
      const buffer = Buffer.concat(chunks, size);
      const metadata = await validate(buffer, filename);
      if (metadata.format !== 'webp') throw Error('原站响应不是 WebP 海报');
      return { buffer, metadata };
    } catch (error) {
      if (attempt === 3) throw Error(`${filename}：无法从自己的已发布网站恢复。${error.message}。原有海报必须先能在公开网站访问。`);
      await new Promise(resolve => setTimeout(resolve, attempt * 500));
    }
  }
}

const tasks = [];
const seen = new Set();
for (const file of await readdir(articlesFolder)) {
  if (!file.endsWith('.md')) continue;
  const article = parseArticle(await readFile(new URL(file, articlesFolder), 'utf8'), `movies/${file}`);
  if (!article.published || !article.poster) continue;
  const match = article.poster.match(/^\/images\/movies\/([a-z0-9][a-z0-9._-]*\.(?:webp|png|jpe?g|avif))$/);
  if (!match) {
    errors.push(`movies/${file} → poster：请使用 /images/movies/文件名.webp、.jpg、.png 或 .avif，本步骤不访问外部海报地址。`);
    continue;
  }
  const filename = match[1];
  if (seen.has(filename)) continue;
  seen.add(filename);
  tasks.push({ filename, file });
}
await mkdir(mediaFolder, { recursive: true });
let next = 0;
await Promise.all(Array.from({ length: Math.min(4, tasks.length) }, async () => {
  for (;;) {
    const task = tasks[next++];
    if (!task) return;
    try {
      const destination = new URL(task.filename, mediaFolder);
      if (await exists(destination)) {
        await validate(await readFile(destination), task.filename);
        retained++;
        continue;
      }
      if (!cloud) throw Error(`${task.filename}：本地文件缺失。自动恢复只在 ${repository} 的 GitHub Actions 云端运行；本机和 Netlify 不发起海报下载。`);
      if (!existingPosters.has(task.filename)) throw Error(`${task.filename}：不属于原有 18 张海报。请在允许使用的个人设备，通过 GitHub 添加准备公开的新海报。`);
      const { buffer, metadata } = await download(task.filename);
      await writeFile(destination, buffer);
      restored++;
      console.log(`云端恢复 ${task.filename}：${metadata.width} × ${metadata.height}，保留原分辨率。`);
    } catch (error) { errors.push(`movies/${task.file} → ${error.message}`); }
  }
}));
if (errors.length) {
  console.error(`海报准备未通过（${errors.length} 项）：\n${errors.join('\n')}`);
  process.exit(1);
}
console.log(`海报准备完成：保留 ${retained} 张已存在图片，云端恢复 ${restored} 张。未读取任何 posterSource。`);
