import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { assetUrl } from '../content/content.js';
import AsyncImage from './AsyncImage.jsx';

export function Markdown({children}) {
  return <div className="markdown-body"><ReactMarkdown remarkPlugins={[remarkGfm]} components={{
    img:({src,alt})=><AsyncImage key={src} src={src} alt={alt}/>,
    a:({href,children})=>{const url=assetUrl(href);return url?<a href={url} {...(/^https?:/.test(url)?{target:'_blank',rel:'noopener noreferrer'}:{})}>{children}</a>:<span>{children}</span>;},
    table:({children})=><div className="table-scroll"><table>{children}</table></div>
  }}>{children||''}</ReactMarkdown></div>;
}

export function SampleLabel({article}) {
  return article?.sample?<p className="sample-label">Sample content, to be replaced / 示例内容，待替换</p>:null;
}

export function ArticleLinks({article}) {
  return <div className="link-row">
    {article.attachment&&assetUrl(article.attachment)&&<a href={assetUrl(article.attachment)} download>{article.attachmentLabel||'下载附件'} ↓</a>}
    {article.source&&assetUrl(article.source)&&<a href={assetUrl(article.source)} target="_blank" rel="noopener noreferrer">{article.sourceLabel||'资料来源'} ↗</a>}
    {article.url&&assetUrl(article.url)&&<a href={assetUrl(article.url)} target="_blank" rel="noopener noreferrer">{article.linkLabel||'打开链接'} ↗</a>}
  </div>;
}

export function ArticleDetail({article,articles,navigate,section}) {
  const index=articles.findIndex(item=>item.id===article.id);
  return <div className="article-detail"><p className="eyebrow">{section.name} / {String(index+1).padStart(2,'0')}</p><h2>{article.title}</h2><SampleLabel article={article}/>
    {(article.date||article.tag||article.role||article.period)&&<p className="meta">{[article.date,article.tag,article.role,article.period].filter(Boolean).join(' / ')}</p>}
    {(article.cover||article.image)&&<AsyncImage src={article.cover||article.image} alt={article.title} priority/>}
    {!!article.images?.length&&<div className="article-images">{article.images.map((src,i)=><AsyncImage key={src} src={src} alt={`${article.title} · ${i+1}`}/>)}</div>}
    {!!article.tags?.length&&<div className="tag-list">{article.tags.map(tag=><span key={tag}>{tag}</span>)}</div>}
    <Markdown>{article.body}</Markdown><ArticleLinks article={article}/>
    <nav className="article-navigation" aria-label="文章导航"><button disabled={index<=0} onClick={()=>navigate(`/${section.id}/${articles[index-1].id}`)}>← 上一篇</button><button onClick={()=>navigate(`/${section.id}`)}>返回列表</button><button disabled={index>=articles.length-1} onClick={()=>navigate(`/${section.id}/${articles[index+1].id}`)}>下一篇 →</button></nav>
  </div>;
}
