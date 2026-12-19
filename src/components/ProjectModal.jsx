import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X, ZoomIn, ZoomOut } from 'lucide-react';
import { Media, Placeholder } from './Media';
import { embedUrl, safeUrl } from '../lib/media';

export default function ProjectModal({ project, t, onClose }) {
  const btn = useRef(null);
  const dragRef = useRef({ active: false, startX: 0, startY: 0, originX: 0, originY: 0 });

  const [lightboxIndex, setLightboxIndex] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });

  const embed = embedUrl(project.video_url);
  const gallery = useMemo(() => (project.gallery_urls || []).filter(Boolean), [project.gallery_urls]);
  const hasCover = safeUrl(project.cover_url);
  const hasAnim = safeUrl(project.animation_url);
  const hasVideo = safeUrl(project.video_url);

  const slides = useMemo(() => {
    const items = [];
    if (hasCover) items.push({ url: project.cover_url, alt: project.title, loop: false });
    if (hasAnim) items.push({ url: project.animation_url, alt: t.animation || project.title, loop: true });
    gallery.forEach((u, i) => items.push({ url: u, alt: `${project.title} ${i + 1}`, loop: false }));
    return items;
  }, [hasCover, hasAnim, gallery, project.cover_url, project.animation_url, project.title, t.animation]);

  const resetZoom = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const openLightboxByUrl = (url) => {
    const idx = slides.findIndex((s) => s.url === url);
    if (idx !== -1) {
      resetZoom();
      setLightboxIndex(idx);
    }
  };

  const closeLightbox = () => {
    resetZoom();
    setLightboxIndex(null);
  };

  const stepSlide = (delta) => {
    if (slides.length < 2) return;
    resetZoom();
    setLightboxIndex((i) => (i + delta + slides.length) % slides.length);
  };

  const toggleZoom = () => {
    setZoom((z) => {
      const next = z > 1 ? 1 : 2;
      if (next === 1) setPan({ x: 0, y: 0 });
      return next;
    });
  };

  useEffect(() => {
    const key = (e) => {
      if (e.key === 'Escape') {
        if (lightboxIndex !== null) {
          closeLightbox();
        } else {
          onClose();
        }
        return;
      }
      if (lightboxIndex === null) return;
      if (e.key === 'ArrowRight') stepSlide(1);
      if (e.key === 'ArrowLeft') stepSlide(-1);
      if (e.key === '+' || e.key === '=') setZoom((z) => Math.min(3, +(z + 0.5).toFixed(2)));
      if (e.key === '-') {
        setZoom((z) => {
          const next = Math.max(1, +(z - 0.5).toFixed(2));
          if (next === 1) setPan({ x: 0, y: 0 });
          return next;
        });
      }
    };
    document.addEventListener('keydown', key);
    document.body.style.overflow = 'hidden';
    if (lightboxIndex === null) btn.current?.focus();
    return () => {
      document.removeEventListener('keydown', key);
      document.body.style.overflow = '';
    };
  }, [onClose, lightboxIndex, slides.length]);

  const onWheelLightbox = (e) => {
    e.preventDefault();
    setZoom((z) => {
      const delta = e.deltaY < 0 ? 0.35 : -0.35;
      const next = Math.min(3, Math.max(1, +(z + delta).toFixed(2)));
      if (next === 1) setPan({ x: 0, y: 0 });
      return next;
    });
  };

  const onPointerDownStage = (e) => {
    if (zoom <= 1) return;
    e.stopPropagation();
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      originX: pan.x,
      originY: pan.y,
    };
  };

  const onPointerMoveStage = (e) => {
    if (!dragRef.current.active) return;
    setPan({
      x: dragRef.current.originX + (e.clientX - dragRef.current.startX),
      y: dragRef.current.originY + (e.clientY - dragRef.current.startY),
    });
  };

  const onPointerUpStage = () => {
    dragRef.current.active = false;
  };

  const meta = [t[project.category] || project.category, project.type, project.location, project.year].filter(Boolean).join(' · ');
  const activeSlide = lightboxIndex !== null ? slides[lightboxIndex] : null;

  return (
    <div className="backdrop" onClick={onClose}>
      <article className="modal" role="dialog" aria-modal="true" aria-label={project.title} onClick={(e) => e.stopPropagation()}>
        <button ref={btn} className="icon-btn modal-close" onClick={onClose} aria-label={t.close}><X size={18} /></button>
        <div className="modal-hero">
          {embed ? (
            <iframe src={embed} title={project.title} allow="fullscreen; picture-in-picture" allowFullScreen loading="lazy" />
          ) : hasVideo ? (
            <Media url={project.video_url} />
          ) : hasCover ? (
            <div className="lightbox-trigger" onClick={() => openLightboxByUrl(project.cover_url)} role="button" tabIndex={0}>
              <Media url={project.cover_url} alt={project.title} />
            </div>
          ) : (
            <Placeholder />
          )}
        </div>
        <div className="modal-body">
          <p className="meta">{meta}</p>
          <h2>{project.title}</h2>
          {project.description && <p className="modal-text">{project.description}</p>}
          {hasAnim && (
            <div className="modal-block lightbox-trigger" onClick={() => openLightboxByUrl(project.animation_url)}>
              <Media url={project.animation_url} loop alt={t.animation} />
            </div>
          )}
          {(hasVideo || embed) && hasCover && (
            <div className="modal-block lightbox-trigger" onClick={() => openLightboxByUrl(project.cover_url)}>
              <Media url={project.cover_url} alt={project.title} />
            </div>
          )}
          {gallery.length > 0 && (
            <div className="modal-gallery">
              {gallery.map((u, i) => (
                <div key={u + i} className="lightbox-trigger" onClick={() => openLightboxByUrl(u)}>
                  <Media url={u} alt={`${project.title} ${i + 1}`} />
                </div>
              ))}
            </div>
          )}
        </div>
      </article>

      {activeSlide && (
        <div className="lightbox-backdrop" onWheel={onWheelLightbox} onClick={(e) => { e.stopPropagation(); closeLightbox(); }}>
          <div className="lightbox-toolbar" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="icon-btn lightbox-tool" onClick={() => setZoom((z) => Math.max(1, +(z - 0.5).toFixed(2)))} aria-label="Zoom out">
              <ZoomOut size={18} />
            </button>
            <button type="button" className="lightbox-zoom-label" onClick={resetZoom}>
              {Math.round(zoom * 100)}%
            </button>
            <button type="button" className="icon-btn lightbox-tool" onClick={() => setZoom((z) => Math.min(3, +(z + 0.5).toFixed(2)))} aria-label="Zoom in">
              <ZoomIn size={18} />
            </button>
            <button type="button" className="icon-btn lightbox-tool" onClick={closeLightbox} aria-label={t.close}>
              <X size={20} />
            </button>
          </div>

          {slides.length > 1 && (
            <button
              type="button"
              className="icon-btn lightbox-nav prev"
              onClick={(e) => { e.stopPropagation(); stepSlide(-1); }}
              aria-label="Previous"
            >
              <ChevronLeft size={26} />
            </button>
          )}

          <div
            className={`lightbox-stage ${zoom > 1 ? 'is-zoomed' : ''}`}
            onClick={(e) => { e.stopPropagation(); toggleZoom(); }}
            onPointerDown={onPointerDownStage}
            onPointerMove={onPointerMoveStage}
            onPointerUp={onPointerUpStage}
            onPointerCancel={onPointerUpStage}
          >
            <div
              className="lightbox-transform"
              style={{ transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})` }}
            >
              <Media url={activeSlide.url} alt={activeSlide.alt} loop={activeSlide.loop} />
            </div>
          </div>

          {slides.length > 1 && (
            <button
              type="button"
              className="icon-btn lightbox-nav next"
              onClick={(e) => { e.stopPropagation(); stepSlide(1); }}
              aria-label="Next"
            >
              <ChevronRight size={26} />
            </button>
          )}

          <div className="lightbox-counter">{lightboxIndex + 1} / {slides.length}</div>
        </div>
      )}
    </div>
  );
}