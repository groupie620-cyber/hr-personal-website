import { readFile, readdir, access } from 'node:fs/promises';
import { parseArticle, isSafeUrl } from '../src/content/parser.mjs';

const root = new URL('../', import.meta.url);
const errors = [];
const warnings = [];
const fail = (where, message) => errors.push(`${where}：${message}`);
let config;
try {
  config = JSON.parse(await readFile(new URL('src/content/site.json', root), 'utf8'));
} catch (error) {
  console.error(`内容检查未通过\nsrc/content/site.json：JSON 格式错误。请检查英文双引号和逗号。\n${error.message}`);
  process.exit(1);
}
const required = ['about', 'skills', 'experience', 'projects', 'artifacts', 'play', 'academic', 'awards', 'contact', 'movies'];
const ids = (config.sections || []).map(section => section.id);
if (ids.length !== required.length || new Set(ids).size !== required.length || required.some(id => !ids.includes(id))) {
  fail('src/content/site.json 的 sections', '需要保留 10 个不同栏目编号；建议只修改 name、title 和 intro。');
}
if (!config.site?.title || !config.personal?.name) fail('src/content/site.json', 'site.title 和 personal.name 不能为空。未准备好可填 To be filled in。');
const bounds = config.footprints?.bounds;
if (!bounds || !['west', 'east', 'south', 'north'].every(key => Number.isFinite(Number(bounds[key]))) || bounds.west >= bounds.east || bounds.south >= bounds.north) {
  fail('src/content/site.json 的 footprints.bounds', '请填写有效范围：west < east，south < north。');
}

async function checkUrl(value, where, active = true, kind = 'image') {
  if (!value) return;
  if (!isSafeUrl(value)) return fail(where, '链接不安全或路径包含上级目录；请使用 /images/、/assets/、/attachments/ 或 https:// 链接。');
  if (/^(https?:|mailto:|tel:)/i.test(value) || value.startsWith('#')) return;
  const path = value.replace(/^(\.\/|\/)+/, '').split(/[?#]/)[0];
  if (kind === 'attachment' && !path.startsWith('attachments/')) fail(where, '附件需放在 public/attachments/，引用时填写 /attachments/文件名。');
  try {
    await access(new URL(`public/${path}`, root));
  } catch {
    const message = `${where}：找不到 public/${path}。请先上传对应文件，检查文件名大小写；未准备好可以清空该字段。`;
    (active ? errors : warnings).push(message);
  }
}

await checkUrl(config.personal?.avatar, 'site.json → personal.avatar');
await checkUrl(config.personal?.pixelAvatar, 'site.json → personal.pixelAvatar');
for (const [index, photo] of (config.personal?.photos || []).entries()) {
  if (!photo.src) fail(`site.json → personal.photos 第 ${index + 1} 项`, 'src 不能为空；尚未准备照片时使用 photos: []。');
  else await checkUrl(photo.src, `site.json → personal.photos 第 ${index + 1} 项`);
}
await checkUrl(config.contact?.attachment?.path, 'site.json → contact.attachment.path', true, 'attachment');
if (config.contact?.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(config.contact.email)) fail('site.json → contact.email', '请填写完整邮箱；未准备好请留空。');
for (const [index, link] of (config.contact?.links || []).entries()) {
  if (link.url && !isSafeUrl(link.url)) fail(`site.json → contact.links 第 ${index + 1} 项`, '请填写有效 https:// 链接。');
}

const activeSections = new Set([...ids, 'files', 'footprints', 'notes', 'tools', 'ideas', 'reading']);
const dir = new URL('src/content/articles/', root);
let count = 0;
let visible = 0;
let movieCount = 0;
for (const folder of await readdir(dir, { withFileTypes: true })) {
  if (!folder.isDirectory()) continue;
  if (!activeSections.has(folder.name)) {
    const entries = await readdir(new URL(`${folder.name}/`, dir));
    if (entries.some(file => file.endsWith('.md'))) fail(`articles/${folder.name}`, '未知栏目。请使用修改指南中的栏目目录。');
  }
  const seen = new Set();
  for (const file of await readdir(new URL(`${folder.name}/`, dir))) {
    if (!file.endsWith('.md')) continue;
    const path = `src/content/articles/${folder.name}/${file}`;
    try {
      const article = parseArticle(await readFile(new URL(`${folder.name}/${file}`, dir), 'utf8'), path);
      count++;
      if (article.published && activeSections.has(folder.name)) visible++;
      if (seen.has(article.id)) fail(path, '文章编号重复，请更换文件名。');
      seen.add(article.id);
      if (article.date && !/^\d{4}-\d{2}-\d{2}$/.test(article.date)) fail(path, 'date 使用 YYYY-MM-DD，例如 2026-12-11；可留空。');
      const active = activeSections.has(folder.name) && article.published;
      for (const field of ['poster', 'image', 'cover']) await checkUrl(article[field], `${path} → ${field}`, active);
      for (const [index, image] of [...article.images, ...article.photos].entries()) await checkUrl(image, `${path} → 图片第 ${index + 1} 项`, active);
      await checkUrl(article.attachment, `${path} → attachment`, active, 'attachment');
      for (const field of ['source', 'posterSource', 'url', 'doi']) if (article[field] && !isSafeUrl(article[field])) fail(`${path} → ${field}`, '请使用有效链接。');
      if (folder.name === 'movies') {
        movieCount += article.published ? 1 : 0;
        const banned = ['rating', 'personalRating', 'personalReview', 'review', 'douban', 'doubanRating', 'watched', 'status', 'cast', 'runtime'];
        if (banned.some(field => article[field])) fail(path, '电影只保留海报、片名、年份、导演、地区和类型；请删除评分、评价、已看状态、主演和片长。');
      }
      if (folder.name === 'footprints') {
        const lat = Number(article.lat);
        const lon = Number(article.lon);
        if (article.lat === undefined || article.lon === undefined || !Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) fail(path, '地点需要 lat（纬度）和 lon（经度）数字。');
        else if (bounds && (lat < bounds.south || lat > bounds.north || lon < bounds.west || lon > bounds.east)) fail(path, '地点在地图显示范围之外；请调整 site.json 的 footprints.bounds。');
      }
    } catch (error) {
      errors.push(error.message);
    }
  }
}
if (warnings.length) console.warn(`提示（不阻止发布）：\n${warnings.join('\n')}`);
if (errors.length) {
  console.error(`内容检查未通过（${errors.length} 项）：\n${errors.join('\n')}\n修改帮助：docs/修改指南.md`);
  process.exit(1);
}
console.log(`内容检查通过：${ids.length} 个桌面栏目，${visible} 篇展示内容（含 ${movieCount} 部电影），共检查 ${count} 个 Markdown 文件。`);
