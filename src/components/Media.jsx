import React from 'react';
import { isVideoUrl, safeUrl } from '../lib/media';

export function Placeholder({ seed = 0 }) {
  const h = [172, 205, 28, 150][seed % 4];
  return <div className="placeholder" style={{ background: `linear-gradient(135deg,hsl(${h} 38% 90%),hsl(${h + 24} 42% 96%))` }} aria-hidden="true"><span>HT</span></div>;
}

export function Cover({ project, seed }) {
  const src = safeUrl(project.cover_url);
  return src ? <img src={src} alt={project.title} loading="lazy" /> : <Placeholder seed={seed} />;
}

// Rasm yoki video avtomatik aniqlanadi. loop=true bo'lsa ovozsiz, takrorlanuvchi animatsiya.
export function Media({ url, alt = '', loop = false }) {
  const src = safeUrl(url);
  if (!src) return null;
  if (isVideoUrl(src)) {
    return loop
      ? <video src={src} autoPlay loop muted playsInline preload="metadata" />
      : <video src={src} controls playsInline preload="metadata" />;
  }
  return <img src={src} alt={alt} loading="lazy" />;
}
