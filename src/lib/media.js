export const safeUrl = (u) => {
  try { const x = new URL(u, window.location.origin); return /^https?:$/.test(x.protocol) ? x.href : ''; }
  catch { return ''; }
};
export const isVideoUrl = (u = '') => /\.(mp4|webm|mov|m4v)(\?|$)/i.test(u);

// YouTube / Vimeo havolasini xavfsiz embed manziliga aylantiradi
export function embedUrl(u = '') {
  try {
    const x = new URL(u); const h = x.hostname.replace(/^www\./, '');
    if (h === 'youtu.be') return 'https://www.youtube-nocookie.com/embed/' + x.pathname.slice(1);
    if (h === 'youtube.com' && x.searchParams.get('v')) return 'https://www.youtube-nocookie.com/embed/' + x.searchParams.get('v');
    if (h === 'vimeo.com') { const id = x.pathname.split('/').filter(Boolean)[0]; if (/^\d+$/.test(id)) return 'https://player.vimeo.com/video/' + id; }
  } catch { /* noop */ }
  return null;
}

// Katta rasmlarni yuklashdan oldin kichraytiradi (tezroq sayt, kamroq xotira)
export async function prepareImage(file, max = 2400) {
  if (!file.type.startsWith('image/') || file.type === 'image/gif') return file;
  try {
    const bmp = await createImageBitmap(file);
    const s = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise((r) => c.toBlob(r, 'image/webp', 0.86));
    return blob ? new File([blob], file.name.replace(/\.[^.]+$/, '') + '.webp', { type: 'image/webp' }) : file;
  } catch { return file; }
}
