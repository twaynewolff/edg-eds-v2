import { readBlockConfig, toCamelCase, toClassName } from '../../scripts/aem.js';

/**
 * Applies a section's Section Metadata to the section itself:
 * - `style` (comma separated) becomes section classes, e.g. "blue, centered"
 * - any other key becomes a data attribute on the section
 * The metadata block is then removed from the rendered page.
 * @param {Element} block The section-metadata block element
 */
export default function decorate(block) {
  const section = block.closest('.section');
  const config = readBlockConfig(block);

  if (section) {
    Object.entries(config).forEach(([key, value]) => {
      if (!key || value === undefined || value === null) return;
      const text = Array.isArray(value) ? value.join(',') : String(value);
      if (key === 'style') {
        text.split(',')
          .map((style) => toClassName(style.trim()))
          .filter(Boolean)
          .forEach((style) => section.classList.add(style));
      } else {
        section.dataset[toCamelCase(key)] = text;
      }
    });
  }

  const wrapper = block.parentElement;
  block.remove();
  if (wrapper && wrapper.classList.contains('section-metadata-wrapper') && !wrapper.children.length) {
    wrapper.remove();
  }
}
