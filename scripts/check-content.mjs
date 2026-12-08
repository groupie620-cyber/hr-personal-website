import {readFile,readdir} from 'node:fs/promises';
import {parseArticle} from '../src/content/parser.mjs';
const root=new URL('../',import.meta.url);const config=JSON.parse(await readFile(new URL('src/content/site.json',root),'utf8'));const ids=config.sections.map(s=>s.id);
if(ids.length!==6||new Set(ids).size!==6)throw Error('配置需要六个唯一栏目');
let count=0;const dir=new URL('src/content/articles/',root);
for(const folder of await readdir(dir,{withFileTypes:true})){if(!folder.isDirectory())continue;if(!ids.includes(folder.name))throw Error('未知栏目：'+folder.name);for(const file of await readdir(new URL(folder.name+'/',dir))){if(!file.endsWith('.md'))continue;const a=parseArticle(await readFile(new URL(folder.name+'/'+file,dir),'utf8'),folder.name+'/'+file);if(!a.body.trim())throw Error('文章正文不能为空');if(a.date&&!/^\d{4}-\d{2}-\d{2}$/.test(a.date))throw Error('日期应为 YYYY-MM-DD');if(a.attachment&&!a.attachment.startsWith('/attachments/'))throw Error('附件需放在 /attachments/');count++;}}
console.log('内容检查通过：'+ids.length+' 个栏目，'+count+' 篇文章');
