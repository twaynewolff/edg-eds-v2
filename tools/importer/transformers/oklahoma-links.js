/* eslint-disable */
/* global WebImporter */

/**
 * Link rule for oklahoma.gov agency pages (reusable: OKDHS, OHCA, Health, ...).
 * afterTransform only, so it also covers links that parsers wrote into blocks.
 *
 * Every <a href> that is site-relative ("/...") or absolute on oklahoma.gov /
 * www.oklahoma.gov either
 *  - points to a page that exists in this workspace (WORKSPACE_PAGES, matched
 *    with or without .html / trailing slash) as a relative path without .html, or
 *  - becomes an absolute live URL https://oklahoma.gov<path>.html
 *    (.html added only when the last segment has no extension; query/hash kept;
 *    "/" -> https://oklahoma.gov/).
 * Author paths /content/sok-wcm/en/<path> are first mapped to the public /<path>.
 * /content/dam/... assets -> https://oklahoma.gov/content/dam/... (no .html).
 * Other hosts, mailto:, tel:, javascript: and #anchors are left untouched.
 */

// Pages that exist in this workspace (relative links are kept for these)
const WORKSPACE_PAGES = ['/okdhs', '/ohca', '/health'];
const LIVE_ORIGIN = 'https://oklahoma.gov';
const OK_HOSTS = ['oklahoma.gov', 'www.oklahoma.gov'];
const AUTHOR_PREFIX = /^\/content\/sok-wcm\/en(?=\/|$|\.html$)/i;

function splitPath(path) {
  // [pathname, suffix (query + hash)]
  const m = path.match(/^([^?#]*)(.*)$/);
  return [m[1], m[2]];
}

function toPublicPath(pathname) {
  if (!AUTHOR_PREFIX.test(pathname)) return pathname;
  const p = pathname.replace(AUTHOR_PREFIX, '');
  if (p === '' || p === '.html') return '/';
  return p;
}

function workspacePage(pathname) {
  const p = pathname.replace(/\/+$/, '').replace(/\.html$/i, '');
  return WORKSPACE_PAGES.find((w) => w.toLowerCase() === p.toLowerCase()) || null;
}

function toLivePath(pathname) {
  if (pathname === '' || pathname === '/') return '/';
  if (/^\/content\/dam\//i.test(pathname)) return pathname;
  let p = pathname.replace(/\/+$/, '');
  if (p === '') return '/';
  const last = p.split('/').pop();
  if (!last.includes('.')) p += '.html';
  return p;
}

function resolvePath(rawPath) {
  const [pathname, suffix] = splitPath(rawPath);
  const publicPath = toPublicPath(pathname || '/');
  const ws = workspacePage(publicPath);
  if (ws) return ws + suffix;
  return `${LIVE_ORIGIN}${toLivePath(publicPath)}${suffix}`;
}

export function rewriteHref(href) {
  if (!href) return null;
  const raw = href.trim();
  if (!raw || raw.startsWith('#') || /^(mailto|tel|javascript):/i.test(raw)) return null;

  // site-relative
  if (raw.startsWith('/') && !raw.startsWith('//')) return resolvePath(raw);

  // absolute (or protocol-relative) on oklahoma.gov
  const abs = raw.match(/^((?:https?:)?\/\/)([^/?#]+)(.*)$/i);
  if (!abs) return null;
  const [, , host, rest] = abs;
  if (!OK_HOSTS.includes(host.toLowerCase().replace(/:\d+$/, ''))) return null;
  return resolvePath(rest.startsWith('/') ? rest : `/${rest}`);
}

export default function transform(hookName, element, payload) {
  if (hookName !== 'afterTransform') return;
  [...element.querySelectorAll('a[href]')].forEach((a) => {
    const href = a.getAttribute('href');
    const next = rewriteHref(href);
    if (next && next !== href) a.setAttribute('href', next);
  });
}
