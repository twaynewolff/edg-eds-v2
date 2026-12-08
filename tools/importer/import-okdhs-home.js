/* eslint-disable */
/* global WebImporter */

import heroImageOnlyParser from "./parsers/hero-image-only.js";
import cardsServiceTileParser from "./parsers/cards-service-tile.js";
import carouselTeaserParser from "./parsers/carousel-teaser.js";
import embedVideoParser from "./parsers/embed-video.js";
import cleanupTransformer from "./transformers/oklahoma-cleanup.js";
import sectionsTransformer from "./transformers/oklahoma-sections.js";

const PAGE_TEMPLATE = {
  "name": "okdhs-home",
  "urls": [
    "https://oklahoma.gov/okdhs.html"
  ],
  "representativeUrl": "https://oklahoma.gov/okdhs.html",
  "description": "OKDHS agency home page (own layout; OHCA and Health home pages are separate templates)",
  "urlPattern": "/*",
  "blocks": [
    {
      "name": "hero-image-only",
      "instances": [
        "#container-4b8910677e"
      ]
    },
    {
      "name": "cards-service-tile",
      "instances": [
        "#container-73eec37687 .oc-overlap",
        ".container.oc-overlap"
      ]
    },
    {
      "name": "carousel-teaser",
      "instances": [
        ".carousel.sok__carousel-teaser",
        ".cmp-carousel"
      ]
    },
    {
      "name": "embed-video",
      "instances": [
        ".embed .cmp-embed:has(.cmp-video)",
        ".cmp-embed:has(iframe)"
      ]
    }
  ],
  "sections": [
    {
      "id": "s1",
      "name": "Hero banner",
      "selector": [
        "#container-4b8910677e"
      ],
      "style": null,
      "blocks": [
        "hero-image-only"
      ],
      "defaultContent": []
    },
    {
      "id": "s2",
      "name": "Primary services",
      "selector": [
        "#container-73eec37687"
      ],
      "style": "centered",
      "blocks": [
        "cards-service-tile"
      ],
      "defaultContent": [
        "#container-73eec37687 .title.title--alignment-center"
      ]
    },
    {
      "id": "s3",
      "name": "Browse services",
      "selector": [
        "#container-727a140602"
      ],
      "style": "light-grey, centered",
      "blocks": [],
      "defaultContent": [
        "#container-727a140602 > .aem-Grid > .button",
        "#container-727a140602 > .aem-Grid > .title.title--alignment-center"
      ]
    },
    {
      "id": "s4",
      "name": "Need help band",
      "selector": [
        "#container-82f2df324f"
      ],
      "style": "blue, centered",
      "blocks": [],
      "defaultContent": [
        "#container-82f2df324f .button",
        "#container-82f2df324f .title.title--white"
      ]
    },
    {
      "id": "s5",
      "name": "Announcements",
      "selector": [
        "#container-cd6da0fd06"
      ],
      "style": "pale-blue",
      "blocks": [
        "carousel-teaser"
      ],
      "defaultContent": [
        "#container-cd6da0fd06 .title"
      ]
    },
    {
      "id": "s6",
      "name": "News and updates band",
      "selector": [
        "#container-c58f08dec8"
      ],
      "style": "blue, centered",
      "blocks": [],
      "defaultContent": [
        "#container-c58f08dec8 .title",
        "#container-c58f08dec8 .button"
      ]
    },
    {
      "id": "s7",
      "name": "About Oklahoma Human Services",
      "selector": [
        "#title-6af8ef2c22"
      ],
      "style": "split",
      "blocks": [
        "embed-video"
      ],
      "defaultContent": [
        "#title-6af8ef2c22",
        "#text-68727039de"
      ]
    },
    {
      "id": "s8",
      "name": "Be A Neighbor Network",
      "selector": [
        "#container-1764e978cb"
      ],
      "style": "pale-blue",
      "blocks": [],
      "defaultContent": [
        "#container-1764e978cb .title",
        "#container-1764e978cb .text",
        "#container-1764e978cb .button"
      ]
    }
  ]
};

const parsers = {
  "hero-image-only": heroImageOnlyParser,
  "cards-service-tile": cardsServiceTileParser,
  "carousel-teaser": carouselTeaserParser,
  "embed-video": embedVideoParser,
};
// Late transformers change the DOM (section <hr> markers, shared fragments), so their beforeTransform
// runs after block discovery.
const sectionTransformers = [sectionsTransformer];
const fragmentTransformers = [];
const lateTransformers = [...sectionTransformers, ...fragmentTransformers];
// Page corrections (oklahoma-page-corrections.js, when it exists) run last.
const correctionTransformers = [];
const transformers = [cleanupTransformer, ...lateTransformers, ...correctionTransformers];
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
