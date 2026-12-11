import {useEffect,useLayoutEffect,useRef} from 'react';
const scrollPositions=new Map();

export default function SharedDialog({open,title,onClose,routeKey,children}) {
  const ref=useRef(null),body=useRef(null),latestClose=useRef(onClose);
  latestClose.current=onClose;
  useEffect(()=>{
    const dialog=ref.current;
    document.body.classList.toggle('modal-open',open);
    if(open&&!dialog.open)dialog.showModal();
    if(!open&&dialog.open)dialog.close();
    return ()=>document.body.classList.remove('modal-open');
  },[open]);
  useLayoutEffect(()=>{
    const el=body.current;
    el.scrollTop=scrollPositions.get(routeKey)||0;
  },[routeKey]);
  return <dialog ref={ref} className="section-dialog" aria-labelledby="dialog-title" onCancel={e=>{e.preventDefault();latestClose.current();}} onClick={e=>{if(e.target===ref.current){const r=ref.current.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)latestClose.current();}}}>
    <div className="dialog-bar"><span id="dialog-title">{title}</span><button type="button" onClick={onClose} aria-label="关闭窗口" title="关闭">×</button></div>
    <div className="dialog-content" ref={body} onScroll={e=>scrollPositions.set(routeKey,e.currentTarget.scrollTop)}>{children}</div>
  </dialog>;
}
