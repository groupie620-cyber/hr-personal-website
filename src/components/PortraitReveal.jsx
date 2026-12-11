import {useEffect, useRef, useState} from 'react';
import {assetUrl} from '../content/content.js';
import './portrait.css';

const SAMPLE_SIZE = 72;
const colors = ['#ffca05', '#fff4bd', '#2e79ff', '#1046e8', '#fff', '#ef263b'];

function loadImage(path, fallback, signal) {
  return new Promise(resolve => {
    const image = new Image();
    let settled = false;
    let attemptedFallback = !path || path === fallback;
    let timer = null;
    const finish = value => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      image.onload = null;
      image.onerror = null;
      signal?.removeEventListener('abort', abort);
      if (!value) image.removeAttribute('src');
      resolve(value);
    };
    const abort = () => finish(null);
    const request = (url, isFallback) => {
      clearTimeout(timer);
      // Each attempt has its own deadline; a stalled fallback must also settle.
      timer = setTimeout(advance, isFallback ? 4000 : 8000);
      image.src = url;
    };
    const advance = () => {
      if (settled) return;
      if (!attemptedFallback && fallback) {
        attemptedFallback = true;
        request(fallback, true);
      } else finish(null);
    };
    image.onload = () => image.naturalWidth > 0 ? finish(image) : advance();
    image.onerror = advance;
    if (signal?.aborted) {finish(null); return;}
    signal?.addEventListener('abort', abort, {once: true});
    if (/^https?:/.test(path)) image.crossOrigin = 'anonymous';
    const initial = path || fallback;
    if (initial) request(initial, attemptedFallback);
    else finish(null);
  });
}

export default function PortraitReveal({personal = {}, site = {}, onGallery}) {
  const stageRef = useRef(null);
  const pixelRef = useRef(null);
  const realRef = useRef(null);
  const starRef = useRef(null);
  const statusRef = useRef(null);
  const engineRef = useRef(null);
  const galleryRef = useRef(onGallery);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [fallback, setFallback] = useState(!personal.avatar);
  galleryRef.current = onGallery;

  useEffect(() => {
    const stage = stageRef.current;
    const pixel = pixelRef.current;
    const real = realRef.current;
    const star = starRef.current;
    if (!stage || !pixel || !real || !star) return;
    let disposed = false;
    const loading = new AbortController();
    let initialized = false;
    let visible = true;
    let paused = false;
    let frame = 0;
    let lastStarTick = 0;
    let lastSample = -Infinity;
    let dpr = 1;
    let width = 1;
    let height = 1;
    let radius = 30;
    let subjectAlpha = null;
    let subjectCount = 1;
    let revealReal = true;
    let lockedUntil = 0;
    let ratio = 0;
    let lastPoint = null;
    let pointerDown = null;
    let pointer = {x: 0, y: 0};
    let realImage = null;
    let pixelImage = null;
    const pending = [];
    const stars = [];
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const coarse = matchMedia('(pointer: coarse)');
    const mask = document.createElement('canvas');
    const brush = document.createElement('canvas');
    const source = document.createElement('canvas');
    const subject = document.createElement('canvas');
    const sample = document.createElement('canvas');
    const sampleSubject = document.createElement('canvas');
    sample.width = sample.height = sampleSubject.width = sampleSubject.height = SAMPLE_SIZE;
    const maskCtx = mask.getContext('2d');
    const brushCtx = brush.getContext('2d');
    const sourceCtx = source.getContext('2d');
    const subjectCtx = subject.getContext('2d');
    const sampleCtx = sample.getContext('2d', {willReadFrequently: true});
    const sampleSubjectCtx = sampleSubject.getContext('2d', {willReadFrequently: true});
    const pixelCtx = pixel.getContext('2d');
    const realCtx = real.getContext('2d');
    const starCtx = star.getContext('2d');
    if (![maskCtx, brushCtx, sourceCtx, subjectCtx, sampleCtx, sampleSubjectCtx, pixelCtx, realCtx, starCtx].every(Boolean)) return;

    function updateStatus(value) {
      ratio = value;
      const percent = Math.min(100, Math.max(0, Math.round(value * 100)));
      if (statusRef.current) statusRef.current.textContent = `REAL ${percent}% / PIXEL ${100 - percent}%`;
    }

    function drawContain(ctx, image) {
      if (!image?.naturalWidth) return;
      const scale = Math.min(width / image.naturalWidth, height / image.naturalHeight) * 1.34;
      const w = image.naturalWidth * scale;
      const h = image.naturalHeight * scale;
      ctx.drawImage(image, (width - w) / 2 + width * .05, (height - h) / 2 + 12 * dpr, w, h);
    }

    function drawReal(dirty) {
      const x = dirty ? Math.max(0, Math.floor(dirty.left)) : 0;
      const y = dirty ? Math.max(0, Math.floor(dirty.top)) : 0;
      const w = (dirty ? Math.min(width, Math.ceil(dirty.right)) : width) - x;
      const h = (dirty ? Math.min(height, Math.ceil(dirty.bottom)) : height) - y;
      if (w <= 0 || h <= 0) return;
      // Clip destination-in too: pixels outside the changed brush region stay intact.
      realCtx.save();
      realCtx.beginPath();
      realCtx.rect(x, y, w, h);
      realCtx.clip();
      realCtx.clearRect(x, y, w, h);
      realCtx.globalCompositeOperation = 'source-over';
      realCtx.drawImage(source, x, y, w, h, x, y, w, h);
      realCtx.globalCompositeOperation = 'destination-in';
      realCtx.drawImage(mask, x, y, w, h, x, y, w, h);
      realCtx.restore();
    }

    function reset() {
      if (!initialized) return;
      maskCtx.clearRect(0, 0, width, height);
      maskCtx.globalCompositeOperation = 'source-over';
      revealReal = true;
      pending.length = 0;
      lastPoint = null;
      lockedUntil = 0;
      updateStatus(0);
      drawReal();
    }

    function toggle() {
      if (!initialized) return;
      maskCtx.globalCompositeOperation = 'source-over';
      if (ratio < .5) {
        maskCtx.fillStyle = '#fff';
        maskCtx.fillRect(0, 0, width, height);
        revealReal = false;
        updateStatus(1);
      } else reset();
      drawReal();
      lockedUntil = performance.now() + 360;
    }

    function resize() {
      if (!initialized || disposed) return;
      const rect = stage.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const nextDpr = Math.min(devicePixelRatio || 1, coarse.matches ? 1.5 : 2);
      const nextWidth = Math.round(rect.width * nextDpr);
      const nextHeight = Math.round(rect.height * nextDpr);
      if (nextWidth === width && nextHeight === height && dpr === nextDpr) return;
      width = nextWidth;
      height = nextHeight;
      dpr = nextDpr;
      radius = Math.max(17.5, Math.min(36, rect.width * .09)) * dpr;
      // Rasterize the original soft brush once, instead of constructing gradients per stamp.
      brush.width = brush.height = Math.ceil(radius * 2);
      const gradient = brushCtx.createRadialGradient(radius, radius, 0, radius, radius, radius);
      gradient.addColorStop(0, '#fff');
      gradient.addColorStop(.58, '#fff');
      gradient.addColorStop(.84, 'rgba(255,255,255,.46)');
      gradient.addColorStop(1, 'rgba(255,255,255,0)');
      brushCtx.fillStyle = gradient;
      brushCtx.fillRect(0, 0, brush.width, brush.height);
      [pixel, real, star, mask, source, subject].forEach(canvas => {
        canvas.width = width;
        canvas.height = height;
      });
      drawContain(sourceCtx, realImage);
      drawContain(subjectCtx, realImage);
      pixelCtx.imageSmoothingEnabled = false;
      drawContain(pixelCtx, pixelImage);
      pixelCtx.globalCompositeOperation = 'destination-in';
      pixelCtx.drawImage(subject, 0, 0);
      pixelCtx.globalCompositeOperation = 'source-over';
      sampleSubjectCtx.clearRect(0, 0, SAMPLE_SIZE, SAMPLE_SIZE);
      sampleSubjectCtx.drawImage(subject, 0, 0, SAMPLE_SIZE, SAMPLE_SIZE);
      try {
        subjectAlpha = sampleSubjectCtx.getImageData(0, 0, SAMPLE_SIZE, SAMPLE_SIZE).data;
        subjectCount = 0;
        for (let i = 3; i < subjectAlpha.length; i += 4) if (subjectAlpha[i] > 96) subjectCount++;
        subjectCount = Math.max(1, subjectCount);
      } catch {
        subjectAlpha = null;
        subjectCount = SAMPLE_SIZE * SAMPLE_SIZE;
      }
      stars.length = 0;
      lastStarTick = 0;
      reset();
      spawn(null, coarse.matches ? 6 : 10, true);
      schedule();
    }

    // Only a 72×72 thumbnail is read, at most once every 160 ms.
    function sampleRatio(now) {
      if (now - lastSample < 160) return;
      lastSample = now;
      sampleCtx.clearRect(0, 0, SAMPLE_SIZE, SAMPLE_SIZE);
      sampleCtx.drawImage(mask, 0, 0, SAMPLE_SIZE, SAMPLE_SIZE);
      let alpha = 0;
      const data = sampleCtx.getImageData(0, 0, SAMPLE_SIZE, SAMPLE_SIZE).data;
      for (let i = 3; i < data.length; i += 4) {
        if (!subjectAlpha || subjectAlpha[i] > 96) alpha += data[i];
      }
      const value = Math.min(1, alpha / (subjectCount * 255));
      updateStatus(value);
      if (revealReal && value >= .95) {
        maskCtx.globalCompositeOperation = 'source-over';
        maskCtx.fillStyle = '#fff';
        maskCtx.fillRect(0, 0, width, height);
        revealReal = false;
        lockedUntil = now + 360;
        lastPoint = null;
        updateStatus(1);
        drawReal();
      } else if (!revealReal && value <= .05) {
        reset();
        lockedUntil = now + 360;
      }
    }

    function paint(point) {
      maskCtx.drawImage(brush, point.x - radius, point.y - radius);
    }

    function processStrokes(now) {
      if (!pending.length) return;
      if (now < lockedUntil) {pending.length = 0; return;}
      let budget = coarse.matches ? 36 : 72;
      const spacing = radius * .34;
      const dirty = {left: width, top: height, right: 0, bottom: 0};
      maskCtx.globalCompositeOperation = revealReal ? 'source-over' : 'destination-out';
      // Total work is bounded per frame, even when the pointer jumps across the canvas.
      while (pending.length && budget-- > 0) {
        const target = pending[0];
        const distance = lastPoint ? Math.hypot(target.x - lastPoint.x, target.y - lastPoint.y) : 0;
        const point = lastPoint && distance > spacing ? {
          x: lastPoint.x + (target.x - lastPoint.x) * spacing / distance,
          y: lastPoint.y + (target.y - lastPoint.y) * spacing / distance
        } : target;
        paint(point);
        dirty.left = Math.min(dirty.left, point.x - radius - 1);
        dirty.top = Math.min(dirty.top, point.y - radius - 1);
        dirty.right = Math.max(dirty.right, point.x + radius + 1);
        dirty.bottom = Math.max(dirty.bottom, point.y + radius + 1);
        lastPoint = point;
        if (point === target) pending.shift();
      }
      maskCtx.globalCompositeOperation = 'source-over';
      drawReal(dirty);
      sampleRatio(now);
    }

    function spawn(point, count, ambient = false) {
      if (motion.matches) return;
      const limit = coarse.matches ? 18 : 40;
      const center = {x: width * .55, y: height * .52};
      for (let n = 0; n < count && stars.length < limit; n++) {
        const angle = point ? Math.atan2(point.y - center.y, point.x - center.x) + (Math.random() - .5) : Math.random() * Math.PI * 2;
        stars.push({
          angle, age: 0, life: ambient ? Infinity : 1700 + Math.random() * 1300,
          ambient, offset: (8 + Math.random() * 24) * dpr,
          size: (3 + Math.floor(Math.random() * 4)) * dpr,
          speed: (ambient ? .25 : .55) * (Math.random() > .2 ? 1 : -1),
          color: colors[Math.floor(Math.random() * colors.length)],
          shape: Math.random(), phase: Math.random() * Math.PI * 2
        });
      }
    }

    function drawStars(delta) {
      starCtx.clearRect(0, 0, width, height);
      const center = {x: width * .55, y: height * .52};
      for (let n = stars.length - 1; n >= 0; n--) {
        const particle = stars[n];
        particle.age += delta;
        particle.angle += particle.speed * delta / 1000;
        if (particle.age >= particle.life) {stars.splice(n, 1); continue;}
        const pulse = Math.sin(particle.phase + particle.age / 320) * 4 * dpr;
        const x = Math.round((center.x + Math.cos(particle.angle) * (width * .25 + particle.offset + pulse)) / (2 * dpr)) * 2 * dpr;
        const y = Math.round((center.y + Math.sin(particle.angle) * (height * .41 + particle.offset + pulse)) / (2 * dpr)) * 2 * dpr;
        const unit = particle.size;
        starCtx.globalAlpha = Math.min(1, particle.age / 160, (particle.life - particle.age) / 350) * (particle.ambient ? .45 : 1);
        starCtx.fillStyle = '#080808';
        if (particle.shape > .38) {
          starCtx.fillRect(x - unit * 1.7, y - unit * .8, unit * 3.4, unit * 1.6);
          starCtx.fillRect(x - unit * .8, y - unit * 1.7, unit * 1.6, unit * 3.4);
          starCtx.fillStyle = particle.color;
          starCtx.fillRect(x - unit * 1.4, y - unit * .5, unit * 2.8, unit);
          starCtx.fillRect(x - unit * .5, y - unit * 1.4, unit, unit * 2.8);
          starCtx.fillStyle = '#fff';
          starCtx.fillRect(x - unit * .4, y - unit * .4, unit * .8, unit * .8);
        } else {
          starCtx.fillRect(x - unit, y - unit, unit * 2, unit * 2);
          starCtx.fillStyle = particle.color;
          starCtx.fillRect(x - unit * .65, y - unit * .65, unit * 1.3, unit * 1.3);
        }
      }
      starCtx.globalAlpha = 1;
    }

    function tick(now) {
      frame = 0;
      if (!initialized || disposed || !visible || paused || document.hidden) return;
      processStrokes(now);
      if (!motion.matches && stars.length && (!lastStarTick || now - lastStarTick >= 1000 / 30)) {
        const delta = lastStarTick ? Math.min(100, now - lastStarTick) : 1000 / 30;
        lastStarTick = now;
        drawStars(delta);
      }
      if (pending.length || (!motion.matches && stars.length)) schedule();
    }

    function schedule() {
      if (!frame && initialized && visible && !paused && !document.hidden && !disposed) frame = requestAnimationFrame(tick);
    }

    function pointOf(event) {
      const rect = stage.getBoundingClientRect();
      return {x: (event.clientX - rect.left) * dpr, y: (event.clientY - rect.top) * dpr};
    }

    function onMove(event) {
      if (!initialized || paused || !visible) return;
      if (event.pointerType !== 'mouse' && !pointerDown) return;
      pointer = pointOf(event);
      if (pointerDown && Math.hypot(event.clientX - pointerDown.x, event.clientY - pointerDown.y) > 6) pointerDown.moved = true;
      pending.push(pointer);
      // Preserve the segment currently being painted and the latest path samples.
      if (pending.length > 8) pending.splice(1, pending.length - 8);
      spawn(pointer, 1);
      schedule();
    }

    function onEnter(event) {
      if (event.pointerType !== 'mouse') return;
      pointer = pointOf(event);
      spawn(null, coarse.matches ? 4 : 8);
      schedule();
    }

    function onLeave() {
      if (pointerDown) return;
      lastPoint = null;
    }

    function onDown(event) {
      if (event.target.closest('button')) return;
      pointerDown = {x: event.clientX, y: event.clientY, moved: false, id: event.pointerId};
      lastPoint = null;
      if (event.pointerType !== 'mouse') {
        stage.setPointerCapture?.(event.pointerId);
        onMove(event);
      }
    }

    function onUp(event) {
      if (!pointerDown || pointerDown.id !== event.pointerId) return;
      const tap = !pointerDown.moved;
      pointerDown = null;
      lastPoint = null;
      if (stage.hasPointerCapture?.(event.pointerId)) stage.releasePointerCapture(event.pointerId);
      if (tap) galleryRef.current?.();
    }

    function onCancel() {pointerDown = null; lastPoint = null; pending.length = 0;}
    function onKey(event) {
      if (event.target !== stage) return;
      if (event.key === 'Enter' || event.key === ' ') {event.preventDefault(); toggle();}
      if (event.key.toLowerCase() === 'r') reset();
    }
    function syncPaused() {
      paused = Boolean(document.querySelector('dialog[open]'));
      if (paused || document.hidden || !visible) {
        cancelAnimationFrame(frame);
        frame = 0;
        lastStarTick = 0;
        pending.length = 0;
        lastPoint = null;
      } else schedule();
    }
    function onMotionChange() {
      lastStarTick = 0;
      if (motion.matches) {stars.length = 0; starCtx.clearRect(0, 0, width, height);}
      else spawn(null, coarse.matches ? 6 : 10, true);
      schedule();
    }

    const events = {pointermove: onMove, pointerenter: onEnter, pointerleave: onLeave, pointerdown: onDown, pointerup: onUp, pointercancel: onCancel, keydown: onKey};
    Object.entries(events).forEach(([name, fn]) => stage.addEventListener(name, fn));
    document.addEventListener('visibilitychange', syncPaused);
    motion.addEventListener('change', onMotionChange);
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(stage);
    const intersection = new IntersectionObserver(entries => {
      visible = entries[0]?.isIntersecting ?? true;
      syncPaused();
    }, {threshold: 0});
    intersection.observe(stage);
    const modalObserver = new MutationObserver(syncPaused);
    modalObserver.observe(document.body, {subtree: true, attributes: true, attributeFilter: ['open']});
    engineRef.current = {reset, toggle};
    const defaultReal = assetUrl('/assets/hero/portrait-placeholder.svg');
    const defaultPixel = assetUrl('/assets/hero/portrait-pixel-placeholder.svg');
    const requestedReal = assetUrl(personal.avatar) || defaultReal;
    const requestedPixel = assetUrl(personal.pixelAvatar) || (personal.avatar ? requestedReal : defaultPixel);
    setReady(false);
    setLoadError(false);
    Promise.all([loadImage(requestedReal, defaultReal, loading.signal), loadImage(requestedPixel, defaultPixel, loading.signal)]).then(images => {
      if (disposed) return;
      [realImage, pixelImage] = images;
      if (!realImage && !pixelImage) {setLoadError(true); return;}
      // One valid image is sufficient to keep the interaction usable.
      realImage ||= pixelImage;
      pixelImage ||= realImage;
      // A matching pixel image can be added later; absent one, pixelate the real image locally.
      if (personal.avatar && !personal.pixelAvatar && pixelImage.src === realImage.src) {
        const small = document.createElement('canvas');
        small.width = 38;
        small.height = Math.max(1, Math.round(38 * realImage.naturalHeight / realImage.naturalWidth));
        const smallCtx = small.getContext('2d');
        smallCtx?.drawImage(realImage, 0, 0, small.width, small.height);
        // Canvas supports drawImage and width/height; use natural sizes for drawContain.
        small.naturalWidth = small.width;
        small.naturalHeight = small.height;
        pixelImage = small;
      }
      initialized = true;
      setFallback(!personal.avatar || realImage.src.endsWith('portrait-placeholder.svg'));
      setReady(true);
      resize();
      syncPaused();
    });

    return () => {
      disposed = true;
      loading.abort();
      initialized = false;
      cancelAnimationFrame(frame);
      Object.entries(events).forEach(([name, fn]) => stage.removeEventListener(name, fn));
      document.removeEventListener('visibilitychange', syncPaused);
      motion.removeEventListener('change', onMotionChange);
      resizeObserver.disconnect();
      intersection.disconnect();
      modalObserver.disconnect();
      engineRef.current = null;
      stars.length = 0;
      pending.length = 0;
    };
  }, [personal.avatar, personal.pixelAvatar]);

  return <section className="window cam-window portrait-window" aria-label="真人与像素人像擦除效果">
    <div className="window-bar"><span>CAMERA.ZOOM</span><span className="portrait-bar-end"><button type="button" className="portrait-gallery" onClick={() => galleryRef.current?.()} aria-label="打开个人照片图库">PHOTOS ↗</button><span className="window-controls" aria-hidden="true">□ ▣ ×</span></span></div>
    <div className="camera-preview portrait-stage" ref={stageRef} id="entryRevealStage" tabIndex={0} role="group" aria-label="移动鼠标或拖动手指显示人像。按 Enter 切换，按 R 重置。轻点打开照片图库。">
      <canvas className="entry-reveal-pixel" ref={pixelRef} aria-hidden="true"/>
      <canvas className="entry-reveal-real" ref={realRef} aria-hidden="true"/>
      <canvas className="entry-star-flow" ref={starRef} aria-hidden="true"/>
      <span className="scene-index">01 / LIVE PORTRAIT</span>
      <span className="scene-copy"><strong>{site.statement || 'BUILD\nUSEFUL THINGS.'}<span> / {site.statementChinese || 'To be filled in'}</span></strong><small>{site.subtitle || 'To be filled in'}</small></span>
      {fallback && <span className="portrait-placeholder-label">[P06] 人像待替换</span>}
      {!ready && <span className="portrait-loading" role={loadError ? 'status' : undefined}>{loadError ? '人像暂时无法显示 / 请检查图片路径' : 'LOADING PORTRAIT…'}</span>}
      <span className="record-dot">REC ●</span><span className="reveal-ratio" ref={statusRef}>REAL 0% / PIXEL 100%</span>
      <div className="portrait-tools"><button type="button" disabled={!ready} onClick={() => engineRef.current?.toggle()} aria-label="切换真人与像素人像">PIXEL / REAL</button><button type="button" disabled={!ready} onClick={() => engineRef.current?.reset()} aria-label="重置人像擦除">↺</button></div>
    </div>
  </section>;
}
