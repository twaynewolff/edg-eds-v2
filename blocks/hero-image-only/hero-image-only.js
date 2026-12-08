/**
 * Hero (image only) block.
 * Row 1: background image. Row 2 (optional): title / subheading / CTA.
 * Authors may omit the text row or leave it empty; the block then renders
 * as a pure image banner.
 * @param {Element} block
 */
export default function decorate(block) {
  const picture = block.querySelector('picture');

  const media = document.createElement('div');
  media.className = 'hero-image-only-media';
  if (picture) {
    const img = picture.querySelector('img');
    if (img) {
      img.loading = 'eager';
      img.fetchPriority = 'high';
      if (!img.hasAttribute('alt')) img.alt = '';
    }
    media.append(picture);
  }

  const content = document.createElement('div');
  content.className = 'hero-image-only-content';
  [...block.querySelectorAll(':scope > div > div')].forEach((cell) => {
    // move any meaningful children (headings, text, links) into the content area
    [...cell.children].forEach((child) => {
      if (child.querySelector('picture') && !child.textContent.trim()) return;
      if (child.textContent.trim() || child.querySelector('a')) content.append(child);
    });
  });

  block.replaceChildren(media);
  if (content.children.length) {
    block.append(content);
  } else {
    block.classList.add('hero-image-only-empty');
  }
}
