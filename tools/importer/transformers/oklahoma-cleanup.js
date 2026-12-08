/* eslint-disable */
/* global WebImporter */

/**
 * Cleanup transformer for oklahoma.gov agency pages (OKDHS home).
 * Removes non-authorable chrome (global/agency header and footer, skip link,
 * spacers, style-only embeds, hidden duplicate titles, tracking pixels) and
 * converts pseudo-headings (h6 / need-help h4) to paragraphs.
 * All selectors come from migration-work/cleaned.html.
 */

// Elements handled by block parsers; pseudo-heading conversion skips these.
const BLOCK_SCOPES = [
  '#container-4b8910677e',
  '.oc-overlap',
  '.cmp-carousel',
  '.cmp-embed',
].join(', ');

// Iframe-less embeds that hold authored content (Health search hero: desktop + phone h1).
// Only present on the Health page, so OKDHS/OHCA output is unchanged.
const KEEP_EMBED_SCOPES = '#container-d8762f2899';

function removeAll(root, selector) {
  let nodes = [];
  try {
    nodes = [...root.querySelectorAll(selector)];
  } catch (e) {
    return;
  }
  nodes.forEach((n) => n.remove());
}

function headingToParagraph(document, heading, bold) {
  const p = document.createElement('p');
  const hasInlineBold = heading.querySelector('strong, b');
  if (bold && !hasInlineBold) {
    const strong = document.createElement('strong');
    strong.innerHTML = heading.innerHTML.trim();
    p.append(strong);
  } else {
    p.innerHTML = heading.innerHTML.trim();
  }
  heading.replaceWith(p);
}

export default function transform(hookName, element, payload) {
  const document = (payload && payload.document) || element.ownerDocument;
  const root = element;

  if (hookName === 'beforeTransform') {
    // Site-wide "State Agencies" bar and OKDHS agency header (-> nav fragment)
    removeAll(root, 'header.cmp-global-header');
    removeAll(root, '.cmp-agency-header-wrapper');

    // OKDHS agency footer: remove its wrapping grid item (-> footer fragment)
    const agencyFooter = root.querySelector('#cmp-agency-footer');
    if (agencyFooter) {
      const parent = agencyFooter.parentElement;
      if (parent && parent !== root && parent.tagName !== 'MAIN' && parent.tagName !== 'BODY'
        && parent.children.length === 1) {
        parent.remove();
      } else {
        agencyFooter.remove();
      }
    }

    // Grey Oklahoma.gov global footer
    removeAll(root, 'footer.cmp-global-footer');

    // Skip link, empty last-modified slot, hidden SVG sprite image
    removeAll(root, '.cmp-page__skiptomaincontent');
    removeAll(root, '.lastModifiedDate');
    removeAll(root, 'body > img[src^="data:image/svg+xml"]');

    // Style-only embeds (no iframe); keep the YouTube embed for embed-video.
    // Embeds inside KEEP_EMBED_SCOPES carry authored content (Health hero h1s) and are kept.
    [...root.querySelectorAll('.embed')].forEach((embed) => {
      if (embed.closest(KEEP_EMBED_SCOPES)) return;
      if (!embed.querySelector('iframe')) embed.remove();
    });

    // Hidden duplicate white title at page end (and its grid item)
    const dupTitle = root.querySelector('#title-f265b4cd9d');
    if (dupTitle) {
      const item = dupTitle.closest('.title');
      (item || dupTitle).remove();
    }

    // Decorative spacers
    removeAll(root, '.cmp-spacer');

    // Analytics / tracking pixels and iframes
    removeAll(root, 'iframe[src*="demdex.net"], img[src*="demdex.net"]');
    removeAll(root, '[src*="swebmetrics.oklahoma.gov"]');

    // Pseudo-headings: h6 captions (s2, s3, s6) render bold; need-help h4 is plain
    [...root.querySelectorAll('h6')].forEach((h) => {
      if (!h.closest(BLOCK_SCOPES)) headingToParagraph(document, h, true);
    });
    [...root.querySelectorAll('#container-82f2df324f h4')].forEach((h) => {
      if (!h.closest(BLOCK_SCOPES)) headingToParagraph(document, h, false);
    });

    // CTA buttons: EDS only turns a link into a button when it is authored bold
    // (primary) or italic (secondary). Map the source button styles:
    //   .button--theme-color (solid blue)  -> <strong> -> primary
    //   .button--plain (white)             -> <em>     -> secondary
    //   .button--plain-link ("Need help?") -> left as a plain link
    [...root.querySelectorAll('.button a.cmp-button')].forEach((a) => {
      if (a.closest(BLOCK_SCOPES) || a.closest('strong, em, b, i')) return;
      const wrap = a.closest('.button');
      if (!wrap) return;
      let tag = null;
      if (wrap.classList.contains('button--theme-color')) tag = 'strong';
      else if (wrap.classList.contains('button--plain')) tag = 'em';
      if (!tag) return;
      const fmt = document.createElement(tag);
      a.replaceWith(fmt);
      fmt.append(a);
    });
  }

  if (hookName === 'afterTransform') {
    // Final non-authorable leftovers (HTML comments are intentionally kept)
    removeAll(root, 'script, style, noscript, link, iframe[src*="demdex.net"]');
    [...root.querySelectorAll('[data-track], [data-analytics], [onclick]')].forEach((el) => {
      el.removeAttribute('data-track');
      el.removeAttribute('data-analytics');
      el.removeAttribute('onclick');
    });
  }
}
