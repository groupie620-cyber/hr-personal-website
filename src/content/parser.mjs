export function parseArticle(raw,path){
 const match=raw.replace(/\r\n/g,'\n').match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
 if(!match)throw Error('文章缺少元信息：'+path);
 const meta={};for(const line of match[1].split('\n')){if(!line.trim()||line.trim().startsWith('#'))continue;const i=line.indexOf(':');if(i<1)throw Error('元信息格式错误：'+path);meta[line.slice(0,i).trim()]=line.slice(i+1).trim().replace(/^(["'])(.*)\1$/,'$2');}
 if(!meta.title||!['true','false'].includes(meta.sample))throw Error('文章需要 title 和 sample: true/false：'+path);
 if(!Number.isFinite(Number(meta.order||100)))throw Error('order 应为数字：'+path);
 const parts=path.split('/');return {...meta,id:parts.slice(-2).join('/'),section:parts.at(-2),sample:meta.sample==='true',order:Number(meta.order||100),body:match[2]};
}
