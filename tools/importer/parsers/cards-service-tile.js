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

export default function parse(element, { document }) {
  // Already consumed by an earlier call (removed from the document)
  if (!element || !element.parentElement || !element.isConnected) return;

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
