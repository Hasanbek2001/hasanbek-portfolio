import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { Media, Placeholder } from './Media';
import { embedUrl, safeUrl } from '../lib/media';

function pickLang(obj, field, lang, fallback = '') {
  const val = obj?.[`${field}_${lang}`];
  return (typeof val === 'string' && val.trim()) || fallback || '';
}

export default function ProjectModal({ project, lang = 'uz', t, onClose }) {
  const btn = useRef(null);
  const stageRef = useRef(null);
  const dragRef = useRef({
    active: false,
    moved: false,
    pointerId: null,
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
  });

  const [lightboxIndex, setLightboxIndex] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });

  const title = pickLang(project, 'title', lang, project.title);
  const type = pickLang(project, 'type', lang, project.type);
  const location = pickLang(project, 'location', lang, project.location);
  const description = pickLang(project, 'description', lang, project.description);

  const embed = embedUrl(project.video_url);
  const gallery = useMemo(() => (project.gallery_urls || []).filter(safeUrl), [project.gallery_urls]);
  const hasCover = safeUrl(project.cover_url);
  const hasAnim = safeUrl(project.animation_url);
  const hasVideo = safeUrl(project.video_url);

  const heroMedia = useMemo(() => {
    if (hasCover) return { type: 'image', url: project.cover_url, alt: title, loop: false };
    if (gallery.length > 0) return { type: 'image', url: gallery[0], alt: title, loop: false };
    if (embed) return { type: 'embed', url: embed };
    if (hasVideo) return { type: 'video', url: project.video_url };
    if (hasAnim) return { type: 'anim', url: project.animation_url, alt: t.animation || title, loop: true };
    return null;
  }, [
    hasCover,
    gallery,
    embed,
    hasVideo,
    hasAnim,
    project.cover_url,
    project.video_url,
    project.animation_url,
    title,
    t.animation,
  ]);

  const slides = useMemo(() => {
    const items = [];
    if (hasCover) items.push({ url: project.cover_url, alt: title, loop: false });
    if (hasAnim) items.push({ url: project.animation_url, alt: t.animation || title, loop: true });
    gallery.forEach((u, i) => items.push({ url: u, alt: `${title} ${i + 1}`, loop: false }));
    return items;
  }, [hasCover, hasAnim, gallery, project.cover_url, project.animation_url, title, t.animation]);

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

  const zoomAtPoint = (nextZoom, clientX, clientY) => {
    const clamped = Math.min(3.5, Math.max(1, +nextZoom.toFixed(2)));
    if (clamped === 1) {
      setZoom(1);
      setPan({ x: 0, y: 0 });
      return;
    }

    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) {
      setZoom(clamped);
      return;
    }

    const cx = clientX - (rect.left + rect.width / 2);
    const cy = clientY - (rect.top + rect.height / 2);
    const ratio = clamped / zoom;

    setPan((prev) => ({
      x: cx - (cx - prev.x) * ratio,
      y: cy - (cy - prev.y) * ratio,
    }));
    setZoom(clamped);
  };

  const toggleZoomAtClick = (e) => {
    const targetZoom = zoom > 1 ? 1 : 2.2;
    zoomAtPoint(targetZoom, e.clientX, e.clientY);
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
      if (e.key === '+' || e.key === '=') {
        setZoom((z) => Math.min(3.5, +(z + 0.5).toFixed(2)));
      }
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
    const delta = e.deltaY < 0 ? 0.4 : -0.4;
    zoomAtPoint(zoom + delta, e.clientX, e.clientY);
  };

  const onPointerDownStage = (e) => {
    if (e.button !== 0 || zoom <= 1) return;
    e.preventDefault();
    e.stopPropagation();
    stageRef.current?.setPointerCapture?.(e.pointerId);
    dragRef.current = {
      active: true,
      moved: false,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      originX: pan.x,
      originY: pan.y,
    };
  };

  const onPointerMoveStage = (e) => {
    if (!dragRef.current.active || dragRef.current.pointerId !== e.pointerId) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.hypot(dx, dy) > 4) dragRef.current.moved = true;
    setPan({
      x: dragRef.current.originX + dx,
      y: dragRef.current.originY + dy,
    });
  };

  const finishDrag = (e) => {
    if (dragRef.current.pointerId === e?.pointerId) {
      stageRef.current?.releasePointerCapture?.(e.pointerId);
    }
    dragRef.current.active = false;
    dragRef.current.pointerId = null;
  };

  const meta = [t[project.category] || project.category, type, location, project.year].filter(Boolean).join(' · ');
  const activeSlide = lightboxIndex !== null ? slides[lightboxIndex] : null;
  const heroIsImage = heroMedia?.type === 'image';

  return (
    <div className="backdrop" onClick={onClose}>
      <article className="modal" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <button ref={btn} className="icon-btn modal-close" onClick={onClose} aria-label={t.close}><X size={18} /></button>

        <div className="modal-hero">
          {heroMedia?.type === 'image' ? (
            <div className="lightbox-trigger" onClick={() => openLightboxByUrl(heroMedia.url)} role="button" tabIndex={0}>
              <Media url={heroMedia.url} alt={heroMedia.alt} />
            </div>
          ) : heroMedia?.type === 'embed' ? (
            <iframe src={heroMedia.url} title={title} allow="fullscreen; picture-in-picture" allowFullScreen loading="lazy" />
          ) : heroMedia?.type === 'video' ? (
            <Media url={heroMedia.url} />
          ) : heroMedia?.type === 'anim' ? (
            <div className="lightbox-trigger" onClick={() => openLightboxByUrl(heroMedia.url)} role="button" tabIndex={0}>
              <Media url={heroMedia.url} loop alt={heroMedia.alt} />
            </div>
          ) : (
            <Placeholder />
          )}
        </div>

        <div className="modal-body">
          <p className="meta">{meta}</p>
          <h2>{title}</h2>
          {description && <p className="modal-text">{description}</p>}

          {embed && (
            <div className="modal-block">
              <iframe src={embed} title={title} allow="fullscreen; picture-in-picture" allowFullScreen loading="lazy" />
            </div>
          )}
          {!embed && hasVideo && (
            <div className="modal-block">
              <Media url={project.video_url} />
            </div>
          )}
          {hasAnim && (
            <div className="modal-block lightbox-trigger" onClick={() => openLightboxByUrl(project.animation_url)}>
              <Media url={project.animation_url} loop alt={t.animation} />
            </div>
          )}
          {!heroIsImage && hasCover && (
            <div className="modal-block lightbox-trigger" onClick={() => openLightboxByUrl(project.cover_url)}>
              <Media url={project.cover_url} alt={title} />
            </div>
          )}
          {gallery.length > 0 && (
            <div className="modal-gallery">
              {gallery.map((u, i) => (
                <div key={u + i} className="lightbox-trigger" onClick={() => openLightboxByUrl(u)}>
                  <Media url={u} alt={`${title} ${i + 1}`} />
                </div>
              ))}
            </div>
          )}
        </div>
      </article>

      {activeSlide && (
        <div
          className="lightbox-backdrop"
          onWheel={onWheelLightbox}
          onAuxClick={(e) => {
            if (e.button === 1) e.preventDefault();
          }}
          onClick={(e) => {
            e.stopPropagation();
            closeLightbox();
          }}
        >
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
            ref={stageRef}
            className={`lightbox-stage ${zoom > 1 ? 'is-zoomed' : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              if (dragRef.current.moved) {
                dragRef.current.moved = false;
                return;
              }
              toggleZoomAtClick(e);
            }}
            onPointerDown={onPointerDownStage}
            onPointerMove={onPointerMoveStage}
            onPointerUp={finishDrag}
            onPointerCancel={finishDrag}
            onDragStart={(e) => e.preventDefault()}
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