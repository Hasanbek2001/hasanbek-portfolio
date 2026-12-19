import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { Media, Placeholder } from './Media';
import { embedUrl, safeUrl } from '../lib/media';

export default function ProjectModal({ project, t, onClose }) {
  const btn = useRef(null);
  const [lightboxIndex, setLightboxIndex] = useState(null);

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

  const openLightboxByUrl = (url) => {
    const idx = slides.findIndex((s) => s.url === url);
    if (idx !== -1) setLightboxIndex(idx);
  };

  useEffect(() => {
    const key = (e) => {
      if (e.key === 'Escape') {
        if (lightboxIndex !== null) {
          setLightboxIndex(null);
        } else {
          onClose();
        }
        return;
      }
      if (lightboxIndex === null || slides.length < 2) return;
      if (e.key === 'ArrowRight') setLightboxIndex((i) => (i + 1) % slides.length);
      if (e.key === 'ArrowLeft') setLightboxIndex((i) => (i - 1 + slides.length) % slides.length);
    };
    document.addEventListener('keydown', key);
    document.body.style.overflow = 'hidden';
    if (lightboxIndex === null) btn.current?.focus();
    return () => {
      document.removeEventListener('keydown', key);
      document.body.style.overflow = '';
    };
  }, [onClose, lightboxIndex, slides.length]);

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
        <div className="lightbox-backdrop" onClick={(e) => { e.stopPropagation(); setLightboxIndex(null); }}>
          <button
            type="button"
            className="icon-btn lightbox-close"
            onClick={(e) => { e.stopPropagation(); setLightboxIndex(null); }}
            aria-label={t.close}
          >
            <X size={22} />
          </button>

          {slides.length > 1 && (
            <button
              type="button"
              className="icon-btn lightbox-nav prev"
              onClick={(e) => { e.stopPropagation(); setLightboxIndex((i) => (i - 1 + slides.length) % slides.length); }}
              aria-label="Previous"
            >
              <ChevronLeft size={26} />
            </button>
          )}

          <div className="lightbox-stage" onClick={(e) => e.stopPropagation()}>
            <Media url={activeSlide.url} alt={activeSlide.alt} loop={activeSlide.loop} />
          </div>

          {slides.length > 1 && (
            <button
              type="button"
              className="icon-btn lightbox-nav next"
              onClick={(e) => { e.stopPropagation(); setLightboxIndex((i) => (i + 1) % slides.length); }}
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