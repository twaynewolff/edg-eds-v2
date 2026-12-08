/* eslint-disable */
/* global WebImporter */

/**
 * Section transformer driven by payload.template.sections.
 *
 * beforeTransform: insert a marked <hr> before every section element (reverse
 * order, while parser targets still exist). Every <hr> carries a temporary
 * data-excat-section-id so afterTransform can locate section boundaries even
 * when sections are nested (s4 #container-82f2df324f sits inside
 * s3 #container-727a140602) or have no wrapper (s7 starts at #title-6af8ef2c22
 * and runs through the following embed and #text-68727039de up to the next
 * section break).
 *
 * afterTransform: for each styled section, insert a Section Metadata block at
 * the end of the section, i.e. right before the next section's <hr> (or after
 * the last section's element). Then strip markers and drop the first section's
 * temporary <hr> so it does not open an empty section.
 */

const MARKER = 'data-excat-section-id';

function findSectionElement(root, section) {
  const selectors = Array.isArray(section.selector) ? section.selector : [section.selector];
  for (const sel of selectors) {
    if (!sel) continue;
    try {
      const el = root.querySelector(sel);
      if (el) return el;
    } catch (e) {
      // invalid selector: try next
    }
  }
  return null;
}

function findMarker(root, section) {
  if (!section || !section.id) return null;
  return root.querySelector(`hr[${MARKER}="${section.id}"]`);
}

export default function transform(hookName, element, payload) {
  const template = payload && payload.template;
  const sections = (template && Array.isArray(template.sections)) ? template.sections : [];
  if (sections.length < 2) return;
  const document = (payload && payload.document) || element.ownerDocument;

  if (hookName === 'beforeTransform') {
    for (let i = sections.length - 1; i >= 0; i -= 1) {
      const section = sections[i];
      const el = findSectionElement(element, section);
      if (!el || !el.parentNode || findMarker(element, section)) continue;
      const hr = document.createElement('hr');
      hr.setAttribute(MARKER, section.id);
      el.parentNode.insertBefore(hr, el);
    }
  }

  if (hookName === 'afterTransform') {
    for (let i = sections.length - 1; i >= 0; i -= 1) {
      const section = sections[i];
      if (!section.style) continue;

      const ownMarker = findMarker(element, section);
      let nextMarker = null;
      for (let j = i + 1; j < sections.length && !nextMarker; j += 1) {
        nextMarker = findMarker(element, sections[j]);
      }

      const metadata = WebImporter.Blocks.createBlock(document, {
        name: 'Section Metadata',
        cells: { style: section.style },
      });

      if (nextMarker && nextMarker.parentNode) {
        nextMarker.parentNode.insertBefore(metadata, nextMarker);
      } else {
        const el = findSectionElement(element, section);
        if (el && el.parentNode) {
          el.after(metadata);
        } else if (ownMarker && ownMarker.parentNode) {
          ownMarker.after(metadata);
        } else {
          continue; // section not on this page: no metadata
        }
      }
    }

    // Drop the first present section's break so it does not open an empty section
    const markers = [...element.querySelectorAll(`hr[${MARKER}]`)];
    if (markers.length) {
      const firstId = sections.map((s) => s.id).find((id) => markers.some((m) => m.getAttribute(MARKER) === id));
      markers.forEach((m) => {
        if (m.getAttribute(MARKER) === firstId) m.remove();
        else m.removeAttribute(MARKER);
      });
    }
  }
}
