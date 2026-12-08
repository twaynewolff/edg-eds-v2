/* eslint-disable */
/* global WebImporter */

/**
 * Oklahoma State Department of Health home (https://oklahoma.gov/health.html)
 * content transformer. Runs after oklahoma-cleanup.js and alongside
 * oklahoma-sections.js / oklahoma-links.js. Selectors come from
 * migration-work/cleaned.html; URLs from migration-work/authoring-analysis.json.
 *
 * beforeTransform (all section selectors of health-home are kept in place)
 *  - removes hidden / phone-only duplicates, the hidden Viral View Snapshot,
 *    the style-only trailing embed, GovDelivery popup and chat/feedback widgets
 *  - hero (#container-d8762f2899 + #container-315d1319b5) is left to hero-search
 *  - s3 county finder: dropdown widget -> h2 + primary button link to the county map
 *  - s5 Seasonal Respiratory Illnesses: Power BI iframe -> "Viral View" primary button
 *  - s4 "I am a..." label moved out of the tabs component as an <h2>
 *  - s6 "Contact Us" (.button--colored) -> primary button
 */

const COUNTY_MAP_URL = 'https://oklahoma.gov/health/locations/countymap.html';
// Exact href of the source "Viral View" button / Power BI iframe (authoring-analysis.json)
const VIRAL_VIEW_URL = 'https://app.powerbigov.us/view?r=eyJrIjoiY2I0M2MwMDgtNDk2NS00NjhhLWIyZDItMDc0YWJlMGVmMjc3IiwidCI6IjlhMzA3ODY0LTNlOTgtNGYwOC1iOTBhLTcyOGI2MmNmMzJjNSJ9&pageName=1d1d354da0607a0e4447%22';

function removeAll(root, selector) {
  let nodes = [];
  try {
    nodes = [...root.querySelectorAll(selector)];
  } catch (e) {
    return;
  }
  nodes.forEach((n) => n.remove());
}

function byId(root, id) {
  return root.querySelector(`#${id}`);
}

// Remove an AEM component together with its grid-item wrapper
function removeComponent(el, wrapperClass) {
  if (!el) return;
  const wrap = wrapperClass ? el.closest(`.${wrapperClass}`) : null;
  (wrap && wrap.children.length === 1 ? wrap : el).remove();
}

function textOf(el) {
  return (el ? el.textContent : '').replace(/\s+/g, ' ').trim();
}

function buttonParagraph(document, href, label, tag) {
  const a = document.createElement('a');
  a.href = href;
  a.textContent = label;
  const p = document.createElement('p');
  if (tag) {
    const fmt = document.createElement(tag);
    fmt.append(a);
    p.append(fmt);
  } else {
    p.append(a);
  }
  return p;
}

export default function transform(hookName, element, payload) {
  if (hookName !== 'beforeTransform') return;
  const document = (payload && payload.document) || element.ownerDocument;
  const root = element;

  /* ---------- non-authorable / duplicate content ---------- */

  // Hidden legacy layout block at the top of <main>
  removeAll(root, '#main > div.sok-container-fluid');

  // Grid item 5: phone-only duplicate "Popular Services" title (s2 keeps #title-c1d84dfff8)
  removeComponent(byId(root, 'title-dad271b185'), 'title');

  // Hidden (default--hide) "Viral View Snapshot" widget
  removeAll(root, '.viral-snapshot');

  // Grid item 22: style-only embed after the FAQ "Contact Us" button (no iframe, no content)
  const contact = byId(root, 'button-2acee17238');
  const contactItem = contact && contact.closest('.button');
  if (contactItem && contactItem.parentElement) {
    [...contactItem.parentElement.children].forEach((sib) => {
      if (sib.classList.contains('embed') && !sib.querySelector('iframe, img, video, h1, h2, h3, p, a')) sib.remove();
    });
  }

  // GovDelivery newsletter overlay/popup (script + injected markup) inside main
  const main = root.querySelector('#main') || root;
  removeAll(main, 'script[src*="govdelivery"], iframe[src*="govdelivery"], [id^="prefix-overlay"], [class^="prefix-overlay"], [id*="govdelivery" i], [class*="govdelivery" i]');

  // Chat launcher / feedback widgets
  removeAll(root, '#custom-greeting-bubble, df-messenger, [id^="ZN_"], .QSIFeedbackButton, [id^="QSIFeedbackButton"]');

  /* ---------- s3 county finder: widget -> default content ---------- */
  const county = root.querySelector('div.county-map');
  if (county) {
    const label = county.querySelector('.sok-health-county-map-label, h2');
    const h2 = document.createElement('h2');
    h2.textContent = textOf(label) || 'Find your County Health Department';
    // keep div.county-map itself: it is the s3 section selector
    county.replaceChildren(h2, buttonParagraph(document, COUNTY_MAP_URL, 'Choose Your County', 'strong'));
  }

  /* ---------- s5 Seasonal Respiratory Illnesses ---------- */
  const seasonal = byId(root, 'container-db022b0081');
  if (seasonal) {
    // Power BI iframe container (#container-ed2eb95d98) and any other iframe embed
    const powerBi = byId(seasonal, 'container-ed2eb95d98');
    if (powerBi) removeComponent(powerBi, 'container');
    [...seasonal.querySelectorAll('iframe')].forEach((f) => {
      (f.closest('.embed') || f).remove();
    });
    // Phone-only duplicate of the intro text
    removeComponent(byId(seasonal, 'text-294efa6bf0'), 'text');

    // Phone-only "Viral View" button (outside the container) -> primary button after the text
    const btn = byId(root, 'button-8f02282b17');
    const label = textOf(btn && (btn.querySelector('.cmp-button__text') || btn)) || 'Viral View';
    const p = buttonParagraph(document, VIRAL_VIEW_URL, label, 'strong');
    const text = byId(seasonal, 'text-71d213f3bc');
    const anchor = (text && (text.closest('.text') || text)) || null;
    if (anchor && anchor.parentNode) anchor.after(p);
    else seasonal.append(p);
    if (btn) removeComponent(btn, 'button');
  }

  /* ---------- s4 "I am a..." label out of the tabs component ---------- */
  const tabs = root.querySelector('.button-carousel-tabs');
  const tabsLabel = tabs && tabs.querySelector('.sok-button-tabs_label');
  if (tabs && tabsLabel) {
    const h2 = document.createElement('h2');
    h2.textContent = textOf(tabsLabel);
    tabs.before(h2);
    tabsLabel.remove();
  }

  /* ---------- s6 FAQ "Contact Us" -> primary button ---------- */
  if (contact && !contact.closest('strong, em, b, i')) {
    const strong = document.createElement('strong');
    contact.replaceWith(strong);
    strong.append(contact);
  }
}
