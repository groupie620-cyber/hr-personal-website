import { useState } from 'react';
import { assetUrl } from '../content/content.js';

export default function AsyncImage(props) {
  return <ImageState key={props.src||'placeholder'} {...props}/>;
}
function ImageState({src,alt='',className='',priority=false,retryable=false,onLoad,...props}) {
  const [failed,setFailed]=useState(false);
  const [loaded,setLoaded]=useState(false);
  const [retry,setRetry]=useState(0);
  const url=assetUrl(src);
  return <span className={`image-frame ${className} ${loaded?'is-loaded':''}`}>
    {(!url||failed)&&<span className="image-placeholder" role="img" aria-label={`${alt} · 图片待添加`}><span aria-hidden="true">▧</span><small>{failed?'图片暂未加载':'IMAGE / 待添加'}</small>{failed&&retryable&&<button type="button" onClick={e=>{e.stopPropagation();setFailed(false);setRetry(v=>v+1);}}>重新加载 ↻</button>}</span>}
    {url&&!failed&&<img key={`${url}-${retry}`} src={retry?`${url}${url.includes('?')?'&':'?'}retry=${retry}`:url} alt={alt} loading={priority?'eager':'lazy'} decoding="async" fetchPriority={priority?'high':'auto'} onLoad={(e)=>{setLoaded(true);onLoad?.(e);}} onError={()=>setFailed(true)} {...props}/>}
  </span>;
}
