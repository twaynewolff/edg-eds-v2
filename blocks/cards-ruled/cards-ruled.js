/**
 * Cards (ruled) block.
 * Text-only items: each row is one item with a heading and paragraph(s).
 * The first heading in an item gets a rule under it via CSS.
 * @param {Element} block
 */
export default function decorate(block) {
  const ul = document.createElement('ul');

  [...block.children].forEach((row) => {
    const li = document.createElement('li');
    li.className = 'cards-ruled-card';

    // merge all non-empty cells into one body so extra cells do not break the layout
    const body = document.createElement('div');
    body.className = 'cards-ruled-card-body';
    [...row.children].forEach((cell) => {
      if (!cell.textContent.trim() && !cell.querySelector('picture, img')) return;
      while (cell.firstChild) body.append(cell.firstChild);
    });
    if (!body.childNodes.length) return;

    const heading = body.querySelector('h1, h2, h3, h4, h5, h6');
    if (heading) heading.classList.add('cards-ruled-card-title');

    li.append(body);
    ul.append(li);
  });

  block.replaceChildren(ul);
}
