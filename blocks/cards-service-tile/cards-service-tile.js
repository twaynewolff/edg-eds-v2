import { createOptimizedPicture } from '../../scripts/aem.js';

/**
 * Cards (service tile) block.
 * Each row is one tile. Typical tile: one cell with heading, blurb and link.
 * An optional image cell is tolerated so authors can add one later.
 * @param {Element} block
 */
export default function decorate(block) {
  const ul = document.createElement('ul');

  [...block.children].forEach((row) => {
    const li = document.createElement('li');
    li.className = 'cards-service-tile-card';
    while (row.firstElementChild) li.append(row.firstElementChild);

    [...li.children].forEach((div) => {
      if (div.children.length === 1 && div.querySelector('picture')) {
        div.className = 'cards-service-tile-card-image';
      } else {
        div.className = 'cards-service-tile-card-body';
      }
    });

    // drop fully empty cells authors may leave behind
    [...li.children].forEach((div) => {
      if (!div.textContent.trim() && !div.querySelector('picture, img')) div.remove();
    });
    if (!li.children.length) return;

    // the last link in the body is the tile CTA; it sits at the bottom of the tile
    const body = li.querySelector('.cards-service-tile-card-body');
    if (body) {
      const links = body.querySelectorAll('a');
      const cta = links[links.length - 1];
      if (cta) {
        const holder = cta.closest('p') || cta;
        holder.classList.add('cards-service-tile-card-cta');
        cta.classList.remove('button');
        if (holder.classList.contains('button-container')) holder.classList.remove('button-container');
      }
    }

    ul.append(li);
  });

  ul.querySelectorAll('picture > img').forEach((img) => {
    const url = new URL(img.src, window.location.href);
    if (url.origin !== window.location.origin || /\.svg$/i.test(url.pathname)) return;
    img.closest('picture').replaceWith(createOptimizedPicture(img.src, img.alt, false, [{ width: '750' }]));
  });

  block.replaceChildren(ul);
}
