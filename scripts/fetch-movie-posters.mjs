import {readFile,readdir,mkdir,access} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';
import {parseArticle} from '../src/content/parser.mjs';
const root=new URL('../',import.meta.url),folder=new URL('src/content/articles/movies/',root);
const movies=[];for(const file of await readdir(folder)){if(file.endsWith('.md'))movies.push(parseArticle(await readFile(new URL(file,folder),'utf8'),'movies/'+file));}
async function prepare(article){
 if(!article.posterSource)return;
 if(!/^\/images\/movies\/[a-z0-9-]+\.webp$/.test(article.poster))throw Error('电影海报路径需要 /images/movies/英文文件名.webp：'+article.title);
 const target=new URL('public'+article.poster,root);try{await access(target);return;}catch{}
 const source=new URL(article.posterSource);if(source.protocol!=='https:')throw Error('海报来源需要 HTTPS：'+article.title);
 await mkdir(new URL('.',target),{recursive:true});let bytes;
 for(let attempt=0;attempt<2;attempt++){try{const response=await fetch(source,{signal:AbortSignal.timeout(20000),headers:{'User-Agent':'PersonalMovieShelf/1.0','Accept':'image/*'}});if(!response.ok||!response.headers.get('content-type')?.startsWith('image/'))throw Error('海报下载失败 '+response.status);bytes=Buffer.from(await response.arrayBuffer());break;}catch(error){if(attempt===1)throw Error(article.title+'：'+error.message);}}
 const metadata=await sharp(bytes).metadata();if(!metadata.width||metadata.width<500)throw Error(article.title+'：海报源宽度不足500像素');
 await sharp(bytes).rotate().resize({width:500,withoutEnlargement:true}).webp({quality:90,effort:4}).toFile(fileURLToPath(target));
 console.log('海报已准备：'+article.title+' · 500px');
}
let cursor=0;await Promise.all(Array.from({length:4},async()=>{while(cursor<movies.length){const article=movies[cursor++];await prepare(article);}}));
console.log('电影静态海报准备完成');
