/* eslint-disable */
/* global WebImporter */

/**
 * OHCA home (https://oklahoma.gov/ohca.html) content transformer.
 * Runs alongside oklahoma-cleanup.js and oklahoma-sections.js.
 * All selectors come from migration-work/cleaned.html.
 *
 * beforeTransform
 *  - removes hidden / mobile-only duplicates and floating widgets
 *  - s6 "Things to know": one h2, one merged list, one "See More Updates" link
 *  - s7 partner logos: one paragraph of (linked) logo images
 *  - empties the decorative separator but keeps #separator-d43284cb37 (s7 selector)
 * afterTransform
 *  - link rule: oklahoma.gov links point to a workspace page or the live site
 */

// Pages that exist in this workspace (relative links are kept for these)
const WORKSPACE_PAGES = ['/okdhs', '/ohca'];
const LIVE_ORIGIN = 'https://oklahoma.gov';
const OK_HOSTS = ['oklahoma.gov', 'www.oklahoma.gov'];

const LOGO_IDS = [
  'image-b32c3799cc',
  'image-b1d8c454c4',
  'image-3689acdf74',
  'image-60f8f2839d',
  'image-1bbf97c4b5',
  'image-ce481a9c4b',
];

function removeAll(root, selector) {
  let nodes = [];
  try {
    nodes = [...root.querySelectorAll(selector)];
  } catch (e) {
    return;
  }
  nodes.forEach((n) => n.remove());
}

// Remove an AEM component together with its grid-item wrapper
function removeComponent(el, wrapperClass) {
  if (!el) return;
  const wrap = wrapperClass ? el.closest(`.${wrapperClass}`) : null;
  (wrap && wrap.children.length === 1 ? wrap : el).remove();
}

function byId(root, id) {
  return root.querySelector(`#${id}`);
}

/* ---------- link rule ---------- */

function splitPath(path) {
  // returns [pathname, suffix(query+hash)]
  const m = path.match(/^([^?#]*)(.*)$/);
  return [m[1], m[2]];
}

function workspacePage(pathname) {
  const p = pathname.replace(/\.html$/i, '').replace(/\/+$/, '');
  return WORKSPACE_PAGES.find((w) => w.toLowerCase() === p.toLowerCase()) || null;
}

function toLivePath(pathname) {
  if (pathname === '' || pathname === '/') return '/';
  if (pathname.startsWith('/content/dam/')) return pathname;
  let p = pathname.replace(/\/+$/, '');
  const last = p.split('/').pop();
  if (!last.includes('.')) p += '.html';
  return p;
}

function rewriteHref(href) {
  if (!href) return null;
  const raw = href.trim();
  if (!raw || raw.startsWith('#') || /^(mailto|tel|javascript):/i.test(raw)) return null;

  // site-relative
  if (raw.startsWith('/') && !raw.startsWith('//')) {
    const [pathname, suffix] = splitPath(raw);
    const ws = workspacePage(pathname);
    if (ws) return ws + suffix;
    return `${LIVE_ORIGIN}${toLivePath(pathname)}${suffix}`;
  }

  // absolute (or protocol-relative) on oklahoma.gov
  const abs = raw.match(/^((?:https?:)?\/\/)([^/?#]+)(.*)$/i);
  if (!abs) return null;
  const [, scheme, host, rest] = abs;
  if (!OK_HOSTS.includes(host.toLowerCase())) return null;
  const [pathname, suffix] = splitPath(rest);
  const ws = workspacePage(pathname);
  if (ws) return ws + suffix;
  const proto = scheme === '//' ? 'https://' : scheme;
  return `${proto}${host}${toLivePath(pathname)}${suffix}`;
}

/* ---------- transform ---------- */

export default function transform(hookName, element, payload) {
  const document = (payload && payload.document) || element.ownerDocument;
  const root = element;

  if (hookName === 'beforeTransform') {
    // Hidden legacy layout block at the top of <main>
    removeAll(root, '#main > div.sok-container-fluid');

    // Quick links (s4): hidden mobile-only image-tile duplicates next to each .card--plain
    [...root.querySelectorAll('.card.card--plain')].forEach((plain) => {
      const grid = plain.parentElement;
      if (!grid) return;
      [...grid.children].forEach((sib) => {
        if (sib.classList.contains('card') && !sib.classList.contains('card--plain')) sib.remove();
      });
    });

    // Mobile-only banners (hidden on desktop)
    removeComponent(byId(root, 'image-94111e4869'), 'image');
    removeComponent(byId(root, 'image-22c054bd54'), 'image');

    // SoonerGuide chat launcher, Qualtrics feedback side tab
    removeAll(root, '#custom-greeting-bubble, df-messenger, #ZN_BPr8bwxhQSyqAgh, .QSIFeedbackButton');

    // Agency alert belongs to the nav fragment
    const alert = byId(root, 'agency-alert');
    if (alert && !alert.closest('header, .cmp-agency-header-wrapper')) alert.remove();

    // s6 heading: <h4><b><span>Things to know</span></b><br></h4> -> <h2>Things to know</h2>
    const headingText = byId(root, 'text-1c9c3256db');
    if (headingText) {
      const h4 = headingText.querySelector('h4');
      if (h4) {
        const h2 = document.createElement('h2');
        h2.textContent = h4.textContent.replace(/\s+/g, ' ').trim() || 'Things to know';
        h4.replaceWith(h2);
      }
    }

    // s6 list: merge the two layout-split lists into one (source order)
    const listA = byId(root, 'text-15b4415307');
    const listB = byId(root, 'text-99d64d5e2d');
    const ulA = listA && listA.querySelector('ul');
    const ulB = listB && listB.querySelector('ul');
    if (ulA && ulB) {
      [...ulB.children].forEach((li) => ulA.append(li));
      removeComponent(listB, 'text');
    }

    // s6 "See More Updates": plain paragraph link
    const more = byId(root, 'button-c71d56dd3f');
    if (more) {
      const a = document.createElement('a');
      a.href = more.getAttribute('href');
      const label = more.querySelector('.cmp-button__text');
      a.textContent = (label || more).textContent.replace(/\s+/g, ' ').trim();
      const p = document.createElement('p');
      p.append(a);
      more.replaceWith(p);
    }

    // s7 decorative separator: drop the rule, keep the element (s7 section selector)
    const sep = byId(root, 'separator-d43284cb37');
    if (sep) sep.querySelectorAll('hr').forEach((hr) => hr.remove());

    // s7 partner logos: one paragraph, source order, links kept where present
    const logos = LOGO_IDS.map((id) => byId(root, id)).filter(Boolean);
    if (logos.length) {
      const p = document.createElement('p');
      logos.forEach((logo) => {
        const img = logo.querySelector('img');
        if (!img) return;
        const link = img.closest('a');
        if (link && logo.contains(link)) {
          const a = document.createElement('a');
          a.href = link.getAttribute('href');
          a.append(img);
          p.append(a);
        } else {
          p.append(img);
        }
      });
      const first = logos[0].closest('.image') || logos[0];
      first.before(p);
      logos.forEach((logo) => removeComponent(logo, 'image'));
    }
  }

  if (hookName === 'afterTransform') {
    [...root.querySelectorAll('a[href]')].forEach((a) => {
      const next = rewriteHref(a.getAttribute('href'));
      if (next && next !== a.getAttribute('href')) a.setAttribute('href', next);
    });
  }
}
