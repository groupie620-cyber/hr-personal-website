import {useEffect} from 'react';
import {assetUrl} from '../content/content.js';
import './portrait.css';

export default function PixelCursor() {
  useEffect(() => {
    const fine = matchMedia('(pointer: fine) and (hover: hover)');
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const cursor = new Image();
    cursor.id = 'sitePixelCursor';
    cursor.className = 'site-pixel-cursor';
    cursor.alt = '';
    cursor.setAttribute('aria-hidden', 'true');
    let disposed = false;
    let loaded = false;
    let frame = 0;
    let x = 0;
    let y = 0;
    let moved = false;
    let currentLayer = document.body;
    function syncLayer() {
      const dialogs = [...document.querySelectorAll('dialog[open]')];
      const layer = dialogs.at(-1) || document.body;
      if (currentLayer !== layer || !cursor.isConnected) {
        currentLayer = layer;
        layer.appendChild(cursor);
      }
    }
    function syncEnabled() {
      const enabled = loaded && fine.matches && !reduced.matches;
      document.documentElement.classList.toggle('pixel-cursor-ready', enabled);
      cursor.hidden = !enabled || !moved;
      if (!enabled) {cancelAnimationFrame(frame); frame = 0;}
    }
    function draw() {
      frame = 0;
      if (disposed || !loaded || !fine.matches || reduced.matches) return;
      syncLayer();
      cursor.style.transform = `translate3d(${x - 3}px,${y - 3}px,0)`;
      cursor.hidden = false;
    }
    function move(event) {
      if (event.pointerType !== 'mouse' || !loaded || !fine.matches || reduced.matches) return;
      moved = true;
      x = event.clientX;
      y = event.clientY;
      if (!frame) frame = requestAnimationFrame(draw);
    }
    function leave() {cursor.hidden = true; moved = false;}
    cursor.onload = () => {if (!disposed) {loaded = true; syncLayer(); syncEnabled();}};
    cursor.onerror = () => {loaded = false; syncEnabled();};
    cursor.src = assetUrl('/assets/icons/cursor.svg');
    fine.addEventListener('change', syncEnabled);
    reduced.addEventListener('change', syncEnabled);
    window.addEventListener('pointermove', move, {passive: true});
    document.documentElement.addEventListener('pointerleave', leave);
    window.addEventListener('blur', leave);
    const observer = new MutationObserver(syncLayer);
    observer.observe(document.body, {subtree: true, attributes: true, attributeFilter: ['open']});
    syncEnabled();
    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      fine.removeEventListener('change', syncEnabled);
      reduced.removeEventListener('change', syncEnabled);
      window.removeEventListener('pointermove', move);
      document.documentElement.removeEventListener('pointerleave', leave);
      window.removeEventListener('blur', leave);
      observer.disconnect();
      document.documentElement.classList.remove('pixel-cursor-ready');
      cursor.remove();
    };
  }, []);
  return null;
}
