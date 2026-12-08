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
 * Converts search links in a tools container into search forms. On mobile the
 * form is hidden behind an icon toggle and opens over the agency bar.
 * @param {Element} tools tools container
 * @param {Element} nav the agency nav (receives the .search-open state)
 */
function decorateTools(tools, nav) {
  tools.querySelectorAll('a[href]').forEach((link) => {
    const isSearch = /\/search(\.html)?$/.test(new URL(link.href).pathname)
      || /search/i.test(link.querySelector('img')?.alt || link.textContent);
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
 * Decorates the main nav list: items with a nested list become dropdowns.
 * The label stays a link (navigates); a separate toggle opens the sub-list
 * (used for keyboard on desktop and tap on mobile). Desktop opens on hover.
 * @param {Element} sections
 */
function decorateSections(sections) {
  const list = sections.querySelector(':scope > ul');
  if (list) list.classList.add('nav-list');
  sections.querySelectorAll(':scope > ul > li').forEach((item, index) => {
    item.classList.add('nav-item');
    const subList = item.querySelector(':scope > ul');
    if (!subList) return;
    item.classList.add('nav-drop');
    subList.classList.add('nav-drop-panel');
    subList.id = `nav-drop-panel-${index}`;
    const label = item.querySelector(':scope > a')?.textContent.trim() || '';
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'nav-drop-toggle';
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-controls', subList.id);
    toggle.setAttribute('aria-label', `${label} menu`);
    subList.before(toggle);

    toggle.addEventListener('click', () => {
      const open = !item.classList.contains('is-open');
      // desktop: one dropdown at a time; mobile: sections expand independently
      if (isDesktop.matches) closeAllDrops(sections, item);
      item.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
    });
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
  const [shared, agency] = await Promise.all([
    loadSharedNav(),
    loadAgencyNav(getAgencyNavPath()),
  ]);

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

  // agency header: first section = brand, last = main nav, the rest = tools
  if (agency.length) {
    const nav = document.createElement('nav');
    nav.id = 'nav';
    nav.className = 'agency-nav';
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
