/* eslint-disable */
/* global WebImporter */

/**
 * Parser for hero-image-only (oklahoma.gov OKDHS home banner).
 * Source: #container-4b8910677e — the banner photo is a CSS background-image;
 * after cleanup (spacers removed) the container has no content.
 * Output: one row with the banner image; no text row.
 */
const FALLBACK_IMAGE = 'https://oklahoma.gov/content/dam/ok/en/okdhs/images/home-page-images/New%20Web%20Banner%20Idea1%20Fixed.jpg';

// Undo CSS escapes (AEM writes inline URLs like `url(\2f content\2f dam\2f ...)`)
function cssUnescape(value) {
  return value
    .replace(/\\([0-9a-fA-F]{1,6})[ \t\n\r\f]?/g, (m, hex) => {
      try { return String.fromCodePoint(parseInt(hex, 16)); } catch (e) { return ''; }
    })
    .replace(/\\(.)/g, '$1');
}

function urlFromBackground(value) {
  if (!value || value === 'none') return null;
  const m = String(value).match(/url\(\s*(['"]?)(.*?)\1\s*\)/i);
  if (!m || !m[2]) return null;
  const url = cssUnescape(m[2]).trim();
  return url || null;
}

function findBackgroundUrl(element, document) {
  const candidates = [element];
  try {
    candidates.push(...element.querySelectorAll('[style*="background"]'));
  } catch (e) {
    // ignore
  }
  // Inline style first
  for (const el of candidates) {
    const style = (el.getAttribute && el.getAttribute('style')) || '';
    const url = urlFromBackground(style);
    if (url) return url;
  }
  // Computed style (live browser import context)
  try {
    const view = (document && document.defaultView) || (typeof window !== 'undefined' ? window : null);
    if (view && typeof view.getComputedStyle === 'function') {
      for (const el of [element, ...element.querySelectorAll('*')]) {
        const url = urlFromBackground(view.getComputedStyle(el).backgroundImage);
        if (url) return url;
      }
    }
  } catch (e) {
    // ignore
  }
  return null;
}

export default function parse(element, { document }) {
  let src = findBackgroundUrl(element, document) || FALLBACK_IMAGE;
  try {
    src = new URL(src, 'https://oklahoma.gov/').href;
  } catch (e) {
    // keep as is
  }

  const img = document.createElement('img');
  img.src = src;
  img.alt = '';

  const cells = [[img]];
  const block = WebImporter.Blocks.createBlock(document, { name: 'hero-image-only', cells });
  element.replaceWith(block);
}
