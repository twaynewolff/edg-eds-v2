import { getMetadata } from '../../scripts/aem.js';

/*
 * Header for a multi-agency site.
 * - The shared fragment (/nav) holds the site-wide top bar (brand + tools).
 * - Each agency has its own fragment (/<agency>/nav): brand, tools (search), main nav.
 * The agency is taken from the `agency-nav` page metadata, otherwise from the first
 * known agency folder in the page path.
 */

const AGENCIES = ['okdhs', 'ohca', 'health'];
const isDesktop = window.matchMedia('(width >= 1200px)');

/**
 * Turns fetched fragment HTML into its top-level section elements, resolving
 * relative image and link URLs against the fragment's own URL.
 * @param {string} html fragment HTML
 * @param {string} url URL the fragment was fetched from
 * @returns {Element[]} top-level sections
 */
function toSections(html, url) {
  const wrapper = document.createElement('div');
  wrapper.innerHTML = html;
  const base = new URL(url, window.location.href);
  wrapper.querySelectorAll('img[src]').forEach((img) => {
    img.src = new URL(img.getAttribute('src'), base).href;
  });
  // published fragments wrap images in <picture>: resolve each <source> too
  wrapper.querySelectorAll('source[srcset]').forEach((source) => {
    source.srcset = source.getAttribute('srcset').split(',').map((candidate) => {
      const [src, ...descriptors] = candidate.trim().split(/\s+/);
      return [new URL(src, base).href, ...descriptors].join(' ');
    }).join(', ');
  });
  return [...wrapper.children].filter((el) => el.tagName === 'DIV');
}

/**
 * Loads the shared site-wide nav fragment.
 * Metadata-independent: /content first (local preview), then root (DA/EDS).
 * @returns {Promise<Element[]>} sections, or [] if unavailable
 */
async function loadSharedNav() {
  try {
    let resp = await fetch('/content/nav.plain.html');
    if (!resp.ok) resp = await fetch('/nav.plain.html');
    if (!resp.ok) return [];
    return toSections(await resp.text(), resp.url);
  } catch {
    return [];
  }
}

/**
 * Resolves the agency nav fragment path for the current page, e.g. "/okdhs/nav".
 * @returns {string|null}
 */
function getAgencyNavPath() {
  const meta = getMetadata('agency-nav');
  if (meta) {
    try {
      return new URL(meta, window.location).pathname.replace(/\.plain\.html$|\.html$/, '');
    } catch {
      /* fall through to path detection */
    }
  }
  const segments = window.location.pathname.split('/').map((s) => s.replace(/\.html$/, ''));
  const agency = segments.find((s) => AGENCIES.includes(s));
  return agency ? `/${agency}/nav` : null;
}

/**
 * Loads the agency nav fragment, trying the local preview location first.
 * @param {string} path fragment path without extension, e.g. "/okdhs/nav"
 * @returns {Promise<Element[]>} sections, or [] if unavailable
 */
async function loadAgencyNav(path) {
  if (!path) return [];
  const candidates = path.startsWith('/content/') ? [path] : [`/content${path}`, path];
  // eslint-disable-next-line no-restricted-syntax
  for (const candidate of candidates) {
    const url = `${candidate}.plain.html`;
    try {
      // eslint-disable-next-line no-await-in-loop
      const resp = await fetch(url);
      // eslint-disable-next-line no-await-in-loop
      if (resp.ok) return toSections(await resp.text(), resp.url);
    } catch {
      /* try next candidate */
    }
  }
  return [];
}

/** Unwraps a fragment section into a plain container with the given class. */
function asContainer(section, className) {
  const el = document.createElement('div');
  el.className = className;
  if (section) el.append(...section.childNodes);
  return el;
}

/**
 * Builds a search form from an authored search link (href = results page,
 * link text or image alt = label/placeholder, image = submit icon).
 * @param {HTMLAnchorElement} link
 * @returns {HTMLFormElement}
 */
function buildSearchForm(link) {
  const icon = link.querySelector('img');
  const label = (link.textContent.trim() || icon?.alt || 'Search').trim();
  const form = document.createElement('form');
  form.className = 'nav-search-form';
  form.setAttribute('role', 'search');
  form.action = link.href;
  form.method = 'get';

  const id = `nav-search-${Math.random().toString(36).slice(2, 8)}`;
  const labelEl = document.createElement('label');
  labelEl.className = 'nav-search-label';
  labelEl.htmlFor = id;
  labelEl.textContent = label;

  const input = document.createElement('input');
  input.type = 'search';
  input.name = 'q';
  input.id = id;
  input.placeholder = label;
  input.autocomplete = 'off';

  const button = document.createElement('button');
  button.type = 'submit';
  button.className = 'nav-search-submit';
  button.setAttribute('aria-label', label);
  if (icon) {
    icon.alt = '';
    button.append(icon);
  }

  form.addEventListener('submit', (e) => {
    if (!input.value.trim()) e.preventDefault();
  });
  form.append(labelEl, input, button);
  return form;
}

/**
 * Converts icon-only search links in a tools container into search forms. On
 * mobile the form is hidden behind an icon toggle and opens over the agency bar.
 * A search link with visible text (e.g. "Search") stays a plain link.
 * Other tools: an icon + text link keeps its icon; a bold link is a button.
 * @param {Element} tools tools container
 * @param {Element} nav the agency nav (receives the .search-open state)
 */
function decorateTools(tools, nav) {
  tools.querySelectorAll('a[href]').forEach((link) => {
    const iconOnly = !link.textContent.trim();
    if (!iconOnly) {
      link.classList.add(link.closest('strong') ? 'nav-tool-button' : 'nav-tool-link');
      link.querySelectorAll('img').forEach((img) => { img.alt = ''; });
      return;
    }
    const isSearch = /\/search(\.html)?$/.test(new URL(link.href).pathname)
      || /search/i.test(link.querySelector('img')?.alt || '');
    if (!isSearch) return;
    const icon = link.querySelector('img');
    const holder = link.closest('p') || link;
    const form = buildSearchForm(link);
    const label = form.querySelector('label').textContent;

    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'nav-search-toggle';
    toggle.setAttribute('aria-label', label);
    toggle.setAttribute('aria-expanded', 'false');
    if (icon) toggle.append(icon.cloneNode());

    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'nav-search-close';
    close.setAttribute('aria-label', `Close ${label.toLowerCase()}`);
    form.append(close);

    const setOpen = (open) => {
      nav.classList.toggle('search-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      if (open) form.querySelector('input').focus();
      else toggle.focus();
    };
    toggle.addEventListener('click', () => setOpen(true));
    close.addEventListener('click', () => setOpen(false));
    form.addEventListener('keydown', (e) => {
      if (e.code === 'Escape' && nav.classList.contains('search-open')) {
        e.stopPropagation();
        setOpen(false);
      }
    });

    holder.replaceWith(toggle, form);
  });
}

function closeAllDrops(sections, except) {
  sections.querySelectorAll('.nav-drop').forEach((drop) => {
    if (drop === except) return;
    drop.classList.remove('is-open');
    drop.querySelector(':scope > .nav-drop-toggle')?.setAttribute('aria-expanded', 'false');
  });
}

/**
 * Returns the item's own label link (before any sub-list), unwrapping inline
 * wrappers such as <strong>/<em> so the link becomes a direct child.
 * @param {Element} item
 * @returns {HTMLAnchorElement|null}
 */
function findItemLink(item) {
  let found = null;
  [...item.childNodes].some((node) => {
    if (node.nodeType !== Node.ELEMENT_NODE) return false;
    if (node.matches('ul, ol')) return true;
    if (node.matches('a')) {
      found = node;
      return true;
    }
    const inner = node.querySelector('a');
    if (inner) {
      node.replaceWith(...node.childNodes);
      found = inner;
      return true;
    }
    return false;
  });
  return found;
}

/** Wraps an item's leading text (no link) in a label span. */
function wrapItemLabel(item) {
  const nodes = [];
  [...item.childNodes].some((node) => {
    // the label is the inline content before any sub-list or block (e.g. a description)
    if (node.nodeType === Node.ELEMENT_NODE && node.matches('ul, ol, p, div')) return true;
    nodes.push(node);
    return false;
  });
  const text = nodes.map((n) => n.textContent).join('').trim();
  if (!text) return null;
  const span = document.createElement('span');
  span.className = 'nav-item-label';
  span.textContent = text;
  nodes.forEach((n) => n.remove());
  item.prepend(span);
  return span;
}

/**
 * Desktop overflow: a label-only item without a sub-list (e.g. "More") collects
 * the items that do not fit on the row as plain links. Nothing happens when the
 * nav has no such item.
 * @param {Element} sections
 */
function setupOverflow(sections) {
  const list = sections.querySelector('.nav-list');
  const more = list?.querySelector(':scope > .nav-more');
  if (!more) return;
  const label = more.querySelector('.nav-item-label');
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'nav-more-toggle';
  toggle.textContent = label ? label.textContent : '';
  toggle.setAttribute('aria-expanded', 'false');
  toggle.setAttribute('aria-controls', 'nav-more-panel');
  label?.replaceWith(toggle);
  const panel = document.createElement('ul');
  panel.className = 'nav-more-panel';
  panel.id = 'nav-more-panel';
  more.append(panel);

  const setOpen = (open) => {
    more.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
  };
  toggle.addEventListener('click', () => setOpen(!more.classList.contains('is-open')));
  document.addEventListener('click', (e) => { if (!more.contains(e.target)) setOpen(false); });
  more.addEventListener('focusout', (e) => { if (!more.contains(e.relatedTarget)) setOpen(false); });

  const items = [...list.querySelectorAll(':scope > .nav-item:not(.nav-more)')];
  // items authored after the overflow item always live in it on desktop
  const all = [...list.querySelectorAll(':scope > .nav-item')];
  const forced = all.slice(all.indexOf(more) + 1);
  const layout = () => {
    items.forEach((item) => item.classList.remove('nav-overflowed'));
    panel.replaceChildren();
    more.hidden = true;
    if (!isDesktop.matches) return;
    more.hidden = false;
    forced.forEach((item) => item.classList.add('nav-overflowed'));
    const limit = list.getBoundingClientRect().right - more.getBoundingClientRect().width;
    const overflow = items.filter((item) => forced.includes(item)
      || item.getBoundingClientRect().right > limit + 1);
    if (!overflow.length) {
      more.hidden = true;
      return;
    }
    overflow.forEach((item) => {
      item.classList.add('nav-overflowed');
      const source = item.querySelector(':scope > a, :scope > .nav-item-label');
      const li = document.createElement('li');
      if (source?.tagName === 'A') {
        const a = document.createElement('a');
        a.href = source.href;
        a.textContent = source.textContent;
        li.append(a);
      } else {
        li.textContent = source?.textContent || '';
      }
      panel.append(li);
    });
  };
  let frame;
  const schedule = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(layout); };
  window.addEventListener('resize', schedule);
  isDesktop.addEventListener('change', schedule);
  document.fonts?.ready.then(schedule);
  schedule();
}

/**
 * Document Authoring delivers list items with their inline content wrapped in a
 * paragraph (`<li><p><a>Label</a></p><ul>…</ul></li>`), while a local fragment has
 * `<li><a>Label</a><ul>…</ul></li>`. Unwrap the leading label paragraph so both look
 * the same; later paragraphs (e.g. a category description) stay paragraphs.
 * @param {Element} list
 */
function unwrapItemParagraphs(list) {
  list.querySelectorAll('li').forEach((li) => {
    const first = li.firstElementChild;
    if (!first || first.tagName !== 'P') return;
    // only when nothing but whitespace precedes it (i.e. it holds the item's label)
    const nodes = [...li.childNodes];
    const before = nodes.slice(0, nodes.indexOf(first));
    if (before.some((n) => n.textContent.trim())) return;
    first.replaceWith(...first.childNodes);
  });
}

/**
 * Megamenu (three levels: menu > categories > links). The categories show as a
 * list on the left; the selected category's title, description and links show on
 * the right. On mobile the same content is a nested accordion.
 * @param {Element} item the top-level item
 * @param {Element} subList its category list
 * @param {Element} sections nav sections container
 */
function buildMegaPanel(item, subList, sections) {
  item.classList.add('nav-mega');
  const panel = document.createElement('div');
  panel.className = 'nav-mega-panel';
  const inner = document.createElement('div');
  inner.className = 'nav-mega-inner';
  const cats = document.createElement('ul');
  cats.className = 'nav-mega-cats';
  const detail = document.createElement('div');
  detail.className = 'nav-mega-detail';
  inner.append(cats, detail);
  panel.append(inner);

  const select = (cat, button) => {
    cats.querySelectorAll('.nav-mega-cat').forEach((b) => b.removeAttribute('aria-current'));
    button.setAttribute('aria-current', 'true');
    const link = findItemLink(cat);
    const title = document.createElement(link ? 'a' : 'span');
    title.className = 'nav-mega-title';
    if (link) title.href = link.href;
    title.textContent = (link || cat.querySelector(':scope > .nav-item-label'))?.textContent.trim() || button.textContent;
    const parts = [title];
    cat.querySelectorAll(':scope > p').forEach((p) => {
      const desc = p.cloneNode(true);
      desc.className = 'nav-mega-desc';
      parts.push(desc);
    });
    const links = cat.querySelector(':scope > ul');
    if (links) {
      const list = links.cloneNode(true);
      list.className = 'nav-mega-links';
      list.removeAttribute('id');
      parts.push(list);
    }
    detail.replaceChildren(...parts);
  };

  let first = null;
  [...subList.children].forEach((cat, i) => {
    const catList = cat.querySelector(':scope > ul');
    const catLink = findItemLink(cat);
    const catLabel = catLink ? null : wrapItemLabel(cat);
    const text = (catLink || catLabel)?.textContent.trim() || '';
    const li = document.createElement('li');
    if (!catList && catLink) {
      // a category without links is a direct link
      const a = document.createElement('a');
      a.href = catLink.href;
      a.className = 'nav-mega-cat-link';
      a.textContent = text;
      li.append(a);
      cats.append(li);
      return;
    }
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'nav-mega-cat';
    button.textContent = text;
    button.addEventListener('click', () => select(cat, button));
    li.append(button);
    cats.append(li);
    if (!first) first = () => select(cat, button);

    // mobile: the category expands its links in place
    if (catList) {
      cat.classList.add('nav-cat');
      const toggle = document.createElement('button');
      toggle.type = 'button';
      toggle.className = 'nav-cat-toggle';
      toggle.setAttribute('aria-expanded', 'false');
      catList.id = catList.id || `${subList.id}-cat-${i}`;
      toggle.setAttribute('aria-controls', catList.id);
      toggle.setAttribute('aria-label', `${text} links`);
      catList.before(toggle);
      const toggleCat = () => {
        const open = !cat.classList.contains('is-open');
        cat.classList.toggle('is-open', open);
        toggle.setAttribute('aria-expanded', String(open));
      };
      toggle.addEventListener('click', toggleCat);
      catLabel?.addEventListener('click', toggleCat);
    }
  });
  first?.();
  subList.after(panel);
  // a click outside the open megamenu closes it (desktop)
  document.addEventListener('click', (e) => {
    if (isDesktop.matches && item.classList.contains('is-open') && !item.contains(e.target)) {
      closeAllDrops(sections);
    }
  });
}

/**
 * Decorates the main nav list: items with a nested list become dropdowns.
 * The label stays a link (navigates); a separate toggle opens the sub-list
 * (used for keyboard on desktop and tap on mobile). Desktop opens on hover.
 * @param {Element} sections
 */
function decorateSections(sections) {
  const list = sections.querySelector(':scope > ul');
  if (list) {
    list.classList.add('nav-list');
    unwrapItemParagraphs(list);
  }
  sections.querySelectorAll(':scope > ul > li').forEach((item, index) => {
    item.classList.add('nav-item');
    const subList = item.querySelector(':scope > ul');
    const link = findItemLink(item);
    const textLabel = link ? null : wrapItemLabel(item);
    if (!subList) {
      if (!link && textLabel) item.classList.add('nav-more');
      return;
    }
    item.classList.add('nav-drop');
    subList.classList.add('nav-drop-panel');
    subList.id = `nav-drop-panel-${index}`;
    const label = (link || textLabel)?.textContent.trim() || '';
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'nav-drop-toggle';
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-controls', subList.id);
    toggle.setAttribute('aria-label', `${label} menu`);
    subList.before(toggle);

    const toggleItem = () => {
      const open = !item.classList.contains('is-open');
      // desktop: one dropdown at a time; mobile: sections expand independently
      if (isDesktop.matches) closeAllDrops(sections, item);
      item.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
    };
    toggle.addEventListener('click', toggleItem);
    // a label without its own link expands its sub-list on tap (mobile)
    textLabel?.addEventListener('click', () => { if (!isDesktop.matches) toggleItem(); });

    // three levels (categories with their own lists or descriptions): megamenu,
    // opened by its toggle on desktop (not on hover, as on the source)
    const isMega = [...subList.children].some((cat) => cat.querySelector(':scope > ul, :scope > p'));
    if (isMega) {
      buildMegaPanel(item, subList, sections);
      return;
    }
    item.addEventListener('mouseenter', () => {
      if (!isDesktop.matches) return;
      closeAllDrops(sections, item);
    });
    item.addEventListener('mouseleave', () => {
      if (!isDesktop.matches) return;
      item.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
    });
  });
}

/**
 * Builds a dismissible notice bar from a text section. A dismissal is
 * remembered for the browser session, per notice text.
 * @param {Element} section
 * @returns {Element|null}
 */
function buildNotice(section) {
  const text = section.textContent.replace(/\s+/g, ' ').trim();
  if (!text) return null;
  let hash = 0;
  [...text].forEach((ch) => { hash = (hash * 31 + ch.charCodeAt(0)) % 2147483647; });
  const key = `agency-notice-dismissed-${hash}`;
  try {
    if (sessionStorage.getItem(key)) return null;
  } catch { /* storage unavailable: always show */ }

  const bar = document.createElement('div');
  bar.className = 'agency-notice';
  bar.setAttribute('role', 'region');
  bar.setAttribute('aria-label', 'Notice');
  const inner = asContainer(section, 'agency-notice-inner');
  const content = document.createElement('div');
  content.className = 'agency-notice-text';
  content.append(...inner.childNodes);
  const close = document.createElement('button');
  close.type = 'button';
  close.className = 'agency-notice-close';
  close.setAttribute('aria-label', 'Dismiss notice');
  close.addEventListener('click', () => {
    try { sessionStorage.setItem(key, '1'); } catch { /* ignore */ }
    bar.remove();
  });
  inner.append(content, close);
  bar.append(inner);
  return bar;
}

function toggleMenu(nav, button, forceExpanded = null) {
  const expanded = forceExpanded !== null ? !forceExpanded : nav.getAttribute('aria-expanded') === 'true';
  if (!expanded) {
    // the mobile menu is fixed and starts right under the header's visible bottom edge
    const top = Math.max(0, Math.round(nav.getBoundingClientRect().bottom));
    nav.style.setProperty('--nav-menu-top', `${top}px`);
  }
  nav.setAttribute('aria-expanded', expanded ? 'false' : 'true');
  button?.setAttribute('aria-expanded', expanded ? 'false' : 'true');
  button?.setAttribute('aria-label', expanded ? 'Open navigation' : 'Close navigation');
  document.body.classList.toggle('nav-open', !expanded && !isDesktop.matches);
}

/**
 * loads and decorates the header
 * @param {Element} block The header block element
 */
export default async function decorate(block) {
  const agencyPath = getAgencyNavPath();
  const [shared, agency] = await Promise.all([
    loadSharedNav(),
    loadAgencyNav(agencyPath),
  ]);
  const agencyName = (agencyPath || '').split('/').find((s) => AGENCIES.includes(s));

  block.textContent = '';
  const navWrapper = document.createElement('div');
  navWrapper.className = 'nav-wrapper';

  // site-wide top bar: first section = brand, the rest = tools
  if (shared.length) {
    const bar = document.createElement('div');
    bar.className = 'global-header';
    const inner = document.createElement('div');
    inner.className = 'global-header-inner';
    inner.append(asContainer(shared[0], 'global-brand'));
    const tools = document.createElement('div');
    tools.className = 'global-tools';
    shared.slice(1).forEach((section) => tools.append(...section.childNodes));
    inner.append(tools);
    bar.append(inner);
    navWrapper.append(bar);
  }

  // agency notices: leading text-only sections (no image) become a dismissible bar
  while (agency.length > 2 && !agency[0].querySelector('img')) {
    const notice = buildNotice(agency.shift());
    if (notice) navWrapper.append(notice);
  }

  // agency header: first section = brand, last = main nav, the rest = tools
  if (agency.length) {
    const nav = document.createElement('nav');
    nav.id = 'nav';
    nav.className = 'agency-nav';
    if (agencyName) nav.dataset.agency = agencyName;
    nav.setAttribute('aria-label', 'Main');
    nav.setAttribute('aria-expanded', 'false');

    const bar = document.createElement('div');
    bar.className = 'agency-bar';
    bar.append(asContainer(agency[0], 'nav-brand'));
    const tools = document.createElement('div');
    tools.className = 'nav-tools';
    agency.slice(1, -1).forEach((section) => tools.append(...section.childNodes));
    decorateTools(tools, nav);
    bar.append(tools);

    const sections = asContainer(agency.length > 1 ? agency[agency.length - 1] : null, 'nav-sections');
    sections.id = 'nav-sections';
    decorateSections(sections);
    setupOverflow(sections);

    const hamburger = document.createElement('div');
    hamburger.className = 'nav-hamburger';
    const hamburgerButton = document.createElement('button');
    hamburgerButton.type = 'button';
    hamburgerButton.setAttribute('aria-controls', 'nav-sections');
    hamburgerButton.setAttribute('aria-expanded', 'false');
    hamburgerButton.setAttribute('aria-label', 'Open navigation');
    hamburgerButton.innerHTML = '<span class="nav-hamburger-icon"></span>';
    hamburgerButton.addEventListener('click', () => toggleMenu(nav, hamburgerButton));
    hamburger.append(hamburgerButton);
    bar.append(hamburger);

    nav.append(bar, sections);
    navWrapper.append(nav);

    nav.addEventListener('keydown', (e) => {
      if (e.code !== 'Escape') return;
      const openDrop = sections.querySelector('.nav-drop.is-open');
      if (openDrop) {
        closeAllDrops(sections);
        openDrop.querySelector(':scope > .nav-drop-toggle')?.focus();
      } else if (!isDesktop.matches && nav.getAttribute('aria-expanded') === 'true') {
        toggleMenu(nav, hamburgerButton, false);
        hamburgerButton.focus();
      }
    });
    nav.addEventListener('focusout', (e) => {
      if (isDesktop.matches && !sections.contains(e.relatedTarget)) closeAllDrops(sections);
    });

    // reset state when crossing the desktop breakpoint
    isDesktop.addEventListener('change', () => {
      closeAllDrops(sections);
      toggleMenu(nav, hamburgerButton, false);
      nav.classList.remove('search-open');
      tools.querySelector('.nav-search-toggle')?.setAttribute('aria-expanded', 'false');
    });
  }

  block.append(navWrapper);
}
