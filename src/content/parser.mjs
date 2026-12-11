// Deliberately flat metadata: each editable field occupies one line.
export function parseArticle(raw, path) {
  const normalized = raw.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n');
  const match = normalized.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
  if (!match) throw Error(`文章 ${path}：文件开头需要两行 --- 包住信息区。`);
  const meta = {};
  for (const [index, line] of match[1].split('\n').entries()) {
    if (!line.trim() || line.trimStart().startsWith('#')) continue;
    const split = line.indexOf(':');
    if (split < 1) throw Error(`文章 ${path} 第 ${index + 2} 行：请使用 字段名: 内容。`);
    const key = line.slice(0, split).trim();
    if (Object.hasOwn(meta, key)) throw Error(`文章 ${path}：${key} 重复填写。`);
    const value = line.slice(split + 1).trim();
    if (/^["']/.test(value) && value.at(-1) !== value[0]) {
      throw Error(`文章 ${path} 第 ${index + 2} 行：${key} 的引号没有闭合。`);
    }
    meta[key] = value.replace(/^(["'])([\s\S]*)\1$/, '$2');
  }
  if (!meta.title) throw Error(`文章 ${path}：请填写 title（标题）。`);
  if (!['true', 'false'].includes(meta.sample)) throw Error(`文章 ${path}：sample 必须是 true 或 false。`);
  if (meta.published && !['true', 'false'].includes(meta.published)) throw Error(`文章 ${path}：published 必须是 true 或 false。`);
  const order = Number(meta.order || 100);
  if (!Number.isFinite(order)) throw Error(`文章 ${path}：order（顺序）必须是数字。`);
  const parts = path.replace(/\\/g, '/').split('/');
  const list = value => (value || '').split('|').map(item => item.trim()).filter(Boolean);
  return {
    ...meta,
    id: parts.at(-1).replace(/\.md$/i, ''),
    section: parts.at(-2),
    sourceFile: path,
    sample: meta.sample === 'true',
    published: meta.published !== 'false',
    order,
    images: list(meta.images),
    photos: list(meta.photos),
    tags: list(meta.tags),
    body: match[2],
  };
}

export function isSafeUrl(value) {
  const url = String(value || '').trim();
  if (!url) return true;
  if (/[\u0000-\u001f\u007f\\]/.test(url) || url.startsWith('//')) return false;
  if (/^(https?:|mailto:|tel:)/i.test(url)) return true;
  if (/^[a-z][a-z\d+.-]*:/i.test(url)) return false;
  return !url.split(/[?#]/)[0].split('/').some(segment => segment === '..');
}
