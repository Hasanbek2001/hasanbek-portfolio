import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { Media, Placeholder } from './Media';
import { embedUrl, safeUrl } from '../lib/media';

export default function ProjectModal({ project, t, onClose }) {
  const btn = useRef(null);
  useEffect(() => {
    const key = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', key);
    document.body.style.overflow = 'hidden';
    btn.current?.focus();
    return () => { document.removeEventListener('keydown', key); document.body.style.overflow = ''; };
  }, [onClose]);

  const embed = embedUrl(project.video_url);
  const gallery = (project.gallery_urls || []).filter(Boolean);
  const meta = [t[project.category] || project.category, project.type, project.location, project.year].filter(Boolean).join(' · ');
  return (
    <div className="backdrop" onClick={onClose}>
      <article className="modal" role="dialog" aria-modal="true" aria-label={project.title} onClick={(e) => e.stopPropagation()}>
        <button ref={btn} className="icon-btn modal-close" onClick={onClose} aria-label={t.close}><X size={18} /></button>
        <div className="modal-hero">
          {embed ? <iframe src={embed} title={project.title} allow="fullscreen; picture-in-picture" allowFullScreen loading="lazy" />
            : safeUrl(project.video_url) ? <Media url={project.video_url} />
            : safeUrl(project.cover_url) ? <Media url={project.cover_url} alt={project.title} /> : <Placeholder />}
        </div>
        <div className="modal-body">
          <p className="meta">{meta}</p>
          <h2>{project.title}</h2>
          {project.description && <p className="modal-text">{project.description}</p>}
          {safeUrl(project.animation_url) && <div className="modal-block"><Media url={project.animation_url} loop alt={t.animation} /></div>}
          {(safeUrl(project.video_url) || embed) && safeUrl(project.cover_url) && (
            <div className="modal-block"><Media url={project.cover_url} alt={project.title} /></div>
          )}
          {gallery.length > 0 && <div className="modal-gallery">{gallery.map((u, i) => <Media key={u + i} url={u} alt={`${project.title} ${i + 1}`} />)}</div>}
        </div>
      </article>
    </div>
  );
}
