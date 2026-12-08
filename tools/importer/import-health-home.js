/* eslint-disable */
/* global WebImporter */

import heroSearchParser from "./parsers/hero-search.js";
import cardsServiceTileParser from "./parsers/cards-service-tile.js";
import tabsPersonaParser from "./parsers/tabs-persona.js";
import accordionBoxedParser from "./parsers/accordion-boxed.js";
import cleanupTransformer from "./transformers/oklahoma-cleanup.js";
import healthContentTransformer from "./transformers/health-content.js";
import linksTransformer from "./transformers/oklahoma-links.js";
import sectionsTransformer from "./transformers/oklahoma-sections.js";

const PAGE_TEMPLATE = {
  "name": "health-home",
  "urls": [
    "https://oklahoma.gov/health.html"
  ],
  "representativeUrl": "https://oklahoma.gov/health.html",
  "description": "Oklahoma State Department of Health search-hero home page (own layout; separate from okdhs-home and ohca-home)",
  "urlPattern": "/health*",
  "blocks": [
    {
      "name": "hero-search",
      "instances": [
        "#container-d8762f2899"
      ]
    },
    {
      "name": "cards-service-tile",
      "instances": [
        "div.image-card"
      ]
    },
    {
      "name": "tabs-persona",
      "instances": [
        ".button-carousel-tabs"
      ]
    },
    {
      "name": "accordion-boxed",
      "instances": [
        ".cmp-accordion"
      ]
    }
  ],
  "sections": [
    {
      "id": "s1",
      "name": "Search hero",
      "selector": [
        "#container-d8762f2899"
      ],
      "style": null,
      "blocks": [
        "hero-search"
      ],
      "defaultContent": []
    },
    {
      "id": "s2",
      "name": "Popular Services",
      "selector": [
        "#title-c1d84dfff8"
      ],
      "style": null,
      "blocks": [
        "cards-service-tile"
      ],
      "defaultContent": [
        "#title-c1d84dfff8"
      ]
    },
    {
      "id": "s3",
      "name": "County health department finder",
      "selector": [
        "div.county-map"
      ],
      "style": "centered",
      "blocks": [],
      "defaultContent": [
        "div.county-map"
      ]
    },
    {
      "id": "s4",
      "name": "I am a... audience tabs",
      "selector": [
        "#container-80ac7327b1"
      ],
      "style": "pale-grey",
      "blocks": [
        "tabs-persona"
      ],
      "defaultContent": [
        ".sok-button-tabs_label"
      ]
    },
    {
      "id": "s5",
      "name": "Seasonal Respiratory Illnesses",
      "selector": [
        "#container-db022b0081"
      ],
      "style": null,
      "blocks": [],
      "defaultContent": [
        "#title-b0fec26d91",
        "#text-71d213f3bc",
        "#button-8f02282b17"
      ]
    },
    {
      "id": "s6",
      "name": "Frequently Asked Questions",
      "selector": [
        "#title-526f4ddfd9"
      ],
      "style": "centered",
      "blocks": [
        "accordion-boxed"
      ],
      "defaultContent": [
        "#title-526f4ddfd9",
        "#title-6a55051938",
        "#button-2acee17238"
      ]
    }
  ]
};

const parsers = {
  "hero-search": heroSearchParser,
  "cards-service-tile": cardsServiceTileParser,
  "tabs-persona": tabsPersonaParser,
  "accordion-boxed": accordionBoxedParser,
};
// Late transformers change the DOM (section <hr> markers, shared fragments), so their beforeTransform
// runs after block discovery.
const sectionTransformers = [sectionsTransformer];
const fragmentTransformers = [];
const lateTransformers = [...sectionTransformers, ...fragmentTransformers];
// Page corrections (health-page-corrections.js, when it exists) run last.
const correctionTransformers = [];
// oklahoma-links only acts in afterTransform (it rewrites links the parsers wrote, too).
const transformers = [cleanupTransformer, healthContentTransformer, linksTransformer, ...lateTransformers, ...correctionTransformers];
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
