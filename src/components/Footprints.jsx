import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { bounds, onLand, project, unproject } from './map-data';
import './footprints.css';

const pad = value => String(value).padStart(2, '0');
const coordinateLabel = (value, positive, negative) => `${Math.abs(value)}°${value >= 0 ? positive : negative}`;
const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const listPhotos = value => (Array.isArray(value) ? value : String(value || '').split('|'))
  .map(photo => typeof photo === 'string' ? { src: photo.trim(), alt: '' } : photo)
  .filter(photo => photo?.src);

function ArchiveImage({ src, alt, assetUrl }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  if (!src || failed) return <span className="footprint-image-placeholder" role="img" aria-label={alt || '照片待上传'}>
    <span aria-hidden="true">▧</span><strong>PHOTO / 待上传</strong><small>{failed ? '图片暂时无法显示，请检查文件路径' : 'To be filled in'}</small>
  </span>;
  return <img src={assetUrl(src)} alt={alt} decoding="async" onError={() => setFailed(true)} />;
}

export default function Footprints({ places = [], selectedId, onSelect, onHome, assetUrl = path => path, title = 'PORTFOLIO.OS', year = 2026, mapBounds = bounds }) {
  const extent = useMemo(() => ({ ...bounds, ...mapBounds }), [mapBounds]);
  const defaultRegion = Object.keys(bounds).every(key => extent[key] === bounds[key]);
  const validPlaces = useMemo(() => places.filter(place => Number.isFinite(Number(place.lon)) && Number.isFinite(Number(place.lat))), [places]);
  const active = validPlaces.find(place => place.id === selectedId) || validPlaces[0];
  const activeId = active?.id;
  const photos = useMemo(() => listPhotos(active?.photos), [active?.photos]);
  const [photoIndex, setPhotoIndex] = useState(0);
  const canvasRef = useRef(null);
  const mapRef = useRef(null);
  const archiveRef = useRef(null);
  const crosshairRef = useRef(null);
  const latRef = useRef(null);
  const lonRef = useRef(null);
  const landRef = useRef(null);
  const lightboxRef = useRef(null);
  const expandRef = useRef(null);
  const pointerStart = useRef(null);
  const telemetryFrame = useRef(0);
  const latestPointer = useRef(null);
  const [lightbox, setLightbox] = useState(false);
  const currentPhoto = photos[Math.min(photoIndex, Math.max(0, photos.length - 1))];

  useEffect(() => {
    setPhotoIndex(0);
    setLightbox(false);
  }, [activeId]);

  useEffect(() => {
    const dialog = lightboxRef.current;
    if (lightbox && !dialog.open) dialog.showModal();
    else if (!lightbox && dialog.open) dialog.close();
  }, [lightbox]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let frame = 0;
    const paint = () => {
      frame = 0;
      const width = canvas.clientWidth, height = canvas.clientHeight;
      if (!width || !height) return;
      const context = canvas.getContext('2d');
      if (!context) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      context.setTransform(dpr, 0, 0, dpr, 0, 0);
      context.clearRect(0, 0, width, height);
      const step = Math.max(7, Math.min(11, width / 105));
      for (let y = step * .5; y < height; y += step) {
        for (let x = step * .5; x < width; x += step) {
          const { lon, lat } = unproject(x, y, width, height, extent);
          const land = onLand(lon, lat);
          const lit = validPlaces.some(place => Math.hypot((lon - Number(place.lon)) * Math.cos(Number(place.lat) * Math.PI / 180), lat - Number(place.lat)) < 1.7);
          context.beginPath();
          context.arc(x, y, land ? step * .28 : step * .1, 0, Math.PI * 2);
          context.fillStyle = lit ? '#ffc400' : land ? '#66a5ff' : 'rgba(77,128,226,.28)';
          context.fill();
        }
      }
    };
    const schedulePaint = () => { if (!frame) frame = requestAnimationFrame(paint); };
    const observer = new ResizeObserver(schedulePaint);
    observer.observe(canvas);
    schedulePaint();
    return () => { observer.disconnect(); cancelAnimationFrame(frame); };
  }, [validPlaces, extent]);

  useEffect(() => () => cancelAnimationFrame(telemetryFrame.current), []);

  const selectPlace = useCallback((place, touch = false) => {
    onSelect?.(place.id);
    if (touch && window.matchMedia('(max-width: 900px)').matches) {
      requestAnimationFrame(() => archiveRef.current?.scrollIntoView({ behavior: reducedMotion() ? 'instant' : 'smooth', block: 'start' }));
    }
  }, [onSelect]);

  const nearestPlace = useCallback((clientX, clientY, maxDistance = 34) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return null;
    let closest = null, distance = maxDistance;
    for (const place of validPlaces) {
      const point = project(Number(place.lon), Number(place.lat), rect.width, rect.height, extent);
      const candidate = Math.hypot(point.x - (clientX - rect.left), point.y - (clientY - rect.top));
      if (candidate < distance) { distance = candidate; closest = place; }
    }
    return closest;
  }, [validPlaces, extent]);

  const movePointer = event => {
    latestPointer.current = { clientX: event.clientX, clientY: event.clientY };
    if (telemetryFrame.current) return;
    telemetryFrame.current = requestAnimationFrame(() => {
      telemetryFrame.current = 0;
      const point = latestPointer.current, rect = canvasRef.current?.getBoundingClientRect();
      if (!rect || !point) return;
      const x = point.clientX - rect.left, y = point.clientY - rect.top;
      if (x < 0 || y < 0 || x > rect.width || y > rect.height) { crosshairRef.current.style.display = 'none'; return; }
      const { lat, lon } = unproject(x, y, rect.width, rect.height, extent);
      latRef.current.textContent = `${Math.abs(lat).toFixed(1)}°${lat >= 0 ? 'N' : 'S'}`;
      lonRef.current.textContent = `${Math.abs(lon).toFixed(1)}°${lon >= 0 ? 'E' : 'W'}`;
      landRef.current.textContent = onLand(lon, lat) ? 'LAND SIGNAL' : 'SEA SIGNAL';
      crosshairRef.current.style.display = 'block';
      crosshairRef.current.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`;
    });
  };

  const changePhoto = direction => setPhotoIndex(index => photos.length ? (index + direction + photos.length) % photos.length : 0);
  const markdownComponents = {
    a: ({ href, children }) => <a href={assetUrl(href || '')} target={/^https?:/.test(href || '') ? '_blank' : undefined} rel="noopener noreferrer">{children}</a>,
    img: ({ src, alt }) => <ArchiveImage src={src} alt={alt} assetUrl={assetUrl} />
  };

  return <div className="footprints-view">
    <main className="map-shell">
      <header className="system-bar">
        <button className="back" type="button" onClick={onHome} aria-label="返回桌面">←</button>
        <span className="system-name">{title} <span>/ FOOTPRINTS.CAM</span></span>
        <span className="system-ready">● ARCHIVE READY</span>
      </header>
      <div className="workspace">
        <div className="workspace-heading">
          <div><p className="eyebrow">FIELD NOTES / 旅行影像档案</p><h1>FOOTPRINTS<span>.</span>CAM</h1></div>
          <p className="region-tag">{defaultRegion ? 'EAST + SOUTHEAST ASIA' : 'GEOGRAPHIC WINDOW'}<br /><strong>{coordinateLabel(extent.west, 'E', 'W')} — {coordinateLabel(extent.east, 'E', 'W')} / {coordinateLabel(extent.south, 'N', 'S')} — {coordinateLabel(extent.north, 'N', 'S')}</strong></p>
        </div>
        <div className="map-layout">
          <section className="map-stage" ref={mapRef} aria-label="东亚与东南亚像素足迹地图">
            <div className="map-topline"><span>01 / MAP VIEW</span><span>● {validPlaces.length} {validPlaces.some(place => place.sample) ? 'LOCATIONS / 含示例' : 'LOCATIONS'}</span></div>
            <div className="map-canvas-area" onPointerMove={movePointer}
              onPointerLeave={() => { latestPointer.current = null; if (crosshairRef.current) crosshairRef.current.style.display = 'none'; }}
              onPointerDown={event => { pointerStart.current = { x: event.clientX, y: event.clientY, type: event.pointerType }; }}
              onClick={event => {
                if (event.target.closest('button')) return;
                const start = pointerStart.current;
                if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 10) return;
                const closest = nearestPlace(event.clientX, event.clientY);
                if (closest) selectPlace(closest, start?.type === 'touch');
              }}>
              <canvas ref={canvasRef} id="footprintMap" aria-hidden="true" />
              <div className="city-layer">
                {validPlaces.map(place => {
                  const point = project(Number(place.lon), Number(place.lat), 100, 100, extent);
                  return <button key={place.id} type="button" className={`city ${place.id === activeId ? 'active' : ''} ${point.x > 78 ? 'flip' : ''}`}
                    style={{ left: `${point.x}%`, top: `${point.y}%` }}
                    aria-label={`打开${place.title}影像档案`} aria-pressed={place.id === activeId}
                    onClick={event => {
                      const start = pointerStart.current;
                      if (event.detail === 0) { selectPlace(place); return; }
                      if (start && Math.hypot(event.clientX - start.x, event.clientY - start.y) > 10) return;
                      selectPlace(nearestPlace(event.clientX, event.clientY, 44) || place, start?.type === 'touch');
                    }}>
                    <span className="city-label">{place.english || place.title}</span>
                  </button>;
                })}
              </div>
              <div className="map-crosshair" ref={crosshairRef} aria-hidden="true"><i /></div>
            </div>
            <div className="map-telemetry">
              <div className="telemetry-heading"><span>CURSOR POSITION</span><span>LIVE</span></div>
              <div className="coordinates"><span>LAT <b ref={latRef}>--.-°</b></span><span>LON <b ref={lonRef}>---.-°</b></span></div>
              <div className="telemetry-bottom"><span ref={landRef}>MOVE OVER MAP</span></div>
            </div>
            <span className="map-scale">PIXEL GRID / NOT TO SCALE</span>
          </section>
          <aside className="archive" ref={archiveRef} aria-label="足迹影像档案" aria-live="polite">
            <div className="archive-topline"><span>02 / FIELD LOG</span><span>◼ ◼ ◼</span></div>
            <div className="archive-intro"><h2>{active?.title || 'To be filled in'}</h2><p>{active?.english || 'FIELD NOTE / 待填写'}</p>
              {active?.sample && <small className="sample-badge">Sample content, to be replaced / 示例内容，待替换</small>}
            </div>
            <div className={`photo-slot ${!photos.length ? 'note-slot' : ''}`}>
              {photos.length ? <button ref={expandRef} className="photo-expand" type="button" onClick={() => setLightbox(true)} aria-label={`放大浏览${active.title}照片 ${photoIndex + 1}`}>
                <ArchiveImage src={currentPhoto?.src} alt={currentPhoto?.alt || `${active.title}照片 ${photoIndex + 1}`} assetUrl={assetUrl} />
                <span className="photo-expand-hint">EXPAND ↗ / 放大照片</span>
              </button> : <><span className="quote-kicker">FIELD NOTE / 随笔</span>
                <div className="reflection"><ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>{active?.body || 'To be filled in / 在这里添加你的照片与旅行随笔。'}</ReactMarkdown></div>
              </>}
            </div>
            {photos.length > 0 && <div className="photo-controls">
              <button type="button" onClick={() => changePhoto(-1)} disabled={photos.length < 2} aria-label="上一张照片">←</button>
              <span>{pad(photoIndex + 1)} / {pad(photos.length)} · PHOTO ARCHIVE</span>
              <button type="button" onClick={() => changePhoto(1)} disabled={photos.length < 2} aria-label="下一张照片">→</button>
            </div>}
            {photos.length > 0 && active?.body?.trim() && <div className="archive-note"><ReactMarkdown remarkPlugins={[remarkGfm]} components={markdownComponents}>{active.body}</ReactMarkdown></div>}
          </aside>
        </div>
        <nav className="location-list" aria-label="选择足迹地点">
          <span>LOCATION INDEX / 地点目录</span>
          {validPlaces.length ? validPlaces.map(place => <button type="button" key={place.id} aria-pressed={activeId === place.id} onClick={() => selectPlace(place, window.matchMedia('(pointer: coarse)').matches)}>{place.title}{place.sample ? ' · 示例' : ''}</button>) : <p>尚未添加地点。在内容目录添加一篇足迹文件后，这里会自动收录。</p>}
        </nav>
        <footer className="map-footer"><span>FOOTPRINTS / 旅行影像与随笔</span><span>CLICK A LIT POINT TO OPEN ITS FIELD LOG</span><span>EST. {year}</span></footer>
      </div>
    </main>
    <dialog className="photo-lightbox" ref={lightboxRef} aria-label="放大浏览旅行照片" onCancel={event => { event.preventDefault(); setLightbox(false); }}
      onClose={() => { setLightbox(false); expandRef.current?.focus({ preventScroll: true }); }}
      onClick={event => { if (event.target === event.currentTarget) { const rect = event.currentTarget.getBoundingClientRect(); if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) setLightbox(false); } }}
      onKeyDown={event => { if (event.key === 'ArrowLeft') { event.preventDefault(); changePhoto(-1); } if (event.key === 'ArrowRight') { event.preventDefault(); changePhoto(1); } }}>
      <button className="lightbox-close" type="button" onClick={() => setLightbox(false)} aria-label="关闭放大照片">×</button>
      <div className="lightbox-media"><ArchiveImage src={currentPhoto?.src} alt={currentPhoto?.alt || `${active?.title || ''}照片 ${photoIndex + 1}`} assetUrl={assetUrl} /></div>
      <div className="lightbox-toolbar"><button type="button" disabled={photos.length < 2} onClick={() => changePhoto(-1)} aria-label="上一张照片">←</button><span>{active?.title} · {pad(photoIndex + 1)} / {pad(photos.length)}</span><button type="button" disabled={photos.length < 2} onClick={() => changePhoto(1)} aria-label="下一张照片">→</button></div>
    </dialog>
  </div>;
}
