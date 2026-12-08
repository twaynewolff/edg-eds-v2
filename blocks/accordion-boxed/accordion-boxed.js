/*
 * Accordion (boxed) block.
 * Each row: question | answer. Rendered as native <details>/<summary> items,
 * so it works with keyboard and assistive tech without extra scripting.
 * Several items can be open at once, like the source.
 */
const INLINE = /^(A|ABBR|B|BR|CODE|EM|I|IMG|PICTURE|SPAN|STRONG|SUB|SUP|U)$/;

export default function decorate(block) {
  const items = [];

  [...block.children].forEach((row) => {
    const cells = [...row.children].filter((c) => c.textContent.trim() || c.querySelector('picture, img'));
    if (!cells.length) return;
    const [labelCell, ...bodyCells] = cells;

    const details = document.createElement('details');
    details.className = 'accordion-boxed-item';

    const summary = document.createElement('summary');
    summary.className = 'accordion-boxed-item-label';
    const title = document.createElement('span');
    title.className = 'accordion-boxed-item-title';
    // unwrap a single paragraph/heading so the summary holds inline content only
    const only = labelCell.children.length === 1 ? labelCell.firstElementChild : null;
    const source = only && /^(P|H[1-6])$/.test(only.tagName) ? only : labelCell;
    title.append(...source.childNodes);
    // decorateButtons may have turned a bold question into a button
    title.querySelectorAll('a.button').forEach((a) => a.classList.remove('button', 'primary', 'secondary', 'accent'));
    summary.append(title);

    const body = document.createElement('div');
    body.className = 'accordion-boxed-item-body';
    bodyCells.forEach((c) => {
      // an answer authored as bare text gets a paragraph, like multi-paragraph answers
      const inlineOnly = [...c.children].every((el) => INLINE.test(el.tagName));
      if (inlineOnly) {
        const p = document.createElement('p');
        p.append(...c.childNodes);
        body.append(p);
      } else {
        body.append(...c.childNodes);
      }
    });

    details.append(summary, body);
    items.push(details);
  });

  block.replaceChildren(...items);
}
