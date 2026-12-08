import config from './site.json';
import {parseArticle} from './parser.mjs';
const files=import.meta.glob('./articles/**/*.md',{eager:true,query:'?raw',import:'default'});
export const articles=Object.entries(files).map(([path,raw])=>parseArticle(raw,path)).sort((a,b)=>a.order-b.order||a.title.localeCompare(b.title));
export const articlesFor=id=>articles.filter(article=>article.section===id);
export default config;
