/* eslint-disable */
/* global WebImporter */

/**
 * Parser for hero-search (Oklahoma State Department of Health home).
 * Instance: `#container-d8762f2899` (h1 embeds, search bar, Popular chips).
 * Also consumes the next sibling grid item holding `#container-315d1319b5`
 * (the autoplay video) and removes it.
 *
 * Block (README / hero convention: one column, two content rows):
 *   row 1 (media): link to the .mp4 (absolute https://oklahoma.gov/content/dam/...)
 *   row 2 (text):  h1 (desktop heading), search link [placeholder](search page),
 *                  <p><strong>Popular:</strong> chip links</p>
 * Fallback values come from migration-work/authoring-analysis.json (s1-q1).
 */

const ORIGIN = 'https://oklahoma.gov';
const VIDEO_ID = 'container-315d1319b5';
const FALLBACK_VIDEO = 'https://oklahoma.gov/content/dam/ok/en/health/health2/aem-documents/videos/osdh%20720p.mp4';
const FALLBACK_SEARCH = 'https://oklahoma.gov/health/search.html';
const FALLBACK_PLACEHOLDER = 'What are you looking for?';
const FALLBACK_HEADING = 'Public Health is where you are!';

function cleanText(el) {
  return ((el && el.textContent) || '').replace(/\s+/g, ' ').trim();
}

// /content/sok-wcm/en/<path> (author path) -> /<path>.html (public path)
function publicHref(href) {
  if (!href) return href;
  const m = href.match(/^(?:https?:\/\/[^/]+)?\/content\/sok-wcm\/en(\/[^?#]*)?([?#].*)?$/i);
  if (!m) return href;
  let p = (m[1] || '/').replace(/\/+$/, '') || '/';
  if (p !== '/' && !/\.[a-z0-9]+$/i.test(p.split('/').pop())) p += '.html';
  return p + (m[2] || '');
}

function absolute(url) {
  if (!url) return url;
  if (/^\/\//.test(url)) return `https:${url}`;
  if (/^\//.test(url)) return ORIGIN + url;
  return url;
}

function encodeSpaces(url) {
  return url.replace(/ /g, '%20');
}

function headingText(h1) {
  // <br> separates the two visual lines: join them with a space
  const clone = h1.cloneNode(true);
  [...clone.querySelectorAll('br')].forEach((br) => br.replaceWith(' '));
  return cleanText(clone);
}

// The visual lines of the heading (split at <br>), so the authored break is kept.
function headingLines(h1) {
  const clone = h1.cloneNode(true);
  [...clone.querySelectorAll('br')].forEach((br) => br.replaceWith('\n'));
  return (clone.textContent || '').split('\n').map((t) => t.replace(/\s+/g, ' ').trim()).filter(Boolean);
}

function pickHeading(element) {
  const h1s = [...element.querySelectorAll('h1')];
  if (!h1s.length) return null;
  const isPhoneOnly = (h) => {
    const col = h.closest('[class*="aem-GridColumn"]');
    return !!(col && col.className.includes('aem-GridColumn--default--hide'));
  };
  return h1s.find((h) => /public health/i.test(h.textContent) && !isPhoneOnly(h))
    || h1s.find((h) => !isPhoneOnly(h))
    || h1s[0];
}

function findVideoItem(element) {
  const doc = element.ownerDocument;
  // the grid item that holds the hero container
  let item = element.parentElement;
  while (item && item.parentElement && !(item.parentElement.className || '').includes('aem-Grid')) {
    item = item.parentElement;
  }
  const candidates = [];
  if (item && item.nextElementSibling) candidates.push(item.nextElementSibling);
  if (element.nextElementSibling) candidates.push(element.nextElementSibling);
  for (let i = 0; i < candidates.length; i += 1) {
    const c = candidates[i];
    if (c.id === VIDEO_ID || c.querySelector(`#${VIDEO_ID}`) || c.querySelector('video')) return c;
  }
  const byId = doc && doc.getElementById(VIDEO_ID);
  if (byId && !element.contains(byId)) {
    const wrap = byId.parentElement;
    return (wrap && wrap.children.length === 1 && wrap !== doc.body) ? wrap : byId;
  }
  return null;
}

function videoUrl(videoItem, element) {
  const scopes = [videoItem, element].filter(Boolean);
  for (let i = 0; i < scopes.length; i += 1) {
    const video = scopes[i].querySelector('video');
    if (video) {
      const source = video.querySelector('source[src]');
      const src = video.getAttribute('src') || (source && source.getAttribute('src'))
        || video.getAttribute('data-src') || '';
      if (src && !/^(blob|data):/i.test(src)) return encodeSpaces(absolute(src.trim()));
    }
    const link = scopes[i].querySelector('a[href*=".mp4"], a[href*=".webm"]');
    if (link) return encodeSpaces(absolute(link.getAttribute('href').trim()));
  }
  return FALLBACK_VIDEO;
}

function fileName(url) {
  const last = (url.split(/[?#]/)[0].split('/').pop()) || url;
  try {
    return decodeURIComponent(last);
  } catch (e) {
    return last;
  }
}

export default function parse(element, { document }) {
  if (!element || !element.isConnected) return;
  try {
    const videoItem = findVideoItem(element);

    /* ---------- media cell ---------- */
    const mediaUrl = videoUrl(videoItem, element);
    const mediaLink = document.createElement('a');
    mediaLink.href = mediaUrl;
    mediaLink.textContent = fileName(mediaUrl);
    const mediaP = document.createElement('p');
    mediaP.append(mediaLink);

    /* ---------- text cell ---------- */
    const text = [];

    const srcH1 = pickHeading(element);
    const h1 = document.createElement('h1');
    const lines = srcH1 ? headingLines(srcH1) : [];
    if (lines.length > 1) {
      lines.forEach((line, i) => {
        if (i) h1.append(document.createElement('br'));
        h1.append(line);
      });
    } else {
      h1.textContent = (srcH1 && headingText(srcH1)) || FALLBACK_HEADING;
    }
    text.push(h1);

    // Search field -> link to the search results page (placeholder as text)
    const input = element.querySelector('.search-wrapper input, input[name="siteSearch"], input');
    const resultsBtn = element.querySelector('[data-search-results-path]');
    let searchHref = resultsBtn ? (resultsBtn.getAttribute('data-search-results-path') || '').trim() : '';
    searchHref = searchHref ? absolute(publicHref(searchHref)) : FALLBACK_SEARCH;
    const placeholder = ((input && input.getAttribute('placeholder')) || '').trim() || FALLBACK_PLACEHOLDER;
    const searchLink = document.createElement('a');
    searchLink.href = searchHref;
    searchLink.textContent = placeholder;
    const searchP = document.createElement('p');
    searchP.append(searchLink);
    text.push(searchP);

    // Popular label + chip links (one paragraph)
    let chipLinks = [...element.querySelectorAll('a.popular-search-links[href]')];
    if (!chipLinks.length) chipLinks = [...element.querySelectorAll('.sok-popular-links a[href]')];
    if (chipLinks.length) {
      const label = element.querySelector('.popular-label');
      const p = document.createElement('p');
      const strong = document.createElement('strong');
      strong.textContent = cleanText(label) || 'Popular:';
      p.append(strong);
      chipLinks.forEach((src) => {
        const t = cleanText(src);
        if (!t) return;
        const a = document.createElement('a');
        a.href = publicHref(src.getAttribute('href'));
        a.textContent = t;
        p.append(' ', a);
      });
      text.push(p);
    }

    const cells = [];
    cells.push([[mediaP]]);
    cells.push([text]);
    const block = WebImporter.Blocks.createBlock(document, { name: 'Hero Search', cells });
    element.replaceWith(block);
    if (videoItem && videoItem.isConnected && !videoItem.contains(block)) videoItem.remove();
  } catch (e) {
    // decorate defensively: leave the source markup in place
  }
}
