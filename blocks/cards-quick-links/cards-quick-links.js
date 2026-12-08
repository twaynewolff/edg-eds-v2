import { createOptimizedPicture, decorateIcons } from '../../scripts/aem.js';

/**
 * Turns raw `:icon-name:` text tokens into icon spans. The publishing pipeline
 * normally does this; a fragment served as-is (e.g. local preview) still has
 * the plain-text tokens.
 * @param {Element} root
 */
function convertIconTokens(root) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walker.nextNode()) {
    if (/:[a-z0-9-]+:/.test(walker.currentNode.nodeValue)) nodes.push(walker.currentNode);
  }
  nodes.forEach((node) => {
    const frag = document.createDocumentFragment();
    node.nodeValue.split(/(:[a-z0-9-]+:)/).forEach((part) => {
      const m = part.match(/^:([a-z0-9-]+):$/);
      if (m) {
        const span = document.createElement('span');
        span.className = `icon icon-${m[1]}`;
        frag.append(span);
      } else if (part.trim()) {
        frag.append(document.createTextNode(part));
      }
    });
    node.replaceWith(frag);
  });
}

/**
 * Cards (quick links) block.
 * Each row is one card: an optional icon cell (an icon token such as :user:,
 * or an image) and a text cell with a heading, a list of links and an
 * optional bold/italic CTA link that becomes the bottom button.
 * @param {Element} block
 */
export default function decorate(block) {
  convertIconTokens(block);
  const ul = document.createElement('ul');

  [...block.children].forEach((row) => {
    const li = document.createElement('li');
    li.className = 'cards-quick-links-card';
    while (row.firstElementChild) li.append(row.firstElementChild);

    // drop fully empty cells authors may leave behind
    [...li.children].forEach((div) => {
      if (!div.textContent.trim() && !div.querySelector('picture, img, .icon')) div.remove();
    });
    if (!li.children.length) return;

    [...li.children].forEach((div) => {
      const media = div.querySelector('.icon, picture, img');
      if (media && !div.textContent.trim() && !div.querySelector('a, h1, h2, h3, h4, h5, h6')) {
        div.className = 'cards-quick-links-card-icon';
      } else {
        div.className = 'cards-quick-links-card-body';
      }
    });

    // keep the icon above the body even if authored in a second cell
    const icon = li.querySelector('.cards-quick-links-card-icon');
    if (icon && icon !== li.firstElementChild) li.prepend(icon);

    const body = li.querySelector('.cards-quick-links-card-body');
    if (body) {
      // CTA: the last authored button (bold/italic link)
      const buttons = body.querySelectorAll('a.button, strong a, em a');
      const cta = buttons[buttons.length - 1];
      if (cta) {
        const holder = cta.closest('p') || cta;
        holder.classList.add('cards-quick-links-card-cta');
        // a leading icon token in the CTA paragraph moves inside the button
        if (holder !== cta) {
          holder.querySelectorAll('.icon').forEach((span) => {
            if (!cta.contains(span)) cta.prepend(span);
          });
        }
      }

      // remaining link paragraphs / lists form the stacked link list
      [...body.children].forEach((el) => {
        if (el.classList.contains('cards-quick-links-card-cta')) return;
        if (el.matches('ul, ol') || (el.matches('p') && el.querySelector('a'))) {
          el.classList.add('cards-quick-links-card-link');
        }
      });
    }

    ul.append(li);
  });

  ul.querySelectorAll('picture > img').forEach((img) => {
    const url = new URL(img.src, window.location.href);
    if (url.origin !== window.location.origin || /\.svg$/i.test(url.pathname)) return;
    img.closest('picture').replaceWith(createOptimizedPicture(img.src, img.alt, false, [{ width: '750' }]));
  });

  block.replaceChildren(ul);
  decorateIcons(block);
}
