/* eslint-disable */
/* global WebImporter */

/**
 * Parser for carousel-teaser (oklahoma.gov OKDHS "Announcements" teaser rail).
 * Instances: `.carousel.sok__carousel-teaser` and its nested `.cmp-carousel`.
 * Both selectors match the same carousel (outer wrapper and inner component),
 * so the parser normalizes to the outer wrapper and does nothing when that
 * carousel was already converted (detached) by the earlier call.
 * Block: 2 columns; one row per `.cmp-carousel__item`: image | heading,
 * optional description, CTA link. Prev/Next buttons and indicators dropped.
 */
function resolveImageSrc(img) {
  if (!img) return null;
  const candidates = [
    img.getAttribute('src'),
    img.getAttribute('data-src'),
    img.currentSrc,
  ];
  const srcset = img.getAttribute('srcset') || img.getAttribute('data-srcset');
  if (srcset) candidates.push(srcset.split(',')[0].trim().split(/\s+/)[0]);
  const found = candidates.find((s) => s && !/^data:/i.test(s));
  return found || candidates.find(Boolean) || null;
}

function buildImageCell(item, document) {
  const img = item.querySelector('.cmp-teaser__image img, .cmp-image img, img');
  const src = resolveImageSrc(img);
  if (!src) return '';
  const out = document.createElement('img');
  out.src = src;
  out.alt = (img.getAttribute('alt') || '').trim();
  return out;
}

function buildTextCell(item, document) {
  const cell = [];
  const content = item.querySelector('.cmp-teaser__content') || item;

  const title = content.querySelector('.cmp-teaser__title, h1, h2, h3, h4, h5, h6');
  if (title && title.textContent.trim()) {
    const level = /^H[1-6]$/.test(title.tagName) ? title.tagName.toLowerCase() : 'h2';
    const h = document.createElement(level);
    h.textContent = title.textContent.replace(/\s+/g, ' ').trim();
    cell.push(h);
  }

  const desc = content.querySelector('.cmp-teaser__description');
  if (desc) {
    const paras = [...desc.querySelectorAll('p')].filter((p) => p.textContent.trim());
    if (paras.length) {
      paras.forEach((p) => {
        const para = document.createElement('p');
        para.innerHTML = p.innerHTML.trim();
        cell.push(para);
      });
    } else if (desc.textContent.trim()) {
      const para = document.createElement('p');
      para.textContent = desc.textContent.replace(/\s+/g, ' ').trim();
      cell.push(para);
    }
  }

  const link = content.querySelector('.cmp-teaser__action-link[href], .cmp-teaser__action-container a[href]')
    || item.querySelector('a[href]');
  if (link) {
    const a = document.createElement('a');
    a.href = link.getAttribute('href');
    a.textContent = (link.textContent || '').replace(/\s+/g, ' ').trim()
      || (title ? title.textContent.trim() : '') || link.getAttribute('href');
    const p = document.createElement('p');
    p.append(a);
    cell.push(p);
  }

  return cell;
}

export default function parse(element, { document }) {
  if (!element || !element.isConnected || !element.parentElement) return;
  const root = element.closest('.carousel.sok__carousel-teaser') || element;
  if (!root.isConnected || !root.parentElement) return;

  const component = root.matches('.cmp-carousel') ? root : (root.querySelector('.cmp-carousel') || root);
  let items = [...component.querySelectorAll(':scope > .cmp-carousel__content > .cmp-carousel__item')];
  if (!items.length) {
    // Fallback: outermost carousel items only (avoid nested duplicates)
    items = [...component.querySelectorAll('.cmp-carousel__item')]
      .filter((it) => !it.parentElement.closest('.cmp-carousel__item'));
  }

  const cells = [];
  items.forEach((item) => {
    const image = buildImageCell(item, document);
    const text = buildTextCell(item, document);
    if (!image && !text.length) return;
    cells.push([image, text]);
  });
  if (!cells.length) return;

  const block = WebImporter.Blocks.createBlock(document, { name: 'carousel-teaser', cells });
  root.replaceWith(block);
}
