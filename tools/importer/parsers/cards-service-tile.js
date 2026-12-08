/* eslint-disable */
/* global WebImporter */

/**
 * Parser for cards-service-tile (oklahoma.gov OKDHS home service tiles).
 * Instances: `#container-73eec37687 .oc-overlap`, `.container.oc-overlap`.
 * The 4 tiles are sibling `.oc-overlap` grid items, so the selector matches
 * each tile. They are combined into ONE block: the first call collects the
 * whole run of sibling tiles, replaces the first with the block and removes
 * the others. Later calls on consumed (detached) tiles do nothing.
 * The centered title after the tiles is a non-tile sibling and stays as
 * default content.
 * Block: 1 column (no images); one row per tile: heading, description, link.
 *
 * Also handles the OHCA audience tiles (`#container-65def6b655 .card`, see
 * parseAudience below): detected by a `.cmp-card` with a photo, producing
 * `Cards Service Tile (audience)`. The OKDHS path above is unchanged.
 */
const TILE_CLASS = 'oc-overlap';

function isTile(el) {
  return !!(el && el.nodeType === 1 && el.classList && el.classList.contains(TILE_CLASS));
}

function buildTileCell(tile, document) {
  const cell = [];
  const card = tile.querySelector('.cmp-card') || tile;

  const heading = card.querySelector('h1, h2, h3, h4, h5, h6');
  if (heading) {
    const level = /^H[1-6]$/.test(heading.tagName) ? heading.tagName.toLowerCase() : 'h2';
    const h = document.createElement(level);
    h.innerHTML = heading.innerHTML.trim();
    cell.push(h);
  }

  const headingWrap = card.querySelector('.cmp-card__heading') || card;
  [...headingWrap.querySelectorAll('p')].forEach((p) => {
    if (p.closest('.button')) return;
    if (!p.textContent.trim()) return;
    const para = document.createElement('p');
    para.innerHTML = p.innerHTML.trim().replace(/(<br\s*\/?>\s*)+$/i, '');
    cell.push(para);
  });

  const link = card.querySelector('.button a[href], a.cmp-button[href]') || card.querySelector('a[href]');
  if (link) {
    const text = (link.textContent || '').replace(/\s+/g, ' ').trim()
      || (heading ? heading.textContent.trim() : '')
      || link.getAttribute('href');
    const a = document.createElement('a');
    a.href = link.getAttribute('href');
    a.textContent = text;
    const p = document.createElement('p');
    p.append(a);
    cell.push(p);
  }

  return cell;
}

/* ---------- OHCA audience tiles (`#container-65def6b655 .card`) ---------- */
// Each tile is a `.card` grid item whose `.cmp-card` holds an <img>, an h2
// (`.cmp-card__heading h2`) and a CTA `.button a.cmp-button`. The 4 sibling
// tiles become ONE `Cards Service Tile (audience)` block, one row per tile:
// image cell | text cell (h2 + CTA link). Non-tile siblings (spacer, the
// "Not sure where to start?" text #text-4aff47a09a) stay outside the block.

function audienceCard(el) {
  if (!el || el.nodeType !== 1 || !el.classList) return null;
  return el.classList.contains('cmp-card') ? el : el.querySelector('.cmp-card');
}

// Live page: the photo is an inline `background-image` on `.cmp-card`;
// the cached scrape shows it as an <img>. Support both.
function backgroundImageUrl(el) {
  const style = (el && el.getAttribute && el.getAttribute('style')) || '';
  const m = style.match(/background-image\s*:\s*url\(\s*(['"]?)([^'")]+)\1\s*\)/i);
  return m ? m[2].trim() : '';
}

function isAudienceTile(el) {
  const card = audienceCard(el);
  return !!(card && (card.querySelector('img') || backgroundImageUrl(card)));
}

function buildAudienceRow(tile, document) {
  const card = audienceCard(tile) || tile;

  const heading = card.querySelector('.cmp-card__heading h2')
    || card.querySelector('.cmp-card__heading h1, .cmp-card__heading h3, .cmp-card__heading h4, h2, h3');
  const title = heading ? heading.textContent.replace(/\s+/g, ' ').trim() : '';

  let imageCell = '';
  const img = card.querySelector('img');
  const src = (img && img.getAttribute('src')) || backgroundImageUrl(card);
  if (src) {
    const image = document.createElement('img');
    image.src = src;
    // Background photo: decorative (the title is in the text cell)
    const alt = ((img && img.getAttribute('alt')) || '').trim();
    if (alt) image.alt = alt;
    imageCell = image;
  }

  const text = [];
  if (title) {
    const h2 = document.createElement('h2');
    h2.textContent = title;
    text.push(h2);
  }

  const link = card.querySelector('.button a.cmp-button[href]')
    || card.querySelector('.button a[href]')
    || card.querySelector('a[href]');
  if (link) {
    const label = link.querySelector('.cmp-button__text');
    const linkText = ((label || link).textContent || '').replace(/\s+/g, ' ').trim()
      || title || link.getAttribute('href');
    const a = document.createElement('a');
    a.href = link.getAttribute('href');
    a.textContent = linkText;
    const p = document.createElement('p');
    p.append(a);
    text.push(p);
  }

  if (!imageCell && !text.length) return null;
  return [imageCell, text];
}

function parseAudience(element, document) {
  // Climb from a matched inner `.cmp-card` to its `.card` grid item
  let start = element;
  if (start.classList.contains('cmp-card') && start.parentElement
    && start.parentElement.classList.contains('card')) start = start.parentElement;

  let first = start;
  while (isAudienceTile(first.previousElementSibling)) first = first.previousElementSibling;

  const tiles = [];
  for (let el = first; isAudienceTile(el); el = el.nextElementSibling) tiles.push(el);
  if (!tiles.length) tiles.push(start);

  const cells = [];
  tiles.forEach((tile) => {
    const row = buildAudienceRow(tile, document);
    if (row) cells.push(row);
  });
  if (!cells.length) return;

  const block = WebImporter.Blocks.createBlock(document, { name: 'Cards Service Tile (audience)', cells });
  first.replaceWith(block);
  tiles.slice(1).forEach((tile) => tile.remove());
}

export default function parse(element, { document }) {
  // Already consumed by an earlier call (removed from the document)
  if (!element || !element.parentElement || !element.isConnected) return;

  // OHCA audience tiles: photo tiles (image inside .cmp-card)
  if (!isTile(element) && isAudienceTile(element)) {
    try {
      parseAudience(element, document);
    } catch (e) {
      // decorate defensively: leave the source markup in place
    }
    return;
  }

  // Find the start of the run of sibling tiles this element belongs to
  let first = element;
  while (isTile(first.previousElementSibling)) first = first.previousElementSibling;

  const tiles = [];
  for (let el = first; isTile(el); el = el.nextElementSibling) tiles.push(el);
  if (!tiles.length) tiles.push(element);

  const cells = [];
  tiles.forEach((tile) => {
    const cell = buildTileCell(tile, document);
    if (cell.length) cells.push([cell]);
  });
  if (!cells.length) return;

  const block = WebImporter.Blocks.createBlock(document, { name: 'cards-service-tile', cells });
  first.replaceWith(block);
  tiles.slice(1).forEach((tile) => tile.remove());
}
