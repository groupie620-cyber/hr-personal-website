import {useState} from 'react';
import {site,getArticles,assetUrl} from '../content/content.js';
import {Markdown,SampleLabel,ArticleLinks,ArticleDetail} from './ContentView.jsx';
import AsyncImage from './AsyncImage.jsx';
import MovieShelf from './MovieShelf.jsx';

function Contact() {
  const [copied,setCopied]=useState('');
  async function copy(){try{await navigator.clipboard.writeText(site.contact.email);setCopied('邮箱已复制');}catch{setCopied('请长按或选中邮箱复制');}}
  return <div className="contact-lines"><p><b>电话</b><span>{site.contact.phone||'To be filled in'}</span></p><p><b>邮箱</b><span>{site.contact.email||'To be filled in'}{site.contact.email&&<button className="os-button compact" onClick={copy}>复制邮箱</button>}<small role="status">{copied}</small></span></p><p><b>GitHub</b><span>{site.contact.github?<a href={assetUrl(site.contact.github)} target="_blank" rel="noopener noreferrer">{site.contact.github.replace('https://github.com/','')} ↗</a>:'To be filled in'}</span></p>{(site.contact.links||[]).map((link,i)=><p key={i}><b>{link.label||'链接'}</b><span>{link.url&&assetUrl(link.url)?<a href={assetUrl(link.url)} target="_blank" rel="noopener noreferrer">打开 ↗</a>:'To be filled in'}</span></p>)}</div>;
}

export default function SectionContent({section,selectedId,navigate,onGallery}) {
  const articles=getArticles(section.id),article=articles.find(a=>a.id===selectedId);
  if(section.id==='movies')return <MovieShelf movies={articles} selectedId={selectedId} navigate={navigate}/>;
  if(selectedId&&!article)return <><h2>内容未找到</h2><p>这篇内容可能已隐藏或删除。</p><button className="os-button" onClick={()=>navigate(`/${section.id}`)}>返回列表</button></>;
  if(article)return <ArticleDetail article={article} articles={articles} section={section} navigate={navigate}/>;
  return <div className={`section-${section.id}`}><h2>{section.id==='about'?`${site.personal.name} / ${site.personal.englishName}`:section.title}</h2><p className="section-intro">{section.intro||'To be filled in'}</p>
    {section.id==='about'&&<><div className="about-intro"><button className="about-avatar" onClick={onGallery} aria-label="打开个人照片"><AsyncImage src={site.personal.avatar} alt="个人头像" priority/><span>PHOTO ALBUM ↗</span></button><p className="intro">{site.personal.summary}</p></div><div className="tag-list">{site.personal.skills.map((s,i)=><span key={i}>{s}</span>)}</div><div className="about-details"><p><b>学历</b><span>{site.personal.education}</span></p><p><b>所在地</b><span>{site.personal.location}</span></p><p><b>爱好</b><span>{site.personal.hobbies}</span></p></div><div className="link-row">{site.contact.attachment.path?<a href={assetUrl(site.contact.attachment.path)} download>{site.contact.attachment.label} ↓</a>:<button className="os-button" disabled>简历 / 待添加</button>}<button className="os-button" onClick={()=>navigate('/footprints')}>摄影足迹 ↗</button></div></>}
    {section.id==='contact'&&<Contact/>}
    {section.id==='play'&&<div className="link-row"><button className="os-button" onClick={()=>navigate('/play-page')}>进入独立 PLAY 页面 ↗</button></div>}
    {section.id==='academic'&&site.personal.orcid&&<div className="link-row"><a href={assetUrl(site.personal.orcid)} target="_blank" rel="noopener noreferrer">ORCID ↗</a></div>}
    {section.id==='files'&&<div className="file-shortcuts">{site.contact.attachment.path?<a href={assetUrl(site.contact.attachment.path)} download>{site.contact.attachment.label} ↓</a>:<button className="os-button" disabled>简历 / 待添加</button>}<button className="os-button" onClick={()=>navigate('/projects')}>项目总览 ↗</button><button className="os-button" onClick={()=>navigate('/footprints')}>足迹摄影地图 ↗</button>{['notes','tools','ideas','reading'].map(id=><button key={id} className="os-button" onClick={()=>navigate(`/${id}`)}>{({notes:'学习笔记',tools:'工具收藏',ideas:'灵感记录',reading:'阅读清单'})[id]} ↗</button>)}</div>}
    <div className={section.id==='artifacts'?'artifact-list':'entry-list'}>{articles.map(a=><article key={a.id} className={a.variant==='document'?'artifact-card document-card':''}>
      {section.id==='artifacts'&&(a.variant==='document'?<div className="artifact-document-cover"><span>PORTFOLIO.DOCX</span><strong>作品集</strong><small>To be filled in</small></div>:<div className={`artifact-images ${a.images?.length>1?'paired':''}`}>{(a.images?.length?a.images:[a.cover||'']).map((image,i)=><figure key={i}><AsyncImage src={typeof image==='string'?image:image.src} alt={`${a.title} · ${i+1}`}/></figure>)}</div>)}
      <h3>{a.title}</h3><SampleLabel article={a}/><p className="meta">{[a.role,a.period,a.date,a.tag].filter(Boolean).join(' / ')}</p><Markdown>{a.summary||a.body}</Markdown><ArticleLinks article={a}/>
      {section.id==='projects'?<button className="os-button" onClick={()=>navigate(`/project/${a.id}`)}>打开项目详情 ↗</button>:<button className="os-button article-open" onClick={()=>navigate(`/${section.id}/${a.id}`)}>打开内容 ↗</button>}
    </article>)}</div>{!articles.length&&<div className="empty-state">CONTENT / 待添加<p>这里将在添加文章后自动列出内容。</p></div>}
  </div>;
}
