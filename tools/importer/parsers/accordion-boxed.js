/* eslint-disable */
/* global WebImporter */

/**
 * Parser for accordion-boxed (Health home FAQ).
 * Instance: `.cmp-accordion` with `.cmp-accordion__item` children:
 *   question: `.cmp-accordion__button .cmp-accordion__title` (button text)
 *   answer:   `.cmp-accordion__panel` content (the `.cmp-text` blocks; links and lists kept)
 * Block: 2 columns, one row per item: question | answer.
 */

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

function answerContent(panel) {
  if (!panel) return [];
  const texts = [...panel.querySelectorAll('.cmp-text')]
    .filter((t) => !t.parentElement || !t.parentElement.closest('.cmp-text'));
  const sources = texts.length ? texts : [panel];
  const out = [];
  sources.forEach((src) => {
    [...src.childNodes].forEach((node) => {
      if (node.nodeType === 3) {
        const t = node.textContent.replace(/\s+/g, ' ').trim();
        if (t) {
          const p = src.ownerDocument.createElement('p');
          p.textContent = t;
          out.push(p);
        }
        return;
      }
      if (node.nodeType !== 1) return;
      if (/^(SCRIPT|STYLE|BUTTON)$/.test(node.tagName)) return;
      if (!cleanText(node) && !node.querySelector('img')) return;
      const clone = node.cloneNode(true);
      [...clone.querySelectorAll('a[href]')].forEach((a) => a.setAttribute('href', publicHref(a.getAttribute('href'))));
      out.push(clone);
    });
  });
  return out;
}

export default function parse(element, { document }) {
  if (!element || !element.isConnected) return;
  try {
    const items = [...element.querySelectorAll('.cmp-accordion__item')]
      .filter((item) => item.closest('.cmp-accordion') === element);
    const cells = [];
    items.forEach((item) => {
      const button = item.querySelector('.cmp-accordion__button');
      const titleEl = item.querySelector('.cmp-accordion__title') || button
        || item.querySelector('.cmp-accordion__header');
      const question = cleanText(titleEl);
      const panel = item.querySelector('.cmp-accordion__panel');
      const answer = answerContent(panel);
      if (!question && !answer.length) return;
      cells.push([question, answer]);
    });
    if (!cells.length) return;

    const block = WebImporter.Blocks.createBlock(document, { name: 'Accordion Boxed', cells });
    element.replaceWith(block);
  } catch (e) {
    // decorate defensively: leave the source markup in place
  }
}
