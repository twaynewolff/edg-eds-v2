/* eslint-disable */
/* global WebImporter */

/**
 * Parser for cards-ruled (OHCA home Medicaid FAQ band).
 * Instance: `#container-555f833eb7 > .aem-Grid > .responsivegrid`. The 3 items
 * are sibling `.responsivegrid` columns, each holding a `.cmp-text` h4 title,
 * a separator <hr> and a `.cmp-text` paragraph. The first call collects the
 * whole run of sibling items and builds ONE block in place of the first item;
 * the others are removed. Later calls on consumed (detached) items do nothing.
 *
 * Block (cards no-images convention, 1 column), one row per item:
 *   h3 heading (source h4 text) + paragraph(s); the separator is dropped.
 *
 * The "See More FAQs" button (#button-629beb519a, inside the last item) is not
 * part of the block: it is moved out to follow the block as a default-content
 * paragraph link.
 */

const HEADINGS = 'h1, h2, h3, h4, h5, h6';

function isItem(el) {
  return !!(el && el.nodeType === 1 && el.classList && el.classList.contains('responsivegrid')
    && el.querySelector(HEADINGS) && el.querySelector('.cmp-text p'));
}

function cleanText(text) {
  return (text || '').replace(/ /g, ' ').replace(/\s+/g, ' ').trim();
}

// Item CTA buttons (not part of the block content)
function itemButtons(item) {
  return [...item.querySelectorAll('a.cmp-button[href], .button a[href]')]
    .filter((a, idx, all) => all.indexOf(a) === idx);
}

function buildButtonParagraph(link, document) {
  const label = link.querySelector('.cmp-button__text');
  const text = cleanText((label || link).textContent) || link.getAttribute('href');
  const a = document.createElement('a');
  a.href = link.getAttribute('href');
  a.textContent = text;
  const p = document.createElement('p');
  // keep a bold/italic button wrapper added by the cleanup transformer
  const fmt = link.parentElement && /^(STRONG|B|EM|I)$/.test(link.parentElement.tagName)
    ? document.createElement(link.parentElement.tagName.toLowerCase()) : null;
  if (fmt) {
    fmt.append(a);
    p.append(fmt);
  } else {
    p.append(a);
  }
  return p;
}

function buildCell(item, document) {
  const cell = [];
  const buttons = itemButtons(item);

  const heading = item.querySelector(HEADINGS);
  const title = heading ? cleanText(heading.textContent) : '';
  if (title) {
    const h3 = document.createElement('h3');
    h3.textContent = title;
    cell.push(h3);
  }

  [...item.querySelectorAll('.cmp-text p, .cmp-text ul, .cmp-text ol')].forEach((node) => {
    if (node.closest('li') && node.tagName === 'P') return;
    if (buttons.some((b) => node.contains(b))) return;
    if (heading && heading.contains(node)) return;
    if (!cleanText(node.textContent) && !node.querySelector('img')) return;
    const clone = document.createElement(node.tagName.toLowerCase());
    clone.innerHTML = node.innerHTML.replace(/&nbsp;/g, ' ').trim()
      .replace(/^(\s*<br\s*\/?>)+/i, '').replace(/(<br\s*\/?>\s*)+$/i, '');
    cell.push(clone);
  });

  return cell;
}

export default function parse(element, { document }) {
  // Already consumed by an earlier call (removed from the document)
  if (!element || !element.parentElement || !element.isConnected) return;

  try {
    let first = element;
    while (isItem(first.previousElementSibling)) first = first.previousElementSibling;
    const items = [];
    for (let el = first; isItem(el); el = el.nextElementSibling) items.push(el);
    if (!items.includes(element)) {
      items.length = 0;
      items.push(element);
      first = element;
    }

    const cells = [];
    const moved = [];
    items.forEach((item) => {
      const cell = buildCell(item, document);
      if (cell.length) cells.push([cell]);
      itemButtons(item).forEach((link) => moved.push(buildButtonParagraph(link, document)));
    });
    if (!cells.length) return;

    const block = WebImporter.Blocks.createBlock(document, { name: 'cards-ruled', cells });
    first.replaceWith(block);
    items.slice(1).forEach((item) => item.remove());
    // "See More FAQs" etc. follow the block as default content
    let anchor = block;
    moved.forEach((p) => {
      anchor.after(p);
      anchor = p;
    });
  } catch (e) {
    // decorate defensively: leave the source markup in place
  }
}
