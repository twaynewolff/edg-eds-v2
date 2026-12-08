import { createOptimizedPicture } from '../../scripts/aem.js';

/*
 * Tabs (persona) block.
 * Each row: tab label | panel content. Panel content is a set of image + link
 * pairs (in a list, in paragraphs, or a link wrapping its image) that the
 * block renders as photo cards with the title in a pill. Panels without any
 * image/link pairs keep their authored content.
 */

let blockCount = 0;

function optimize(picture) {
  const img = picture.tagName === 'IMG' ? picture : picture.querySelector('img');
  if (!img || !img.src) return picture;
  const url = new URL(img.src, window.location.href);
  if (url.origin !== window.location.origin || /\.svg$/i.test(url.pathname)) return picture;
  return createOptimizedPicture(img.src, img.alt, false, [{ width: '600' }]);
}

/** collects { picture, link } pairs from a panel cell in document order */
function collectCards(cell) {
  const cards = [];
  let current = null;
  const walker = document.createTreeWalker(cell, NodeFilter.SHOW_ELEMENT, {
    acceptNode: (el) => {
      if (el.tagName === 'PICTURE') return NodeFilter.FILTER_ACCEPT;
      if (el.tagName === 'IMG' && !el.closest('picture')) return NodeFilter.FILTER_ACCEPT;
      if (el.tagName === 'A' && el.getAttribute('href')) return NodeFilter.FILTER_ACCEPT;
      return NodeFilter.FILTER_SKIP;
    },
  });
  let node = walker.nextNode();
  while (node) {
    if (node.tagName === 'A') {
      const linkPicture = node.querySelector('picture, img');
      const title = node.textContent.trim();
      if (!linkPicture && current && !current.link) {
        // title link after its image
        current.link = node;
        current.title = title;
      } else {
        current = { picture: linkPicture, link: node, title };
        cards.push(current);
      }
    } else if (!node.closest('a')) {
      if (current && !current.picture) {
        // image after its title link
        current.picture = node;
      } else {
        current = { picture: node, link: null, title: '' };
        cards.push(current);
      }
    }
    node = walker.nextNode();
  }
  return cards.filter((c) => c.link || c.picture);
}

const ARROW_PATHS = {
  prev: 'M9.4 233.4c-12.5 12.5-12.5 32.8 0 45.3l192 192c12.5 12.5 32.8 12.5 45.3 0s12.5-32.8 0-45.3L77.3 256 246.6 86.6c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0l-192 192z',
  next: 'M310.6 233.4c12.5 12.5 12.5 32.8 0 45.3l-192 192c-12.5 12.5-32.8 12.5-45.3 0s-12.5-32.8 0-45.3L242.7 256 73.4 86.6c-12.5-12.5-12.5-32.8 0-45.3s32.8-12.5 45.3 0l192 192z',
};

/** scroll arrow for the tab row (only shown while the row overflows) */
function buildArrow(direction) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = `tabs-persona-arrow tabs-persona-arrow-${direction}`;
  button.setAttribute('aria-label', direction === 'prev' ? 'Scroll tabs left' : 'Scroll tabs right');
  button.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 512" aria-hidden="true" focusable="false"><path d="${ARROW_PATHS[direction]}"/></svg>`;
  button.hidden = true;
  return button;
}

function buildCards(cards) {
  const ul = document.createElement('ul');
  ul.className = 'tabs-persona-cards';
  cards.forEach(({ picture, link, title }) => {
    const li = document.createElement('li');
    li.className = 'tabs-persona-card';
    if (picture) {
      const image = document.createElement('div');
      image.className = 'tabs-persona-card-image';
      if (picture.tagName === 'IMG') picture.alt = picture.alt || '';
      image.append(optimize(picture));
      li.append(image);
    }
    const text = title || (link && link.title) || '';
    if (link && text) {
      const body = document.createElement('div');
      body.className = 'tabs-persona-card-body';
      const a = document.createElement('a');
      a.href = link.getAttribute('href');
      ['target', 'rel'].forEach((attr) => {
        if (link.hasAttribute(attr)) a.setAttribute(attr, link.getAttribute(attr));
      });
      a.textContent = text;
      body.append(a);
      li.append(body);
    } else if (link) {
      // linked image without a title: keep the link around the image
      const a = document.createElement('a');
      a.href = link.getAttribute('href');
      a.className = 'tabs-persona-card-link';
      a.append(...li.childNodes);
      li.append(a);
    }
    ul.append(li);
  });
  return ul;
}

export default function decorate(block) {
  blockCount += 1;
  const prefix = `tabs-persona-${blockCount}`;

  const tablist = document.createElement('div');
  tablist.className = 'tabs-persona-list';
  tablist.setAttribute('role', 'tablist');
  const panels = [];
  const tabs = [];

  [...block.children].forEach((row) => {
    const cols = [...row.children];
    if (!cols.length) return;
    const labelCell = cols.length > 1 ? cols[0] : null;
    const contentCell = cols.length > 1 ? cols[1] : cols[0];
    const extra = cols.slice(2);
    const index = tabs.length;
    const label = (labelCell && labelCell.textContent.trim()) || `Tab ${index + 1}`;
    if (!contentCell.textContent.trim() && !contentCell.querySelector('picture, img') && !labelCell) return;

    const tabId = `${prefix}-tab-${index}`;
    const panelId = `${prefix}-panel-${index}`;

    const panel = document.createElement('div');
    panel.className = 'tabs-persona-panel';
    panel.id = panelId;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tabId);
    panel.tabIndex = 0;

    const cards = collectCards(contentCell);
    if (cards.some((c) => c.picture) && cards.some((c) => c.link)) {
      panel.append(buildCards(cards));
    } else {
      panel.append(...contentCell.childNodes);
    }
    extra.forEach((c) => panel.append(...c.childNodes));

    const tab = document.createElement('button');
    tab.type = 'button';
    tab.className = 'tabs-persona-tab';
    tab.id = tabId;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panelId);
    tab.textContent = label;

    tabs.push(tab);
    panels.push(panel);
    tablist.append(tab);
  });

  if (!tabs.length) return;

  const select = (index, focus = false) => {
    tabs.forEach((tab, i) => {
      const selected = i === index;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      panels[i].hidden = !selected;
    });
    if (focus) tabs[index].focus();
  };

  tabs.forEach((tab, i) => {
    tab.addEventListener('click', () => select(i));
  });

  tablist.addEventListener('keydown', (e) => {
    const current = tabs.indexOf(document.activeElement);
    if (current < 0) return;
    let next = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = (current + 1) % tabs.length;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = (current - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = tabs.length - 1;
    if (next === null) return;
    e.preventDefault();
    select(next, true);
  });

  const nav = document.createElement('div');
  nav.className = 'tabs-persona-nav';
  const prev = buildArrow('prev');
  const next = buildArrow('next');
  nav.append(prev, tablist, next);

  // arrows only exist on desktop; smaller screens swipe the row (source: hidden up to 1024px)
  const desktop = window.matchMedia('(width >= 1025px)');
  const updateArrows = () => {
    const max = tablist.scrollWidth - tablist.clientWidth;
    const scrollable = desktop.matches && max > 1;
    prev.hidden = !scrollable || tablist.scrollLeft <= 1;
    next.hidden = !scrollable || tablist.scrollLeft >= max - 1;
    tablist.classList.toggle('tabs-persona-list-more', !next.hidden);
  };
  const scrollTabs = (dir) => {
    tablist.scrollBy({ left: dir * tablist.clientWidth * 0.5, behavior: 'smooth' });
  };
  prev.addEventListener('click', () => scrollTabs(-1));
  next.addEventListener('click', () => scrollTabs(1));
  tablist.addEventListener('scroll', updateArrows, { passive: true });
  if (window.ResizeObserver) new ResizeObserver(updateArrows).observe(tablist);
  else window.addEventListener('resize', updateArrows);
  desktop.addEventListener('change', updateArrows);

  block.replaceChildren(nav, ...panels);
  select(0);
  updateArrows();
}
