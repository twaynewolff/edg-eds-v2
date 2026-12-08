/* eslint-disable */
/* global WebImporter */

import cardsServiceTileParser from "./parsers/cards-service-tile.js";
import cardsQuickLinksParser from "./parsers/cards-quick-links.js";
import cardsRuledParser from "./parsers/cards-ruled.js";
import cleanupTransformer from "./transformers/oklahoma-cleanup.js";
import ohcaContentTransformer from "./transformers/ohca-content.js";
import sectionsTransformer from "./transformers/oklahoma-sections.js";

const PAGE_TEMPLATE = {
  "name": "ohca-home",
  "urls": [
    "https://oklahoma.gov/ohca.html"
  ],
  "representativeUrl": "https://oklahoma.gov/ohca.html",
  "description": "OHCA audience-selector home page (own layout; separate from okdhs-home)",
  "urlPattern": "/ohca*",
  "blocks": [
    {
      "name": "cards-service-tile",
      "instances": [
        "#container-65def6b655 .card"
      ]
    },
    {
      "name": "cards-quick-links",
      "instances": [
        ".card.card--plain"
      ]
    },
    {
      "name": "cards-ruled",
      "instances": [
        "#container-555f833eb7 > .aem-Grid > .responsivegrid"
      ]
    }
  ],
  "sections": [
    {
      "id": "s1",
      "name": "Intro band",
      "selector": [
        "#container-a9cb673ad3"
      ],
      "style": "light-blue",
      "blocks": [],
      "defaultContent": [
        "#container-a9cb673ad3 .title"
      ]
    },
    {
      "id": "s2",
      "name": "Audience selector tiles",
      "selector": [
        "#container-65def6b655"
      ],
      "style": "centered",
      "blocks": [
        "cards-service-tile"
      ],
      "defaultContent": [
        "#text-4aff47a09a"
      ]
    },
    {
      "id": "s3",
      "name": "Promo banners",
      "selector": [
        "#image-bf3d051a88"
      ],
      "style": null,
      "blocks": [],
      "defaultContent": [
        "#image-bf3d051a88",
        "#image-234c14c4fe"
      ]
    },
    {
      "id": "s4",
      "name": "Quick links by audience",
      "selector": [
        "#main > div.sok-container > div.aem-Grid > div.responsivegrid:has(.card--plain)"
      ],
      "style": null,
      "blocks": [
        "cards-quick-links"
      ],
      "defaultContent": []
    },
    {
      "id": "s5",
      "name": "Medicaid FAQ band",
      "selector": [
        "#container-555f833eb7"
      ],
      "style": "soft-grey",
      "blocks": [
        "cards-ruled"
      ],
      "defaultContent": [
        "#button-629beb519a"
      ]
    },
    {
      "id": "s6",
      "name": "Things to know",
      "selector": [
        "#text-1c9c3256db"
      ],
      "style": "list-columns",
      "blocks": [],
      "defaultContent": [
        "#text-1c9c3256db",
        "#text-15b4415307",
        "#text-99d64d5e2d",
        "#button-c71d56dd3f"
      ]
    },
    {
      "id": "s7",
      "name": "Partner logos",
      "selector": [
        "#separator-d43284cb37"
      ],
      "style": "logos",
      "blocks": [],
      "defaultContent": [
        "#image-b32c3799cc",
        "#image-b1d8c454c4",
        "#image-3689acdf74",
        "#image-60f8f2839d",
        "#image-1bbf97c4b5",
        "#image-ce481a9c4b"
      ]
    }
  ]
};

const parsers = {
  "cards-service-tile": cardsServiceTileParser,
  "cards-quick-links": cardsQuickLinksParser,
  "cards-ruled": cardsRuledParser,
};
// Late transformers change the DOM (section <hr> markers, shared fragments), so their beforeTransform
// runs after block discovery.
const sectionTransformers = [sectionsTransformer];
const fragmentTransformers = [];
const lateTransformers = [...sectionTransformers, ...fragmentTransformers];
// Page corrections (ohca-page-corrections.js, when it exists) run last.
const correctionTransformers = [];
const transformers = [cleanupTransformer, ohcaContentTransformer, ...lateTransformers, ...correctionTransformers];
const earlyTransformers = transformers.filter((fn) => !lateTransformers.includes(fn));
// Catalog selectors (pageInstances, pageCleanup) count the <script> and <hr> elements the importer
// removes before transform, so a catalog template finds its targets in preprocess.
const CATALOG = Boolean(PAGE_TEMPLATE.pageCleanup || PAGE_TEMPLATE.blocks.some((b) => b.pageInstances));

function executeTransformers(hookName, element, payload, list = transformers) {
  const enhancedPayload = { ...payload, template: payload.params?.targets?.template || PAGE_TEMPLATE };
  list.forEach((fn) => {
    try { fn(hookName, element, enhancedPayload); }
    catch (e) { console.error(`Transformer failed at ${hookName}:`, e); }
  });
}

function findBlocksOnPage(document, template, url) {
  const pageBlocks = [];
  const pageKey = (u) => {
    try { const { origin, pathname } = new URL(u); return `${origin}${pathname.replace(/\/$/, '')}`; }
    catch { return u; }
  };
  const key = pageKey(url);
  const claim = (blockDef, selector) => {
    let matches = [];
    try { matches = document.querySelectorAll(selector); } catch { return; }
    matches.forEach((element) => {
      if (pageBlocks.some((b) => b.element === element || b.element.contains(element) || element.contains(b.element))) return;
      pageBlocks.push({ name: blockDef.name, selector, element });
    });
  };
  template.blocks.forEach((blockDef) => {
    const entry = Object.entries(blockDef.pageInstances || {}).find(([u]) => pageKey(u) === key);
    (entry ? entry[1] : []).forEach((selector) => claim(blockDef, selector));
  });
  template.blocks.forEach((blockDef) => (blockDef.instances || []).forEach((selector) => claim(blockDef, selector)));
  return pageBlocks;
}

// Runs the early transformers, then marks each block and section target with an attribute: the
// importer re-creates the body before transform, so only attributes survive, not element references.
function markPageTargets(payload) {
  const { document, params } = payload;
  executeTransformers('beforeTransform', document.body, payload, earlyTransformers);
  const blocks = findBlocksOnPage(document, PAGE_TEMPLATE, params.originalURL).map(({ name, selector, element }, i) => {
    element.setAttribute('data-excat-block', String(i));
    return { name, selector };
  });
  const sections = (PAGE_TEMPLATE.sections || []).map((section, i) => {
    const target = (section.selector || []).map((s) => { try { return document.querySelector(s); } catch { return null; } }).find(Boolean);
    if (!target) return section;
    target.setAttribute('data-excat-section', String(i));
    return { ...section, selector: [`[data-excat-section="${i}"]`] };
  });
  params.targets = { blocks, template: { ...PAGE_TEMPLATE, sections } };
}

export default {
  preprocess: (payload) => {
    if (CATALOG) markPageTargets(payload);
  },
  transform: (payload) => {
    const { document, url, params } = payload;
    const main = document.body;
    params.fragments = [];

    if (!params.targets) markPageTargets(payload);
    const pageBlocks = params.targets.blocks
      .map((block, i) => ({ ...block, element: document.querySelector(`[data-excat-block="${i}"]`) }))
      .filter((block) => block.element);
    executeTransformers('beforeTransform', main, { ...payload, pageBlocks }, lateTransformers);

    pageBlocks.forEach((block) => {
      if (!main.contains(block.element)) return;
      const parser = parsers[block.name];
      if (!parser) return;
      try { parser(block.element, { document, url, params }); }
      catch (e) { console.error(`Failed to parse ${block.name} (${block.selector}):`, e); }
    });

    executeTransformers('afterTransform', main, payload);

    main.appendChild(document.createElement('hr'));
    WebImporter.rules.createMetadata(main, document);
    WebImporter.rules.transformBackgroundImages(main, document);
    WebImporter.rules.adjustImageUrls(main, url, params.originalURL);

    // A fragment's nodes left `main` before afterTransform: finalize it the same way, without the
    // page-only section breaks and metadata.
    params.fragments.forEach(({ element }) => {
      executeTransformers('afterTransform', element, payload, earlyTransformers);
      WebImporter.rules.transformBackgroundImages(element, document);
      WebImporter.rules.adjustImageUrls(element, url, params.originalURL);
    });

    const rawPath = new URL(params.originalURL).pathname
      .replace(/\/$/, '')
      .replace(/\.html?$/, '');
    const path = WebImporter.FileUtils.sanitizePath(rawPath === '' ? '/index' : rawPath);

    return [{
      element: main,
      path,
      report: { title: document.title, template: PAGE_TEMPLATE.name, blocks: pageBlocks.map((b) => b.name) },
    }, ...params.fragments];
  },
};
