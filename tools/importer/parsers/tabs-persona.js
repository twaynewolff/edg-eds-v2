/* eslint-disable */
/* global WebImporter */

/**
 * Parser for tabs-persona (Health home "I am a..." audience tabs).
 * Instance: `.button-carousel-tabs` (the "I am a..." label is moved out by
 * health-content.js).
 * Tab labels: `button.button-tabs__btn` (JS-rendered on the live page;
 * fallback labels from migration-work/authoring-analysis.json).
 * Panels: `.sok-button-tabs__card-container`, each with `a.sok-button-tabs__image-card`
 * cards (title in `.sok-button-tabs__image-card__button`, photo as an
 * inline/computed background image; fallback image URLs from authoring-analysis.json).
 * Block: 2 columns, one row per tab: label | image + linked title pairs.
 */

const FALLBACK_LABELS = ['Parent', 'Healthcare Provider', 'Caregiver', 'Policymaker', 'Community Partner'];
const IMG_BASE = 'https://oklahoma.gov/content/dam/ok/en/health/health2/aem-documents/images/';
const P = `${IMG_BASE}redesign/personas/150ppi/`;
const FALLBACK_IMAGES = [
  [
    ['Well Child Visits', `${IMG_BASE}homepage-images/AdobeStock_516512311.jpeg`],
    ['Safety', `${IMG_BASE}homepage-images/AdobeStock_296395986.jpeg`],
    ['Dental Health', `${IMG_BASE}homepage-images/AdobeStock_608957878.jpeg`],
    ['Immunizations', `${IMG_BASE}homepage-images/AdobeStock_563958969.jpeg`],
  ],
  [
    ['Immunizations', `${P}healthcare-provider/Provider%20-%20Immunizations.png`],
    ['Sexual Health', `${P}healthcare-provider/Provider%20-%20Sexual%20Health.png`],
    ['Infectious Disease', `${P}healthcare-provider/Provider%20-%20Infectious%20Disease.png`],
    ['Health Data Statistics', `${P}healthcare-provider/Provider%20-%20Health%20Data%20Statistics.png`],
  ],
  [
    ['Safety', `${P}caregiver/Caregiver%20-%20Safety.png`],
    ['Nutrition', `${P}caregiver/Caregiver%20-%20Nutrition.png`],
    ['Grandparent Toolkit', `${P}caregiver/Caregiver%20-%20Grandparent%20Toolkit.png`],
    ["Alzheimer's & Dementias", `${P}caregiver/Caregiver%20-%20Alzheimer%20Dementias.png`],
  ],
  [
    ['State Health Improvement', `${P}policymaker/Policymaker%20-%20State%20Health%20Improvement%20Plan.png`],
    ['State Health Assessment', `${P}policymaker/Policymaker%20-%20State%20Health%20Assessment.png`],
    ['Annual Report', `${P}policymaker/Policymaker%20-%20OSDH%20Annual%20Report.png`],
    ['OK2SHARE', `${P}policymaker/Policymaker%20-%20OK2SHARE.png`],
  ],
  [
    ['Certified Healthy', `${P}community-partner/Community%20Partner%20-%20Certified%20Healthy.png`],
    ['Community Engagement', `${P}community-partner/Community%20Partner%20-%20Community%20Engagement.png`],
    ['Tribal Liaison', `${P}community-partner/Community%20Partner%20-%20Tribal%20Liaison.png`],
    ['Rural Health Transformation', `${IMG_BASE}homepage-images/Community%20Partner%20-%20RHTP.png`],
  ],
];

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

function absoluteAsset(url) {
  if (/^\/content\/dam\//i.test(url)) return `https://oklahoma.gov${url}`;
  return url;
}

function backgroundUrl(el) {
  if (!el || el.nodeType !== 1) return '';
  const style = el.getAttribute('style') || '';
  let m = style.match(/background(?:-image)?\s*:[^;]*url\(\s*(['"]?)([^'")]+)\1\s*\)/i);
  if (m) return m[2].trim();
  try {
    const view = el.ownerDocument && el.ownerDocument.defaultView;
    const bg = view && view.getComputedStyle ? view.getComputedStyle(el).backgroundImage : '';
    m = (bg || '').match(/url\(\s*(['"]?)([^'")]+)\1\s*\)/i);
    if (m) return m[2].trim();
  } catch (e) {
    // ignore
  }
  return el.getAttribute('data-background-image') || el.getAttribute('data-bg') || '';
}

function cardImageUrl(card, title, tabIndex, cardIndex) {
  const img = card.querySelector('img');
  const src = img && img.getAttribute('src');
  if (src && !/^data:/i.test(src)) return src;
  const nodes = [card, ...card.querySelectorAll('*')];
  for (let i = 0; i < nodes.length; i += 1) {
    const url = backgroundUrl(nodes[i]);
    if (url && !/^data:/i.test(url)) return url;
  }
  const list = FALLBACK_IMAGES[tabIndex] || [];
  const byTitle = list.find(([t]) => t.toLowerCase() === title.toLowerCase());
  if (byTitle) return byTitle[1];
  return (list[cardIndex] && list[cardIndex][1]) || '';
}

function buildPanel(container, tabIndex, document) {
  const content = [];
  const cards = [...container.querySelectorAll('a.sok-button-tabs__image-card')];
  const items = cards.length ? cards : [...container.querySelectorAll('a[href]')];
  items.forEach((card, cardIndex) => {
    const titleEl = card.querySelector('.sok-button-tabs__image-card__button');
    const title = cleanText(titleEl) || cleanText(card);
    const href = publicHref(card.getAttribute('href') || '');
    const src = absoluteAsset(cardImageUrl(card, title, tabIndex, cardIndex));
    if (src) {
      const img = document.createElement('img');
      img.src = src;
      if (title) img.alt = title;
      const p = document.createElement('p');
      p.append(img);
      content.push(p);
    }
    if (title || href) {
      const p = document.createElement('p');
      if (href) {
        const a = document.createElement('a');
        a.href = href;
        a.textContent = title || href;
        p.append(a);
      } else {
        p.textContent = title;
      }
      content.push(p);
    }
  });
  return content;
}

export default function parse(element, { document }) {
  if (!element || !element.isConnected) return;
  try {
    const buttons = [...element.querySelectorAll('button.button-tabs__btn, .sok-button-tabs_container button')]
      .filter((b, i, all) => all.indexOf(b) === i);
    const panels = [...element.querySelectorAll('.sok-button-tabs__card-container')];
    const count = Math.max(panels.length, buttons.length);

    const cells = [];
    for (let i = 0; i < count; i += 1) {
      const label = cleanText(buttons[i]) || FALLBACK_LABELS[i] || `Tab ${i + 1}`;
      const panel = panels[i] ? buildPanel(panels[i], i, document) : [];
      if (!panel.length && !buttons[i]) continue;
      cells.push([label, panel]);
    }
    if (!cells.length) return;

    const block = WebImporter.Blocks.createBlock(document, { name: 'Tabs Persona', cells });
    element.replaceWith(block);
  } catch (e) {
    // decorate defensively: leave the source markup in place
  }
}
