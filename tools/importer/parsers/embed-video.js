/* eslint-disable */
/* global WebImporter */

/**
 * Parser for embed-video (oklahoma.gov OKDHS YouTube embed).
 * Instances: `.embed .cmp-embed:has(.cmp-video)`, `.cmp-embed:has(iframe)`.
 * Both selectors match the same element; the second call finds it detached
 * and does nothing.
 * Block: 1 column, one row with the video URL as a link. YouTube embed URLs
 * (/embed/ID) become watch URLs (https://www.youtube.com/watch?v=ID).
 */
function toVideoUrl(src) {
  if (!src) return null;
  let url;
  try {
    url = new URL(src, 'https://www.youtube.com/');
  } catch (e) {
    return src;
  }
  const host = url.hostname.replace(/^www\./, '');
  if (/(^|\.)youtube(-nocookie)?\.com$/.test(host)) {
    const m = url.pathname.match(/\/(?:embed|v|shorts)\/([^/?#]+)/);
    const id = m ? m[1] : url.searchParams.get('v');
    if (id) return `https://www.youtube.com/watch?v=${id}`;
  }
  if (host === 'youtu.be') {
    const id = url.pathname.replace(/^\//, '').split('/')[0];
    if (id) return `https://www.youtube.com/watch?v=${id}`;
  }
  if (host === 'player.vimeo.com') {
    const m = url.pathname.match(/\/video\/(\d+)/);
    if (m) return `https://vimeo.com/${m[1]}`;
  }
  return url.href;
}

export default function parse(element, { document }) {
  if (!element || !element.isConnected || !element.parentElement) return;

  const iframe = element.querySelector('iframe[src], iframe[data-src]');
  const rawSrc = iframe ? (iframe.getAttribute('src') || iframe.getAttribute('data-src')) : null;
  const href = toVideoUrl(rawSrc);
  if (!href) return; // nothing to embed; leave source untouched

  const cell = [];
  const poster = element.querySelector('img[src]');
  if (poster) {
    const img = document.createElement('img');
    img.src = poster.getAttribute('src');
    img.alt = poster.getAttribute('alt') || '';
    cell.push(img);
  }
  const a = document.createElement('a');
  a.href = href;
  a.textContent = href;
  cell.push(a);

  const block = WebImporter.Blocks.createBlock(document, { name: 'embed-video', cells: [[cell]] });
  element.replaceWith(block);
}
