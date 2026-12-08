import { getMetadata } from '../../scripts/aem.js';

/*
 * Footer for a multi-agency site.
 * - Each agency has its own fragment (/<agency>/footer): brand + back-to-top,
 *   contact details, links + social icons.
 * - The shared fragment (/footer) holds the site-wide bottom bar (links + copyright).
 * The agency is taken from the `agency-footer` page metadata, otherwise from the
 * first known agency folder in the page path.
 */

const AGENCIES = ['okdhs', 'ohca', 'health'];

/**
 * Turns fetched fragment HTML into its top-level sections, resolving relative
 * image URLs against the fragment's own URL.
 * @param {string} html fragment HTML
 * @param {string} url URL the fragment was fetched from
 * @returns {Element[]}
 */
function toSections(html, url) {
  const wrapper = document.createElement('div');
  wrapper.innerHTML = html;
  const base = new URL(url, window.location.href);
  wrapper.querySelectorAll('img[src]').forEach((img) => {
    img.src = new URL(img.getAttribute('src'), base).href;
    img.loading = 'lazy';
  });
  // published fragments wrap images in <picture>: resolve each <source> too
  wrapper.querySelectorAll('source[srcset]').forEach((source) => {
    source.srcset = source.getAttribute('srcset').split(',').map((candidate) => {
      const [src, ...descriptors] = candidate.trim().split(/\s+/);
      return [new URL(src, base).href, ...descriptors].join(' ');
    }).join(', ');
  });
  return [...wrapper.children].filter((child) => child.tagName === 'DIV');
}

/**
 * Loads the shared site-wide footer fragment.
 * Metadata-independent: /content first (local preview), then root (DA/EDS).
 * @returns {Promise<Element[]>}
 */
async function loadSharedFooter() {
  try {
    let resp = await fetch('/content/footer.plain.html');
    if (!resp.ok) resp = await fetch('/footer.plain.html');
    if (!resp.ok) return [];
    return toSections(await resp.text(), resp.url);
  } catch {
    return [];
  }
}

/** @returns {string|null} agency footer path, e.g. "/okdhs/footer" */
/** @returns {string|null} agency name from an agency footer path */
const agencyFromPath = (path) => (path ? path.split('/').filter(Boolean).find((s) => AGENCIES.includes(s)) || null : null);

function getAgencyFooterPath() {
  const meta = getMetadata('agency-footer');
  if (meta) {
    try {
      return new URL(meta, window.location).pathname.replace(/\.plain\.html$|\.html$/, '');
    } catch {
      /* fall through to path detection */
    }
  }
  const segments = window.location.pathname.split('/').map((s) => s.replace(/\.html$/, ''));
  const agency = segments.find((s) => AGENCIES.includes(s));
  return agency ? `/${agency}/footer` : null;
}

/**
 * Loads the agency footer fragment, trying the local preview location first.
 * @param {string} path fragment path without extension
 * @returns {Promise<Element[]>}
 */
async function loadAgencyFooter(path) {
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

function el(tag, className, children = []) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  node.append(...children);
  return node;
}

/** Links whose only content is an image (social icons, logos). */
const isImageLink = (a) => !!a.querySelector('img') && !a.textContent.trim();

/**
 * In the brand row, the image-only link is the logo and any text link is the
 * back-to-top control. Its target is not relied on: authored as "#", Document
 * Authoring may deliver it as "/".
 */
const isBackToTop = (a) => !isImageLink(a);

/**
 * Builds the agency band: first section = brand row (logo, linked or not, + back to top),
 * second = contact details, the rest = links (text lists and icon lists).
 * Text-only sections before the first list (e.g. a newsletter call to action) lead
 * the links column; text-only sections after the lists are fine print.
 * A link authored bold is a button.
 * @param {Element[]} sections
 */
function buildAgencyFooter(sections) {
  const [brandSection, contactSection, ...linkSections] = sections;
  const top = el('div', 'agency-footer-top');
  if (brandSection) {
    brandSection.querySelectorAll('a').forEach((a) => {
      if (isBackToTop(a)) {
        a.classList.add('agency-footer-back-to-top');
        a.querySelectorAll('img').forEach((img) => { img.alt = ''; });
        a.addEventListener('click', (e) => {
          e.preventDefault();
          window.scrollTo({ top: 0, behavior: 'smooth' });
          document.querySelector('header a[href], header button')?.focus({ preventScroll: true });
        });
        top.append(a);
      } else if (isImageLink(a)) {
        top.prepend(el('div', 'agency-footer-brand', [a]));
      }
    });
    // an unlinked logo (e.g. an accreditation seal)
    const image = !top.querySelector('.agency-footer-brand')
      && (brandSection.querySelector('picture') || brandSection.querySelector('img'));
    if (image) top.prepend(el('div', 'agency-footer-brand', [image]));
  }

  const contact = el('div', 'agency-footer-contact');
  if (contactSection) contact.append(...contactSection.childNodes);

  const links = el('div', 'agency-footer-links-column');
  const captions = [];
  let seenList = false;
  linkSections.forEach((section) => {
    // a section without lists leads the links column (before the lists)
    // or is fine print shown under the columns (after them)
    if (!section.querySelector(':scope > ul')) {
      if (!section.textContent.trim()) return;
      if (seenList) captions.push(el('div', 'agency-footer-caption', [...section.childNodes]));
      else links.append(el('div', 'agency-footer-lead', [...section.childNodes]));
      return;
    }
    seenList = true;
    section.querySelectorAll(':scope > ul').forEach((ul) => {
      const anchors = [...ul.querySelectorAll('a')];
      const iconList = anchors.length && anchors.every(isImageLink);
      ul.className = iconList ? 'agency-footer-social' : 'agency-footer-links';
      if (iconList) {
        anchors.forEach((a) => {
          const img = a.querySelector('img');
          a.setAttribute('aria-label', img?.alt || a.href);
          a.target = '_blank';
          a.rel = 'noopener';
        });
      }
      links.append(ul);
    });
  });

  [top, contact, links].forEach((part) => {
    part.querySelectorAll('strong > a:only-child, b > a:only-child').forEach((a) => a.classList.add('agency-footer-button'));
  });

  const middle = el('div', 'agency-footer-middle', [contact, links]);
  return el('div', 'agency-footer', [el('div', 'agency-footer-inner', [top, middle, ...captions])]);
}

/**
 * Builds the shared bottom bar: lists become the link row, paragraphs the copyright.
 * @param {Element[]} sections
 */
function buildGlobalFooter(sections) {
  const inner = el('div', 'global-footer-inner');
  sections.forEach((section) => {
    section.querySelectorAll(':scope > ul').forEach((ul) => {
      ul.className = 'global-footer-links';
      inner.append(ul);
    });
    section.querySelectorAll(':scope > p').forEach((p) => {
      p.className = 'global-footer-copyright';
      inner.append(p);
    });
  });
  return el('div', 'global-footer', [inner]);
}

/**
 * loads and decorates the footer
 * @param {Element} block The footer block element
 */
export default async function decorate(block) {
  const agencyPath = getAgencyFooterPath();
  const [agency, shared] = await Promise.all([
    loadAgencyFooter(agencyPath),
    loadSharedFooter(),
  ]);

  block.textContent = '';
  const wrapper = el('div', 'footer-wrapper');
  if (agency.length) {
    const band = buildAgencyFooter(agency);
    const name = agencyFromPath(agencyPath);
    if (name) band.dataset.agency = name;
    wrapper.append(band);
  }
  if (shared.length) wrapper.append(buildGlobalFooter(shared));
  block.append(wrapper);
}
