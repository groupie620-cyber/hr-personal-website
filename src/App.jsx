import {useCallback,useEffect,useRef,useState} from 'react';
import {site,sections,getArticles,assetUrl,findArticle} from './content/content.js';
import SharedDialog from './components/SharedDialog.jsx';
import SectionContent from './components/SectionContent.jsx';
import PortraitReveal from './components/PortraitReveal.jsx';
import PixelCursor from './components/PixelCursor.jsx';
import Footprints from './components/Footprints.jsx';
import {PlayPage,ProjectPage} from './components/InnerPages.jsx';
import AsyncImage from './components/AsyncImage.jsx';
import './styles.css';
import './enhancements.css';

const readRoute=()=>{try{return (decodeURIComponent(window.location.hash.slice(1))||'/').replace(/\/$/,'')||'/';}catch{return '/';}};
const extraSections={files:{id:'files',name:'FILES',title:'文件柜 / FILES',intro:'个人资料、学习记录与附件集中存放在这里。'},notes:{id:'notes',name:'LEARNING NOTES',title:'学习笔记 / NOTES'},tools:{id:'tools',name:'TOOL COLLECTION',title:'工具收藏 / TOOLS'},ideas:{id:'ideas',name:'IDEAS',title:'灵感记录 / IDEAS'},reading:{id:'reading',name:'READING LIST',title:'阅读清单 / READING'}};

function Gallery({navigate}) {
  const [index,setIndex]=useState(0),photos=site.personal.photos||[],photo=photos[index];
  return <div className="personal-gallery"><p className="eyebrow">P08 / PERSONAL PHOTOS</p><h2>PHOTO ALBUM / 个人照片</h2>{photo?<><AsyncImage key={photo.src||photo} className="gallery-main" src={typeof photo==='string'?photo:photo.src} alt={photo.alt||'个人照片'} priority/><p>{photo.caption||'To be filled in'}</p><nav className="article-navigation"><button disabled={index===0} onClick={()=>setIndex(i=>i-1)}>← 上一张</button><span>{index+1} / {photos.length}</span><button disabled={index===photos.length-1} onClick={()=>setIndex(i=>i+1)}>下一张 →</button></nav><div className="gallery-thumbnails">{photos.map((p,i)=><button key={i} onClick={()=>setIndex(i)} aria-label={`打开第 ${i+1} 张照片`} aria-pressed={i===index}><AsyncImage src={typeof p==='string'?p:p.src} alt={p.alt||`照片 ${i+1}`}/></button>)}</div></>:<><AsyncImage className="gallery-main" src="" alt="个人照片"/><p className="sample-label">To be filled in / 待添加个人照片</p><p>上传图片后，在 site.json 的 personal.photos 中添加路径即可显示。</p></>}<button className="os-button" onClick={()=>navigate('/about')}>返回个人资料</button></div>;
}

function Desktop({navigate}) {
  const [time,setTime]=useState(''),[popping,setPopping]=useState(null);
  const timer=useRef(null);
  useEffect(()=>{const tick=()=>setTime(new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}));tick();const id=setInterval(tick,30000);return()=>{clearInterval(id);clearTimeout(timer.current);};},[]);
  function openIcon(id){setPopping(id);clearTimeout(timer.current);timer.current=setTimeout(()=>setPopping(null),620);navigate(`/${id}`);}
  return <main className="crt-shell"><section className="crt-screen" aria-label="个人作品集桌面"><header className="system-bar"><button className="system-camera" onClick={()=>navigate('/footprints')} aria-label="打开摄影地图" title="Footprints 摄影地图"><span className="camera-lens"/></button><p>{site.site.title}</p><span className="system-state">READY {time}</span></header>
    <nav className="menu-bar" aria-label="系统菜单">{[['files','File 文件'],['about','Profile 个人资料'],['projects','Projects 项目'],['contact','Contact 联系']].map(([id,label])=><button key={id} type="button" onClick={()=>navigate(`/${id}`)}>{label}</button>)}<span className="menu-end">PORTFOLIO / {site.site.year}</span></nav>
    <div className="desktop"><nav className="tool-rail" aria-label="快捷工具">{[['about','home','About'],['skills','grid','Skills'],['experience','brief','Experience'],['projects','folder','Projects'],['contact','chat','Contact']].map(([id,glyph,label])=><button key={id} onClick={()=>navigate(`/${id}`)} title={label} aria-label={label}><span className={`tool-glyph ${glyph}-glyph`}/></button>)}</nav>
      <PortraitReveal personal={site.personal} site={site.site} onGallery={()=>navigate('/gallery')}/>
      <section className="launcher" aria-label="作品集栏目"><div className="launcher-title"><span>■</span> DESKTOP LAUNCHER <span className="launcher-rule"/></div><div className="launcher-grid">{sections.map(section=><button type="button" key={section.id} className={`desktop-icon ${popping===section.id?'is-popping':''}`} data-section={section.id} onClick={()=>openIcon(section.id)} aria-label={section.name}><img className="pixel-icon" src={assetUrl(`/assets/icons/${section.icon}`)} alt="" draggable="false"/><b>{section.name}</b></button>)}</div></section>
      <div className="desktop-footer"><button className="window about-teaser" type="button" onClick={()=>navigate('/about')}><span className="window-bar">ABOUT.EXE <span className="window-controls" aria-hidden="true">□</span></span><span className="teaser-body"><strong>{site.personal.name} / {site.personal.englishName}</strong><span>{site.personal.summary}</span><small>{site.personal.role} ↗</small></span></button><button className="window travel-window" type="button" onClick={()=>navigate('/footprints')} aria-label="打开足迹摄影地图"><span className="window-bar">FOOTPRINTS.CAM <span className="window-controls" aria-hidden="true">□</span></span><span className="travel-body"><img src={assetUrl('/assets/icons/camera.svg')} alt=""/><span><strong>FOOTPRINTS</strong><small>PIXEL WORLD MAP</small><em>OPEN MAP ↗</em></span></span></button></div>
    </div><footer className="system-footer"><span>{site.site.title}</span><span>{site.site.footer}</span><span>EST. {site.site.year}</span></footer>
  </section></main>;
}

export default function App() {
  const [route,setRoute]=useState(readRoute),originFocus=useRef(null);
  const navigate=useCallback((path,{replace=false}={})=>{const hash=`#${path}`;if(hash===window.location.hash)return;if(readRoute()==='/')originFocus.current=document.activeElement;window.history[replace?'replaceState':'pushState']({portfolio:true,from:window.location.hash||'#/'},'',hash);setRoute(readRoute());},[]);
  useEffect(()=>{const update=()=>setRoute(readRoute());window.addEventListener('hashchange',update);window.addEventListener('popstate',update);return()=>{window.removeEventListener('hashchange',update);window.removeEventListener('popstate',update);};},[]);
  useEffect(()=>{document.body.classList.add('medium-edition');return()=>document.body.classList.remove('medium-edition');},[]);
  const [id,selectedId]=route.split('/').filter(Boolean),section=sections.find(s=>s.id===id)||extraSections[id];
  const isGallery=id==='gallery',isMap=id==='footprints',isPlay=id==='play-page',isProject=id==='project',modalOpen=!!section||isGallery;
  const close=useCallback(()=>{const parent=selectedId&&section?`/${id}`:'/';if(window.history.state?.portfolio&&window.history.state.from===`#${parent}`)window.history.back();else navigate(parent,{replace:true});if(parent==='/')requestAnimationFrame(()=>originFocus.current?.focus?.());},[navigate,selectedId,section,id]);
  useEffect(()=>{const title=id==='movies'&&selectedId?findArticle('movies',selectedId)?.title:section?.name||(isMap?'FOOTPRINTS':isPlay?'PLAY':isProject?'PROJECT':'DESKTOP');document.title=`${title||'PORTFOLIO'} | ${site.site.title}`;document.querySelector('meta[name="description"]')?.setAttribute('content',site.site.description);if(!modalOpen)document.body.classList.remove('modal-open');},[route,section,id,selectedId,modalOpen,isMap,isPlay,isProject]);
  useEffect(()=>{if(isMap||isPlay||isProject)window.scrollTo(0,0);},[isMap,isPlay,isProject]);
  return <>{isMap?<Footprints places={getArticles('footprints')} selectedId={selectedId} onSelect={place=>navigate(`/footprints/${typeof place==='string'?place:place.id}`,{replace:true})} onHome={()=>navigate('/')} assetUrl={assetUrl} title={site.site.title} year={site.site.year} mapBounds={site.footprints.bounds}/>:isPlay?<PlayPage articles={getArticles('play')} site={site} navigate={navigate}/>:isProject?<ProjectPage article={findArticle('projects',selectedId)} site={site} navigate={navigate}/>:<Desktop navigate={navigate}/>}
    <SharedDialog open={modalOpen} routeKey={route} title={isGallery?'PHOTOS.EXE / 个人照片':`${section?.name||''}.EXE / ${section?.title?.split(' / ')[0]||''}`} onClose={close}>{isGallery?<Gallery navigate={navigate}/>:section?<SectionContent section={section} selectedId={selectedId} navigate={navigate} onGallery={()=>navigate('/gallery')}/>:null}</SharedDialog>
    {!id&&!modalOpen&&<a className="skip-link" href="#/about">跳到个人资料</a>}{id&&!section&&!isGallery&&!isMap&&!isPlay&&!isProject&&<div className="unknown-route"><p>页面未找到</p><button className="os-button" onClick={()=>navigate('/')}>返回桌面</button></div>}
    <PixelCursor/>
  </>;
}
