/* eslint-disable */
/* global WebImporter */

/**
 * Parser for cards-quick-links (OHCA home "quick links by audience").
 * Instance: `.card.card--plain`. Each card sits in its own grid column
 * (`.responsivegrid > .aem-Grid > .card.card--plain`); the 4 columns are
 * siblings. The first call collects every card of that run of columns and
 * builds ONE block in place of the first card; the other cards are removed.
 * Later calls on consumed (detached) cards do nothing.
 *
 * Block (cards convention, 2 columns), one row per card:
 *   icon cell  -> icon token from the Font Awesome class of `.cmp-card__icon i`
 *   text cell  -> h2, one link per paragraph, then the CTA paragraph
 *                 `:icon: **[label](href)**` (icon from the button's <i>)
 *
 * The importer drops empty inline elements (the font-icon <i>) before parsers
 * run, so the Font Awesome classes only exist on the live DOM. When they are
 * gone, the icons come from KNOWN_ICONS (keyed by the stable AEM button id,
 * which survives).
 */

const KNOWN_ICONS = {
  'button-7daabafe15': { card: 'user', button: 'user' }, // SoonerCare
  'button-d6e308c0eb': { card: 'id-badge', button: 'info-circle' }, // SoonerSelect
  'button-5311495e44': { card: 'users', button: 'users' }, // Providers
  'button-75b9c36c59': { card: 'heartbeat', button: 'cog' }, // Resources
};

// Font Awesome modifier classes that are not icon names
const FA_MODIFIER = /^fa-(solid|regular|light|thin|duotone|brands|sharp|fw|lg|xs|sm|[1-9]?x|spin|pulse|border|pull-left|pull-right|inverse|stack|stack-1x|stack-2x)$/;

function isCard(el) {
  return !!(el && el.nodeType === 1 && el.classList
    && el.classList.contains('card') && el.classList.contains('card--plain'));
}

function cardsIn(el) {
  if (!el || el.nodeType !== 1) return [];
  if (isCard(el)) return [el];
  return [...el.querySelectorAll('.card.card--plain')];
}

// Font Awesome icon name of <i class="fas fa-user">, or ''
function faIcon(i) {
  if (!i || !i.classList) return '';
  const name = [...i.classList].find((c) => c.startsWith('fa-') && !FA_MODIFIER.test(c));
  return name ? name.slice(3).toLowerCase() : '';
}

function cleanText(text) {
  return (text || '').replace(/ /g, ' ').replace(/\s+/g, ' ').trim();
}

// One source <p>/<li> of links -> one clean paragraph (no <br>, no &nbsp;)
function buildLinkParagraph(p, document) {
  const links = [...p.querySelectorAll('a[href]')];
  const para = document.createElement('p');
  if (!links.length) {
    const text = cleanText(p.textContent);
    if (!text) return null;
    para.textContent = text;
    return para;
  }
  links.forEach((link, idx) => {
    const a = document.createElement('a');
    a.href = link.getAttribute('href');
    a.textContent = cleanText(link.textContent) || link.getAttribute('title') || link.getAttribute('href');
    if (link.getAttribute('title')) a.title = link.getAttribute('title');
    if (idx) para.append(document.createTextNode(' '));
    para.append(a);
  });
  return para;
}

function buildRow(cardEl, document) {
  const card = cardEl.querySelector('.cmp-card') || cardEl;
  const button = card.querySelector('.button a.cmp-button[href]') || card.querySelector('.button a[href]');
  const known = (button && KNOWN_ICONS[button.id]) || {};

  // Icon cell
  const iconWrap = card.querySelector('.cmp-card__icon');
  let iconCell = '';
  const cardIcon = faIcon(iconWrap && iconWrap.querySelector('i')) || known.card || '';
  const iconImg = iconWrap && iconWrap.querySelector('img');
  if (cardIcon) {
    const p = document.createElement('p');
    p.textContent = `:${cardIcon}:`;
    iconCell = p;
  } else if (iconImg && iconImg.getAttribute('src')) {
    const img = document.createElement('img');
    img.src = iconImg.getAttribute('src');
    if (iconImg.getAttribute('alt')) img.alt = iconImg.getAttribute('alt');
    iconCell = img;
  }

  // Text cell
  const text = [];
  const headingWrap = card.querySelector('.cmp-card__heading') || card;
  const heading = headingWrap.querySelector('h1, h2, h3, h4, h5, h6');
  const title = heading ? cleanText(heading.textContent) : '';
  if (title) {
    const h2 = document.createElement('h2');
    h2.textContent = title;
    text.push(h2);
  }

  [...headingWrap.querySelectorAll('p, li')].forEach((p) => {
    if (p.closest('.button')) return;
    if (p.tagName === 'P' && p.closest('li')) return;
    const para = buildLinkParagraph(p, document);
    if (para) text.push(para);
  });

  if (button) {
    const label = button.querySelector('.cmp-button__text');
    const a = document.createElement('a');
    a.href = button.getAttribute('href');
    a.textContent = cleanText((label || button).textContent) || title || button.getAttribute('href');
    const strong = document.createElement('strong');
    strong.append(a);
    const p = document.createElement('p');
    const btnIcon = faIcon(button.querySelector('.cmp-button__font-icon i') || button.querySelector('i'))
      || known.button || '';
    if (btnIcon) p.append(document.createTextNode(`:${btnIcon}: `));
    p.append(strong);
    text.push(p);
  }

  if (!iconCell && !text.length) return null;
  return [iconCell, text];
}

export default function parse(element, { document }) {
  // Already consumed by an earlier call (removed from the document)
  if (!element || !element.parentElement || !element.isConnected) return;

  try {
    // Column unit: the topmost ancestor that holds only this card
    let unit = element;
    for (let depth = 0; depth < 6; depth += 1) {
      const parent = unit.parentElement;
      if (!parent || parent.tagName === 'MAIN' || parent.tagName === 'BODY') break;
      if (cardsIn(parent).length > 1) break;
      unit = parent;
    }

    // Run of sibling columns holding a card, in document order
    let first = unit;
    while (cardsIn(first.previousElementSibling).length) first = first.previousElementSibling;
    const cards = [];
    for (let el = first; el && cardsIn(el).length; el = el.nextElementSibling) {
      cardsIn(el).forEach((c) => { if (!cards.includes(c)) cards.push(c); });
    }
    if (!cards.includes(element)) cards.unshift(element);

    const cells = [];
    cards.forEach((card) => {
      const row = buildRow(card, document);
      if (row) cells.push(row);
    });
    if (!cells.length) return;

    const block = WebImporter.Blocks.createBlock(document, { name: 'cards-quick-links', cells });
    cards[0].replaceWith(block);
    cards.slice(1).forEach((card) => card.remove());
  } catch (e) {
    // decorate defensively: leave the source markup in place
  }
}
