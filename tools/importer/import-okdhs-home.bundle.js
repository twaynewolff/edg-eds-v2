/* eslint-disable */
var CustomImportScript = (() => {
  var __defProp = Object.defineProperty;
  var __defProps = Object.defineProperties;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropDescs = Object.getOwnPropertyDescriptors;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getOwnPropSymbols = Object.getOwnPropertySymbols;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __propIsEnum = Object.prototype.propertyIsEnumerable;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __spreadValues = (a, b) => {
    for (var prop in b || (b = {}))
      if (__hasOwnProp.call(b, prop))
        __defNormalProp(a, prop, b[prop]);
    if (__getOwnPropSymbols)
      for (var prop of __getOwnPropSymbols(b)) {
        if (__propIsEnum.call(b, prop))
          __defNormalProp(a, prop, b[prop]);
      }
    return a;
  };
  var __spreadProps = (a, b) => __defProps(a, __getOwnPropDescs(b));
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // tools/importer/import-okdhs-home.js
  var import_okdhs_home_exports = {};
  __export(import_okdhs_home_exports, {
    default: () => import_okdhs_home_default
  });

  // tools/importer/parsers/hero-image-only.js
  var FALLBACK_IMAGE = "https://oklahoma.gov/content/dam/ok/en/okdhs/images/home-page-images/New%20Web%20Banner%20Idea1%20Fixed.jpg";
  function cssUnescape(value) {
    return value.replace(/\\([0-9a-fA-F]{1,6})[ \t\n\r\f]?/g, (m, hex) => {
      try {
        return String.fromCodePoint(parseInt(hex, 16));
      } catch (e) {
        return "";
      }
    }).replace(/\\(.)/g, "$1");
  }
  function urlFromBackground(value) {
    if (!value || value === "none") return null;
    const m = String(value).match(/url\(\s*(['"]?)(.*?)\1\s*\)/i);
    if (!m || !m[2]) return null;
    const url = cssUnescape(m[2]).trim();
    return url || null;
  }
  function findBackgroundUrl(element, document) {
    const candidates = [element];
    try {
      candidates.push(...element.querySelectorAll('[style*="background"]'));
    } catch (e) {
    }
    for (const el of candidates) {
      const style = el.getAttribute && el.getAttribute("style") || "";
      const url = urlFromBackground(style);
      if (url) return url;
    }
    try {
      const view = document && document.defaultView || (typeof window !== "undefined" ? window : null);
      if (view && typeof view.getComputedStyle === "function") {
        for (const el of [element, ...element.querySelectorAll("*")]) {
          const url = urlFromBackground(view.getComputedStyle(el).backgroundImage);
          if (url) return url;
        }
      }
    } catch (e) {
    }
    return null;
  }
  function parse(element, { document }) {
    let src = findBackgroundUrl(element, document) || FALLBACK_IMAGE;
    try {
      src = new URL(src, "https://oklahoma.gov/").href;
    } catch (e) {
    }
    const img = document.createElement("img");
    img.src = src;
    img.alt = "";
    const cells = [[img]];
    const block = WebImporter.Blocks.createBlock(document, { name: "hero-image-only", cells });
    element.replaceWith(block);
  }

  // tools/importer/parsers/cards-service-tile.js
  var TILE_CLASS = "oc-overlap";
  function isTile(el) {
    return !!(el && el.nodeType === 1 && el.classList && el.classList.contains(TILE_CLASS));
  }
  function buildTileCell(tile, document) {
    const cell = [];
    const card = tile.querySelector(".cmp-card") || tile;
    const heading = card.querySelector("h1, h2, h3, h4, h5, h6");
    if (heading) {
      const level = /^H[1-6]$/.test(heading.tagName) ? heading.tagName.toLowerCase() : "h2";
      const h = document.createElement(level);
      h.innerHTML = heading.innerHTML.trim();
      cell.push(h);
    }
    const headingWrap = card.querySelector(".cmp-card__heading") || card;
    [...headingWrap.querySelectorAll("p")].forEach((p) => {
      if (p.closest(".button")) return;
      if (!p.textContent.trim()) return;
      const para = document.createElement("p");
      para.innerHTML = p.innerHTML.trim().replace(/(<br\s*\/?>\s*)+$/i, "");
      cell.push(para);
    });
    const link = card.querySelector(".button a[href], a.cmp-button[href]") || card.querySelector("a[href]");
    if (link) {
      const text = (link.textContent || "").replace(/\s+/g, " ").trim() || (heading ? heading.textContent.trim() : "") || link.getAttribute("href");
      const a = document.createElement("a");
      a.href = link.getAttribute("href");
      a.textContent = text;
      const p = document.createElement("p");
      p.append(a);
      cell.push(p);
    }
    return cell;
  }
  function audienceCard(el) {
    if (!el || el.nodeType !== 1 || !el.classList) return null;
    return el.classList.contains("cmp-card") ? el : el.querySelector(".cmp-card");
  }
  function backgroundImageUrl(el) {
    const style = el && el.getAttribute && el.getAttribute("style") || "";
    const m = style.match(/background-image\s*:\s*url\(\s*(['"]?)([^'")]+)\1\s*\)/i);
    return m ? m[2].trim() : "";
  }
  function isAudienceTile(el) {
    const card = audienceCard(el);
    return !!(card && (card.querySelector("img") || backgroundImageUrl(card)));
  }
  function buildAudienceRow(tile, document) {
    const card = audienceCard(tile) || tile;
    const heading = card.querySelector(".cmp-card__heading h2") || card.querySelector(".cmp-card__heading h1, .cmp-card__heading h3, .cmp-card__heading h4, h2, h3");
    const title = heading ? heading.textContent.replace(/\s+/g, " ").trim() : "";
    let imageCell = "";
    const img = card.querySelector("img");
    const src = img && img.getAttribute("src") || backgroundImageUrl(card);
    if (src) {
      const image = document.createElement("img");
      image.src = src;
      const alt = (img && img.getAttribute("alt") || "").trim();
      if (alt) image.alt = alt;
      imageCell = image;
    }
    const text = [];
    if (title) {
      const h2 = document.createElement("h2");
      h2.textContent = title;
      text.push(h2);
    }
    const link = card.querySelector(".button a.cmp-button[href]") || card.querySelector(".button a[href]") || card.querySelector("a[href]");
    if (link) {
      const label = link.querySelector(".cmp-button__text");
      const linkText = ((label || link).textContent || "").replace(/\s+/g, " ").trim() || title || link.getAttribute("href");
      const a = document.createElement("a");
      a.href = link.getAttribute("href");
      a.textContent = linkText;
      const p = document.createElement("p");
      p.append(a);
      text.push(p);
    }
    if (!imageCell && !text.length) return null;
    return [imageCell, text];
  }
  function parseAudience(element, document) {
    let start = element;
    if (start.classList.contains("cmp-card") && start.parentElement && start.parentElement.classList.contains("card")) start = start.parentElement;
    let first = start;
    while (isAudienceTile(first.previousElementSibling)) first = first.previousElementSibling;
    const tiles = [];
    for (let el = first; isAudienceTile(el); el = el.nextElementSibling) tiles.push(el);
    if (!tiles.length) tiles.push(start);
    const cells = [];
    tiles.forEach((tile) => {
      const row = buildAudienceRow(tile, document);
      if (row) cells.push(row);
    });
    if (!cells.length) return;
    const block = WebImporter.Blocks.createBlock(document, { name: "Cards Service Tile (audience)", cells });
    first.replaceWith(block);
    tiles.slice(1).forEach((tile) => tile.remove());
  }
  var PILL_CARD = "a.sok-image-card";
  var PILL_IMAGES = {
    immunizations: "https://oklahoma.gov/content/dam/ok/en/health/health2/aem-documents/images/redesign/personas/72ppi/healthcare-provider/Provider%20-%20Immunizations.png",
    "viral view": "https://oklahoma.gov/content/dam/ok/en/health/health2/aem-documents/images/redesign/popular/150ppi/Popular%20-%20Viral%20View%20-%20Desktop.png",
    "birth & death certificates": "https://oklahoma.gov/content/dam/ok/en/health/health2/aem-documents/images/homepage-images/AdobeStock_441151021.jpeg"
  };
  var PILL_IMAGE_LIST = Object.values(PILL_IMAGES);
  function isPillContainer(el) {
    if (!el || el.nodeType !== 1 || !el.classList) return false;
    if (el.classList.contains("image-card")) return true;
    return !!el.querySelector(PILL_CARD);
  }
  function cleanText(el) {
    return (el && el.textContent || "").replace(/\s+/g, " ").trim();
  }
  function publicHref(href) {
    if (!href) return href;
    const m = href.match(/^(?:https?:\/\/[^/]+)?\/content\/sok-wcm\/en(\/[^?#]*)?([?#].*)?$/i);
    if (!m) return href;
    let p = (m[1] || "/").replace(/\/+$/, "") || "/";
    if (p !== "/" && !/\.[a-z0-9]+$/i.test(p.split("/").pop())) p += ".html";
    return p + (m[2] || "");
  }
  function styleBackgroundUrl(el) {
    if (!el || el.nodeType !== 1) return "";
    let url = backgroundImageUrl(el);
    if (!url) {
      try {
        const view = el.ownerDocument && el.ownerDocument.defaultView;
        const bg = view && view.getComputedStyle ? view.getComputedStyle(el).backgroundImage : "";
        const m = (bg || "").match(/url\(\s*(['"]?)([^'")]+)\1\s*\)/i);
        if (m) url = m[2].trim();
      } catch (e) {
      }
    }
    if (!url) {
      url = el.getAttribute("data-background-image") || el.getAttribute("data-bg") || el.getAttribute("data-src") || "";
    }
    return url;
  }
  function pillImageUrl(card, title, index) {
    const img = card.querySelector("img");
    if (img && img.getAttribute("src") && !/^data:/i.test(img.getAttribute("src"))) return img.getAttribute("src");
    const nodes = [card, ...card.querySelectorAll("*")];
    for (let i = 0; i < nodes.length; i += 1) {
      const url = styleBackgroundUrl(nodes[i]);
      if (url && !/^data:/i.test(url)) return url;
    }
    return PILL_IMAGES[title.toLowerCase()] || PILL_IMAGE_LIST[index] || "";
  }
  function absoluteAsset(url) {
    if (/^\/content\/dam\//i.test(url)) return `https://oklahoma.gov${url}`;
    return url;
  }
  function parsePill(element, document) {
    const container = element.classList.contains("image-card") ? element : element.closest && element.closest(".image-card") || element;
    const cards = [...container.querySelectorAll(PILL_CARD)];
    const cells = [];
    cards.forEach((card, index) => {
      const titleEl = card.querySelector(".sok-image-card__button");
      const title = cleanText(titleEl) || cleanText(card);
      const href = publicHref(card.getAttribute("href") || "");
      const src = absoluteAsset(pillImageUrl(card, title, index));
      let imageCell = "";
      if (src) {
        const image = document.createElement("img");
        image.src = src;
        if (title) image.alt = title;
        imageCell = image;
      }
      let textCell = "";
      if (title || href) {
        const p = document.createElement("p");
        if (href) {
          const a = document.createElement("a");
          a.href = href;
          a.textContent = title || href;
          p.append(a);
        } else {
          p.textContent = title;
        }
        textCell = p;
      }
      if (imageCell || textCell) cells.push([imageCell, textCell]);
    });
    if (!cells.length) return;
    const block = WebImporter.Blocks.createBlock(document, { name: "Cards Service Tile (pill)", cells });
    container.replaceWith(block);
  }
  function parse2(element, { document }) {
    if (!element || !element.parentElement || !element.isConnected) return;
    if (!isTile(element) && isPillContainer(element)) {
      try {
        parsePill(element, document);
      } catch (e) {
      }
      return;
    }
    if (!isTile(element) && isAudienceTile(element)) {
      try {
        parseAudience(element, document);
      } catch (e) {
      }
      return;
    }
    let first = element;
    while (isTile(first.previousElementSibling)) first = first.previousElementSibling;
    const tiles = [];
    for (let el = first; isTile(el); el = el.nextElementSibling) tiles.push(el);
    if (!tiles.length) tiles.push(element);
    const cells = [];
    tiles.forEach((tile) => {
      const cell = buildTileCell(tile, document);
      if (cell.length) cells.push([cell]);
    });
    if (!cells.length) return;
    const block = WebImporter.Blocks.createBlock(document, { name: "cards-service-tile", cells });
    first.replaceWith(block);
    tiles.slice(1).forEach((tile) => tile.remove());
  }

  // tools/importer/parsers/carousel-teaser.js
  function resolveImageSrc(img) {
    if (!img) return null;
    const candidates = [
      img.getAttribute("src"),
      img.getAttribute("data-src"),
      img.currentSrc
    ];
    const srcset = img.getAttribute("srcset") || img.getAttribute("data-srcset");
    if (srcset) candidates.push(srcset.split(",")[0].trim().split(/\s+/)[0]);
    const found = candidates.find((s) => s && !/^data:/i.test(s));
    return found || candidates.find(Boolean) || null;
  }
  function buildImageCell(item, document) {
    const img = item.querySelector(".cmp-teaser__image img, .cmp-image img, img");
    const src = resolveImageSrc(img);
    if (!src) return "";
    const out = document.createElement("img");
    out.src = src;
    out.alt = (img.getAttribute("alt") || "").trim();
    return out;
  }
  function buildTextCell(item, document) {
    const cell = [];
    const content = item.querySelector(".cmp-teaser__content") || item;
    const title = content.querySelector(".cmp-teaser__title, h1, h2, h3, h4, h5, h6");
    if (title && title.textContent.trim()) {
      const level = /^H[1-6]$/.test(title.tagName) ? title.tagName.toLowerCase() : "h2";
      const h = document.createElement(level);
      h.textContent = title.textContent.replace(/\s+/g, " ").trim();
      cell.push(h);
    }
    const desc = content.querySelector(".cmp-teaser__description");
    if (desc) {
      const paras = [...desc.querySelectorAll("p")].filter((p) => p.textContent.trim());
      if (paras.length) {
        paras.forEach((p) => {
          const para = document.createElement("p");
          para.innerHTML = p.innerHTML.trim();
          cell.push(para);
        });
      } else if (desc.textContent.trim()) {
        const para = document.createElement("p");
        para.textContent = desc.textContent.replace(/\s+/g, " ").trim();
        cell.push(para);
      }
    }
    const link = content.querySelector(".cmp-teaser__action-link[href], .cmp-teaser__action-container a[href]") || item.querySelector("a[href]");
    if (link) {
      const a = document.createElement("a");
      a.href = link.getAttribute("href");
      a.textContent = (link.textContent || "").replace(/\s+/g, " ").trim() || (title ? title.textContent.trim() : "") || link.getAttribute("href");
      const p = document.createElement("p");
      p.append(a);
      cell.push(p);
    }
    return cell;
  }
  function parse3(element, { document }) {
    if (!element || !element.isConnected || !element.parentElement) return;
    const root = element.closest(".carousel.sok__carousel-teaser") || element;
    if (!root.isConnected || !root.parentElement) return;
    const component = root.matches(".cmp-carousel") ? root : root.querySelector(".cmp-carousel") || root;
    let items = [...component.querySelectorAll(":scope > .cmp-carousel__content > .cmp-carousel__item")];
    if (!items.length) {
      items = [...component.querySelectorAll(".cmp-carousel__item")].filter((it) => !it.parentElement.closest(".cmp-carousel__item"));
    }
    const cells = [];
    items.forEach((item) => {
      const image = buildImageCell(item, document);
      const text = buildTextCell(item, document);
      if (!image && !text.length) return;
      cells.push([image, text]);
    });
    if (!cells.length) return;
    const block = WebImporter.Blocks.createBlock(document, { name: "carousel-teaser", cells });
    root.replaceWith(block);
  }

  // tools/importer/parsers/embed-video.js
  function toVideoUrl(src) {
    if (!src) return null;
    let url;
    try {
      url = new URL(src, "https://www.youtube.com/");
    } catch (e) {
      return src;
    }
    const host = url.hostname.replace(/^www\./, "");
    if (/(^|\.)youtube(-nocookie)?\.com$/.test(host)) {
      const m = url.pathname.match(/\/(?:embed|v|shorts)\/([^/?#]+)/);
      const id = m ? m[1] : url.searchParams.get("v");
      if (id) return `https://www.youtube.com/watch?v=${id}`;
    }
    if (host === "youtu.be") {
      const id = url.pathname.replace(/^\//, "").split("/")[0];
      if (id) return `https://www.youtube.com/watch?v=${id}`;
    }
    if (host === "player.vimeo.com") {
      const m = url.pathname.match(/\/video\/(\d+)/);
      if (m) return `https://vimeo.com/${m[1]}`;
    }
    return url.href;
  }
  function parse4(element, { document }) {
    if (!element || !element.isConnected || !element.parentElement) return;
    const iframe = element.querySelector("iframe[src], iframe[data-src]");
    const rawSrc = iframe ? iframe.getAttribute("src") || iframe.getAttribute("data-src") : null;
    const href = toVideoUrl(rawSrc);
    if (!href) return;
    const cell = [];
    const poster = element.querySelector("img[src]");
    if (poster) {
      const img = document.createElement("img");
      img.src = poster.getAttribute("src");
      img.alt = poster.getAttribute("alt") || "";
      cell.push(img);
    }
    const a = document.createElement("a");
    a.href = href;
    a.textContent = href;
    cell.push(a);
    const block = WebImporter.Blocks.createBlock(document, { name: "embed-video", cells: [[cell]] });
    element.replaceWith(block);
  }

  // tools/importer/transformers/oklahoma-cleanup.js
  var BLOCK_SCOPES = [
    "#container-4b8910677e",
    ".oc-overlap",
    ".cmp-carousel",
    ".cmp-embed"
  ].join(", ");
  var KEEP_EMBED_SCOPES = "#container-d8762f2899";
  function removeAll(root, selector) {
    let nodes = [];
    try {
      nodes = [...root.querySelectorAll(selector)];
    } catch (e) {
      return;
    }
    nodes.forEach((n) => n.remove());
  }
  function headingToParagraph(document, heading, bold) {
    const p = document.createElement("p");
    const hasInlineBold = heading.querySelector("strong, b");
    if (bold && !hasInlineBold) {
      const strong = document.createElement("strong");
      strong.innerHTML = heading.innerHTML.trim();
      p.append(strong);
    } else {
      p.innerHTML = heading.innerHTML.trim();
    }
    heading.replaceWith(p);
  }
  function transform(hookName, element, payload) {
    const document = payload && payload.document || element.ownerDocument;
    const root = element;
    if (hookName === "beforeTransform") {
      removeAll(root, "header.cmp-global-header");
      removeAll(root, ".cmp-agency-header-wrapper");
      const agencyFooter = root.querySelector("#cmp-agency-footer");
      if (agencyFooter) {
        const parent = agencyFooter.parentElement;
        if (parent && parent !== root && parent.tagName !== "MAIN" && parent.tagName !== "BODY" && parent.children.length === 1) {
          parent.remove();
        } else {
          agencyFooter.remove();
        }
      }
      removeAll(root, "footer.cmp-global-footer");
      removeAll(root, ".cmp-page__skiptomaincontent");
      removeAll(root, ".lastModifiedDate");
      removeAll(root, 'body > img[src^="data:image/svg+xml"]');
      [...root.querySelectorAll(".embed")].forEach((embed) => {
        if (embed.closest(KEEP_EMBED_SCOPES)) return;
        if (!embed.querySelector("iframe")) embed.remove();
      });
      const dupTitle = root.querySelector("#title-f265b4cd9d");
      if (dupTitle) {
        const item = dupTitle.closest(".title");
        (item || dupTitle).remove();
      }
      removeAll(root, ".cmp-spacer");
      removeAll(root, 'iframe[src*="demdex.net"], img[src*="demdex.net"]');
      removeAll(root, '[src*="swebmetrics.oklahoma.gov"]');
      [...root.querySelectorAll("h6")].forEach((h) => {
        if (!h.closest(BLOCK_SCOPES)) headingToParagraph(document, h, true);
      });
      [...root.querySelectorAll("#container-82f2df324f h4")].forEach((h) => {
        if (!h.closest(BLOCK_SCOPES)) headingToParagraph(document, h, false);
      });
      [...root.querySelectorAll(".button a.cmp-button")].forEach((a) => {
        if (a.closest(BLOCK_SCOPES) || a.closest("strong, em, b, i")) return;
        const wrap = a.closest(".button");
        if (!wrap) return;
        let tag = null;
        if (wrap.classList.contains("button--theme-color")) tag = "strong";
        else if (wrap.classList.contains("button--plain")) tag = "em";
        if (!tag) return;
        const fmt = document.createElement(tag);
        a.replaceWith(fmt);
        fmt.append(a);
      });
    }
    if (hookName === "afterTransform") {
      removeAll(root, 'script, style, noscript, link, iframe[src*="demdex.net"]');
      [...root.querySelectorAll("[data-track], [data-analytics], [onclick]")].forEach((el) => {
        el.removeAttribute("data-track");
        el.removeAttribute("data-analytics");
        el.removeAttribute("onclick");
      });
    }
  }

  // tools/importer/transformers/oklahoma-sections.js
  var MARKER = "data-excat-section-id";
  function findSectionElement(root, section) {
    const selectors = Array.isArray(section.selector) ? section.selector : [section.selector];
    for (const sel of selectors) {
      if (!sel) continue;
      try {
        const el = root.querySelector(sel);
        if (el) return el;
      } catch (e) {
      }
    }
    return null;
  }
  function findMarker(root, section) {
    if (!section || !section.id) return null;
    return root.querySelector(`hr[${MARKER}="${section.id}"]`);
  }
  function transform2(hookName, element, payload) {
    const template = payload && payload.template;
    const sections = template && Array.isArray(template.sections) ? template.sections : [];
    if (sections.length < 2) return;
    const document = payload && payload.document || element.ownerDocument;
    if (hookName === "beforeTransform") {
      for (let i = sections.length - 1; i >= 0; i -= 1) {
        const section = sections[i];
        const el = findSectionElement(element, section);
        if (!el || !el.parentNode || findMarker(element, section)) continue;
        const hr = document.createElement("hr");
        hr.setAttribute(MARKER, section.id);
        el.parentNode.insertBefore(hr, el);
      }
    }
    if (hookName === "afterTransform") {
      for (let i = sections.length - 1; i >= 0; i -= 1) {
        const section = sections[i];
        if (!section.style) continue;
        const ownMarker = findMarker(element, section);
        let nextMarker = null;
        for (let j = i + 1; j < sections.length && !nextMarker; j += 1) {
          nextMarker = findMarker(element, sections[j]);
        }
        const metadata = WebImporter.Blocks.createBlock(document, {
          name: "Section Metadata",
          cells: { style: section.style }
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
            continue;
          }
        }
      }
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

  // tools/importer/import-okdhs-home.js
  var PAGE_TEMPLATE = {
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
  var parsers = {
    "hero-image-only": parse,
    "cards-service-tile": parse2,
    "carousel-teaser": parse3,
    "embed-video": parse4
  };
  var sectionTransformers = [transform2];
  var fragmentTransformers = [];
  var lateTransformers = [...sectionTransformers, ...fragmentTransformers];
  var correctionTransformers = [];
  var transformers = [transform, ...lateTransformers, ...correctionTransformers];
  var earlyTransformers = transformers.filter((fn) => !lateTransformers.includes(fn));
  var CATALOG = Boolean(PAGE_TEMPLATE.pageCleanup || PAGE_TEMPLATE.blocks.some((b) => b.pageInstances));
  function executeTransformers(hookName, element, payload, list = transformers) {
    var _a, _b;
    const enhancedPayload = __spreadProps(__spreadValues({}, payload), { template: ((_b = (_a = payload.params) == null ? void 0 : _a.targets) == null ? void 0 : _b.template) || PAGE_TEMPLATE });
    list.forEach((fn) => {
      try {
        fn(hookName, element, enhancedPayload);
      } catch (e) {
        console.error(`Transformer failed at ${hookName}:`, e);
      }
    });
  }
  function findBlocksOnPage(document, template, url) {
    const pageBlocks = [];
    const pageKey = (u) => {
      try {
        const { origin, pathname } = new URL(u);
        return `${origin}${pathname.replace(/\/$/, "")}`;
      } catch (e) {
        return u;
      }
    };
    const key = pageKey(url);
    const claim = (blockDef, selector) => {
      let matches = [];
      try {
        matches = document.querySelectorAll(selector);
      } catch (e) {
        return;
      }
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
  function markPageTargets(payload) {
    const { document, params } = payload;
    executeTransformers("beforeTransform", document.body, payload, earlyTransformers);
    const blocks = findBlocksOnPage(document, PAGE_TEMPLATE, params.originalURL).map(({ name, selector, element }, i) => {
      element.setAttribute("data-excat-block", String(i));
      return { name, selector };
    });
    const sections = (PAGE_TEMPLATE.sections || []).map((section, i) => {
      const target = (section.selector || []).map((s) => {
        try {
          return document.querySelector(s);
        } catch (e) {
          return null;
        }
      }).find(Boolean);
      if (!target) return section;
      target.setAttribute("data-excat-section", String(i));
      return __spreadProps(__spreadValues({}, section), { selector: [`[data-excat-section="${i}"]`] });
    });
    params.targets = { blocks, template: __spreadProps(__spreadValues({}, PAGE_TEMPLATE), { sections }) };
  }
  var import_okdhs_home_default = {
    preprocess: (payload) => {
      if (CATALOG) markPageTargets(payload);
    },
    transform: (payload) => {
      const { document, url, params } = payload;
      const main = document.body;
      params.fragments = [];
      if (!params.targets) markPageTargets(payload);
      const pageBlocks = params.targets.blocks.map((block, i) => __spreadProps(__spreadValues({}, block), { element: document.querySelector(`[data-excat-block="${i}"]`) })).filter((block) => block.element);
      executeTransformers("beforeTransform", main, __spreadProps(__spreadValues({}, payload), { pageBlocks }), lateTransformers);
      pageBlocks.forEach((block) => {
        if (!main.contains(block.element)) return;
        const parser = parsers[block.name];
        if (!parser) return;
        try {
          parser(block.element, { document, url, params });
        } catch (e) {
          console.error(`Failed to parse ${block.name} (${block.selector}):`, e);
        }
      });
      executeTransformers("afterTransform", main, payload);
      main.appendChild(document.createElement("hr"));
      WebImporter.rules.createMetadata(main, document);
      WebImporter.rules.transformBackgroundImages(main, document);
      WebImporter.rules.adjustImageUrls(main, url, params.originalURL);
      params.fragments.forEach(({ element }) => {
        executeTransformers("afterTransform", element, payload, earlyTransformers);
        WebImporter.rules.transformBackgroundImages(element, document);
        WebImporter.rules.adjustImageUrls(element, url, params.originalURL);
      });
      const rawPath = new URL(params.originalURL).pathname.replace(/\/$/, "").replace(/\.html?$/, "");
      const path = WebImporter.FileUtils.sanitizePath(rawPath === "" ? "/index" : rawPath);
      return [{
        element: main,
        path,
        report: { title: document.title, template: PAGE_TEMPLATE.name, blocks: pageBlocks.map((b) => b.name) }
      }, ...params.fragments];
    }
  };
  return __toCommonJS(import_okdhs_home_exports);
})();
