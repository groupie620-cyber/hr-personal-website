import config from './site.json';
import { parseArticle, isSafeUrl } from './parser.mjs';

export const site = config;
export const sections = config.sections;
const files = import.meta.glob('./articles/**/*.md', { query: '?raw', import: 'default', eager: true });
export const articles = Object.entries(files)
  .map(([path, raw]) => parseArticle(raw, path))
  .filter(article => article.published)
  .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title, 'zh-CN') || a.id.localeCompare(b.id));
export const getArticles = section => articles.filter(article => article.section === section);
export const findArticle = (section, id) => getArticles(section).find(article => article.id === id);

// Local files must work on both / and GitHub Pages' /hr-personal-website/.
export function assetUrl(value) {
  const path = String(value || '').trim();
  if (!path || !isSafeUrl(path)) return '';
  if (/^(https?:|mailto:|tel:)/i.test(path) || path.startsWith('#')) return path;
  return `${import.meta.env.BASE_URL}${path.replace(/^(\.\/|\/)+/, '')}`;
}

export const articlesFor = getArticles;
export default config;
