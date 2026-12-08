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

  // tools/importer/import-health-home.js
  var import_health_home_exports = {};
  __export(import_health_home_exports, {
    default: () => import_health_home_default
  });

  // tools/importer/parsers/hero-search.js
  var ORIGIN = "https://oklahoma.gov";
  var VIDEO_ID = "container-315d1319b5";
  var FALLBACK_VIDEO = "https://oklahoma.gov/content/dam/ok/en/health/health2/aem-documents/videos/osdh%20720p.mp4";
  var FALLBACK_SEARCH = "https://oklahoma.gov/health/search.html";
  var FALLBACK_PLACEHOLDER = "What are you looking for?";
  var FALLBACK_HEADING = "Public Health is where you are!";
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
  function absolute(url) {
    if (!url) return url;
    if (/^\/\//.test(url)) return `https:${url}`;
    if (/^\//.test(url)) return ORIGIN + url;
    return url;
  }
  function encodeSpaces(url) {
    return url.replace(/ /g, "%20");
  }
  function headingText(h1) {
    const clone = h1.cloneNode(true);
    [...clone.querySelectorAll("br")].forEach((br) => br.replaceWith(" "));
    return cleanText(clone);
  }
  function headingLines(h1) {
    const clone = h1.cloneNode(true);
    [...clone.querySelectorAll("br")].forEach((br) => br.replaceWith("\n"));
    return (clone.textContent || "").split("\n").map((t) => t.replace(/\s+/g, " ").trim()).filter(Boolean);
  }
  function pickHeading(element) {
    const h1s = [...element.querySelectorAll("h1")];
    if (!h1s.length) return null;
    const isPhoneOnly = (h) => {
      const col = h.closest('[class*="aem-GridColumn"]');
      return !!(col && col.className.includes("aem-GridColumn--default--hide"));
    };
    return h1s.find((h) => /public health/i.test(h.textContent) && !isPhoneOnly(h)) || h1s.find((h) => !isPhoneOnly(h)) || h1s[0];
  }
  function findVideoItem(element) {
    const doc = element.ownerDocument;
    let item = element.parentElement;
    while (item && item.parentElement && !(item.parentElement.className || "").includes("aem-Grid")) {
      item = item.parentElement;
    }
    const candidates = [];
    if (item && item.nextElementSibling) candidates.push(item.nextElementSibling);
    if (element.nextElementSibling) candidates.push(element.nextElementSibling);
    for (let i = 0; i < candidates.length; i += 1) {
      const c = candidates[i];
      if (c.id === VIDEO_ID || c.querySelector(`#${VIDEO_ID}`) || c.querySelector("video")) return c;
    }
    const byId2 = doc && doc.getElementById(VIDEO_ID);
    if (byId2 && !element.contains(byId2)) {
      const wrap = byId2.parentElement;
      return wrap && wrap.children.length === 1 && wrap !== doc.body ? wrap : byId2;
    }
    return null;
  }
  function videoUrl(videoItem, element) {
    const scopes = [videoItem, element].filter(Boolean);
    for (let i = 0; i < scopes.length; i += 1) {
      const video = scopes[i].querySelector("video");
      if (video) {
        const source = video.querySelector("source[src]");
        const src = video.getAttribute("src") || source && source.getAttribute("src") || video.getAttribute("data-src") || "";
        if (src && !/^(blob|data):/i.test(src)) return encodeSpaces(absolute(src.trim()));
      }
      const link = scopes[i].querySelector('a[href*=".mp4"], a[href*=".webm"]');
      if (link) return encodeSpaces(absolute(link.getAttribute("href").trim()));
    }
    return FALLBACK_VIDEO;
  }
  function fileName(url) {
    const last = url.split(/[?#]/)[0].split("/").pop() || url;
    try {
      return decodeURIComponent(last);
    } catch (e) {
      return last;
    }
  }
  function parse(element, { document }) {
    if (!element || !element.isConnected) return;
    try {
      const videoItem = findVideoItem(element);
      const mediaUrl = videoUrl(videoItem, element);
      const mediaLink = document.createElement("a");
      mediaLink.href = mediaUrl;
      mediaLink.textContent = fileName(mediaUrl);
      const mediaP = document.createElement("p");
      mediaP.append(mediaLink);
      const text = [];
      const srcH1 = pickHeading(element);
      const h1 = document.createElement("h1");
      const lines = srcH1 ? headingLines(srcH1) : [];
      if (lines.length > 1) {
        lines.forEach((line, i) => {
          if (i) h1.append(document.createElement("br"));
          h1.append(line);
        });
      } else {
        h1.textContent = srcH1 && headingText(srcH1) || FALLBACK_HEADING;
      }
      text.push(h1);
      const input = element.querySelector('.search-wrapper input, input[name="siteSearch"], input');
      const resultsBtn = element.querySelector("[data-search-results-path]");
      let searchHref = resultsBtn ? (resultsBtn.getAttribute("data-search-results-path") || "").trim() : "";
      searchHref = searchHref ? absolute(publicHref(searchHref)) : FALLBACK_SEARCH;
      const placeholder = (input && input.getAttribute("placeholder") || "").trim() || FALLBACK_PLACEHOLDER;
      const searchLink = document.createElement("a");
      searchLink.href = searchHref;
      searchLink.textContent = placeholder;
      const searchP = document.createElement("p");
      searchP.append(searchLink);
      text.push(searchP);
      let chipLinks = [...element.querySelectorAll("a.popular-search-links[href]")];
      if (!chipLinks.length) chipLinks = [...element.querySelectorAll(".sok-popular-links a[href]")];
      if (chipLinks.length) {
        const label = element.querySelector(".popular-label");
        const p = document.createElement("p");
        const strong = document.createElement("strong");
        strong.textContent = cleanText(label) || "Popular:";
        p.append(strong);
        chipLinks.forEach((src) => {
          const t = cleanText(src);
          if (!t) return;
          const a = document.createElement("a");
          a.href = publicHref(src.getAttribute("href"));
          a.textContent = t;
          p.append(" ", a);
        });
        text.push(p);
      }
      const cells = [];
      cells.push([[mediaP]]);
      cells.push([text]);
      const block = WebImporter.Blocks.createBlock(document, { name: "Hero Search", cells });
      element.replaceWith(block);
      if (videoItem && videoItem.isConnected && !videoItem.contains(block)) videoItem.remove();
    } catch (e) {
    }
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
  function cleanText2(el) {
    return (el && el.textContent || "").replace(/\s+/g, " ").trim();
  }
  function publicHref2(href) {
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
      const title = cleanText2(titleEl) || cleanText2(card);
      const href = publicHref2(card.getAttribute("href") || "");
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

  // tools/importer/parsers/tabs-persona.js
  var FALLBACK_LABELS = ["Parent", "Healthcare Provider", "Caregiver", "Policymaker", "Community Partner"];
  var IMG_BASE = "https://oklahoma.gov/content/dam/ok/en/health/health2/aem-documents/images/";
  var P = `${IMG_BASE}redesign/personas/150ppi/`;
  var FALLBACK_IMAGES = [
    [
      ["Well Child Visits", `${IMG_BASE}homepage-images/AdobeStock_516512311.jpeg`],
      ["Safety", `${IMG_BASE}homepage-images/AdobeStock_296395986.jpeg`],
      ["Dental Health", `${IMG_BASE}homepage-images/AdobeStock_608957878.jpeg`],
      ["Immunizations", `${IMG_BASE}homepage-images/AdobeStock_563958969.jpeg`]
    ],
    [
      ["Immunizations", `${P}healthcare-provider/Provider%20-%20Immunizations.png`],
      ["Sexual Health", `${P}healthcare-provider/Provider%20-%20Sexual%20Health.png`],
      ["Infectious Disease", `${P}healthcare-provider/Provider%20-%20Infectious%20Disease.png`],
      ["Health Data Statistics", `${P}healthcare-provider/Provider%20-%20Health%20Data%20Statistics.png`]
    ],
    [
      ["Safety", `${P}caregiver/Caregiver%20-%20Safety.png`],
      ["Nutrition", `${P}caregiver/Caregiver%20-%20Nutrition.png`],
      ["Grandparent Toolkit", `${P}caregiver/Caregiver%20-%20Grandparent%20Toolkit.png`],
      ["Alzheimer's & Dementias", `${P}caregiver/Caregiver%20-%20Alzheimer%20Dementias.png`]
    ],
    [
      ["State Health Improvement", `${P}policymaker/Policymaker%20-%20State%20Health%20Improvement%20Plan.png`],
      ["State Health Assessment", `${P}policymaker/Policymaker%20-%20State%20Health%20Assessment.png`],
      ["Annual Report", `${P}policymaker/Policymaker%20-%20OSDH%20Annual%20Report.png`],
      ["OK2SHARE", `${P}policymaker/Policymaker%20-%20OK2SHARE.png`]
    ],
    [
      ["Certified Healthy", `${P}community-partner/Community%20Partner%20-%20Certified%20Healthy.png`],
      ["Community Engagement", `${P}community-partner/Community%20Partner%20-%20Community%20Engagement.png`],
      ["Tribal Liaison", `${P}community-partner/Community%20Partner%20-%20Tribal%20Liaison.png`],
      ["Rural Health Transformation", `${IMG_BASE}homepage-images/Community%20Partner%20-%20RHTP.png`]
    ]
  ];
  function cleanText3(el) {
    return (el && el.textContent || "").replace(/\s+/g, " ").trim();
  }
  function publicHref3(href) {
    if (!href) return href;
    const m = href.match(/^(?:https?:\/\/[^/]+)?\/content\/sok-wcm\/en(\/[^?#]*)?([?#].*)?$/i);
    if (!m) return href;
    let p = (m[1] || "/").replace(/\/+$/, "") || "/";
    if (p !== "/" && !/\.[a-z0-9]+$/i.test(p.split("/").pop())) p += ".html";
    return p + (m[2] || "");
  }
  function absoluteAsset2(url) {
    if (/^\/content\/dam\//i.test(url)) return `https://oklahoma.gov${url}`;
    return url;
  }
  function backgroundUrl(el) {
    if (!el || el.nodeType !== 1) return "";
    const style = el.getAttribute("style") || "";
    let m = style.match(/background(?:-image)?\s*:[^;]*url\(\s*(['"]?)([^'")]+)\1\s*\)/i);
    if (m) return m[2].trim();
    try {
      const view = el.ownerDocument && el.ownerDocument.defaultView;
      const bg = view && view.getComputedStyle ? view.getComputedStyle(el).backgroundImage : "";
      m = (bg || "").match(/url\(\s*(['"]?)([^'")]+)\1\s*\)/i);
      if (m) return m[2].trim();
    } catch (e) {
    }
    return el.getAttribute("data-background-image") || el.getAttribute("data-bg") || "";
  }
  function cardImageUrl(card, title, tabIndex, cardIndex) {
    const img = card.querySelector("img");
    const src = img && img.getAttribute("src");
    if (src && !/^data:/i.test(src)) return src;
    const nodes = [card, ...card.querySelectorAll("*")];
    for (let i = 0; i < nodes.length; i += 1) {
      const url = backgroundUrl(nodes[i]);
      if (url && !/^data:/i.test(url)) return url;
    }
    const list = FALLBACK_IMAGES[tabIndex] || [];
    const byTitle = list.find(([t]) => t.toLowerCase() === title.toLowerCase());
    if (byTitle) return byTitle[1];
    return list[cardIndex] && list[cardIndex][1] || "";
  }
  function buildPanel(container, tabIndex, document) {
    const content = [];
    const cards = [...container.querySelectorAll("a.sok-button-tabs__image-card")];
    const items = cards.length ? cards : [...container.querySelectorAll("a[href]")];
    items.forEach((card, cardIndex) => {
      const titleEl = card.querySelector(".sok-button-tabs__image-card__button");
      const title = cleanText3(titleEl) || cleanText3(card);
      const href = publicHref3(card.getAttribute("href") || "");
      const src = absoluteAsset2(cardImageUrl(card, title, tabIndex, cardIndex));
      if (src) {
        const img = document.createElement("img");
        img.src = src;
        if (title) img.alt = title;
        const p = document.createElement("p");
        p.append(img);
        content.push(p);
      }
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
        content.push(p);
      }
    });
    return content;
  }
  function parse3(element, { document }) {
    if (!element || !element.isConnected) return;
    try {
      const buttons = [...element.querySelectorAll("button.button-tabs__btn, .sok-button-tabs_container button")].filter((b, i, all) => all.indexOf(b) === i);
      const panels = [...element.querySelectorAll(".sok-button-tabs__card-container")];
      const count = Math.max(panels.length, buttons.length);
      const cells = [];
      for (let i = 0; i < count; i += 1) {
        const label = cleanText3(buttons[i]) || FALLBACK_LABELS[i] || `Tab ${i + 1}`;
        const panel = panels[i] ? buildPanel(panels[i], i, document) : [];
        if (!panel.length && !buttons[i]) continue;
        cells.push([label, panel]);
      }
      if (!cells.length) return;
      const block = WebImporter.Blocks.createBlock(document, { name: "Tabs Persona", cells });
      element.replaceWith(block);
    } catch (e) {
    }
  }

  // tools/importer/parsers/accordion-boxed.js
  function cleanText4(el) {
    return (el && el.textContent || "").replace(/\s+/g, " ").trim();
  }
  function publicHref4(href) {
    if (!href) return href;
    const m = href.match(/^(?:https?:\/\/[^/]+)?\/content\/sok-wcm\/en(\/[^?#]*)?([?#].*)?$/i);
    if (!m) return href;
    let p = (m[1] || "/").replace(/\/+$/, "") || "/";
    if (p !== "/" && !/\.[a-z0-9]+$/i.test(p.split("/").pop())) p += ".html";
    return p + (m[2] || "");
  }
  function answerContent(panel) {
    if (!panel) return [];
    const texts = [...panel.querySelectorAll(".cmp-text")].filter((t) => !t.parentElement || !t.parentElement.closest(".cmp-text"));
    const sources = texts.length ? texts : [panel];
    const out = [];
    sources.forEach((src) => {
      [...src.childNodes].forEach((node) => {
        if (node.nodeType === 3) {
          const t = node.textContent.replace(/\s+/g, " ").trim();
          if (t) {
            const p = src.ownerDocument.createElement("p");
            p.textContent = t;
            out.push(p);
          }
          return;
        }
        if (node.nodeType !== 1) return;
        if (/^(SCRIPT|STYLE|BUTTON)$/.test(node.tagName)) return;
        if (!cleanText4(node) && !node.querySelector("img")) return;
        const clone = node.cloneNode(true);
        [...clone.querySelectorAll("a[href]")].forEach((a) => a.setAttribute("href", publicHref4(a.getAttribute("href"))));
        out.push(clone);
      });
    });
    return out;
  }
  function parse4(element, { document }) {
    if (!element || !element.isConnected) return;
    try {
      const items = [...element.querySelectorAll(".cmp-accordion__item")].filter((item) => item.closest(".cmp-accordion") === element);
      const cells = [];
      items.forEach((item) => {
        const button = item.querySelector(".cmp-accordion__button");
        const titleEl = item.querySelector(".cmp-accordion__title") || button || item.querySelector(".cmp-accordion__header");
        const question = cleanText4(titleEl);
        const panel = item.querySelector(".cmp-accordion__panel");
        const answer = answerContent(panel);
        if (!question && !answer.length) return;
        cells.push([question, answer]);
      });
      if (!cells.length) return;
      const block = WebImporter.Blocks.createBlock(document, { name: "Accordion Boxed", cells });
      element.replaceWith(block);
    } catch (e) {
    }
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

  // tools/importer/transformers/health-content.js
  var COUNTY_MAP_URL = "https://oklahoma.gov/health/locations/countymap.html";
  var VIRAL_VIEW_URL = "https://app.powerbigov.us/view?r=eyJrIjoiY2I0M2MwMDgtNDk2NS00NjhhLWIyZDItMDc0YWJlMGVmMjc3IiwidCI6IjlhMzA3ODY0LTNlOTgtNGYwOC1iOTBhLTcyOGI2MmNmMzJjNSJ9&pageName=1d1d354da0607a0e4447%22";
  function removeAll2(root, selector) {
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
  function removeComponent(el, wrapperClass) {
    if (!el) return;
    const wrap = wrapperClass ? el.closest(`.${wrapperClass}`) : null;
    (wrap && wrap.children.length === 1 ? wrap : el).remove();
  }
  function textOf(el) {
    return (el ? el.textContent : "").replace(/\s+/g, " ").trim();
  }
  function buttonParagraph(document, href, label, tag) {
    const a = document.createElement("a");
    a.href = href;
    a.textContent = label;
    const p = document.createElement("p");
    if (tag) {
      const fmt = document.createElement(tag);
      fmt.append(a);
      p.append(fmt);
    } else {
      p.append(a);
    }
    return p;
  }
  function transform2(hookName, element, payload) {
    if (hookName !== "beforeTransform") return;
    const document = payload && payload.document || element.ownerDocument;
    const root = element;
    removeAll2(root, "#main > div.sok-container-fluid");
    removeComponent(byId(root, "title-dad271b185"), "title");
    removeAll2(root, ".viral-snapshot");
    const contact = byId(root, "button-2acee17238");
    const contactItem = contact && contact.closest(".button");
    if (contactItem && contactItem.parentElement) {
      [...contactItem.parentElement.children].forEach((sib) => {
        if (sib.classList.contains("embed") && !sib.querySelector("iframe, img, video, h1, h2, h3, p, a")) sib.remove();
      });
    }
    const main = root.querySelector("#main") || root;
    removeAll2(main, 'script[src*="govdelivery"], iframe[src*="govdelivery"], [id^="prefix-overlay"], [class^="prefix-overlay"], [id*="govdelivery" i], [class*="govdelivery" i]');
    removeAll2(root, '#custom-greeting-bubble, df-messenger, [id^="ZN_"], .QSIFeedbackButton, [id^="QSIFeedbackButton"]');
    const county = root.querySelector("div.county-map");
    if (county) {
      const label = county.querySelector(".sok-health-county-map-label, h2");
      const h2 = document.createElement("h2");
      h2.textContent = textOf(label) || "Find your County Health Department";
      county.replaceChildren(h2, buttonParagraph(document, COUNTY_MAP_URL, "Choose Your County", "strong"));
    }
    const seasonal = byId(root, "container-db022b0081");
    if (seasonal) {
      const powerBi = byId(seasonal, "container-ed2eb95d98");
      if (powerBi) removeComponent(powerBi, "container");
      [...seasonal.querySelectorAll("iframe")].forEach((f) => {
        (f.closest(".embed") || f).remove();
      });
      removeComponent(byId(seasonal, "text-294efa6bf0"), "text");
      const btn = byId(root, "button-8f02282b17");
      const label = textOf(btn && (btn.querySelector(".cmp-button__text") || btn)) || "Viral View";
      const p = buttonParagraph(document, VIRAL_VIEW_URL, label, "strong");
      const text = byId(seasonal, "text-71d213f3bc");
      const anchor = text && (text.closest(".text") || text) || null;
      if (anchor && anchor.parentNode) anchor.after(p);
      else seasonal.append(p);
      if (btn) removeComponent(btn, "button");
    }
    const tabs = root.querySelector(".button-carousel-tabs");
    const tabsLabel = tabs && tabs.querySelector(".sok-button-tabs_label");
    if (tabs && tabsLabel) {
      const h2 = document.createElement("h2");
      h2.textContent = textOf(tabsLabel);
      tabs.before(h2);
      tabsLabel.remove();
    }
    if (contact && !contact.closest("strong, em, b, i")) {
      const strong = document.createElement("strong");
      contact.replaceWith(strong);
      strong.append(contact);
    }
  }

  // tools/importer/transformers/oklahoma-links.js
  var WORKSPACE_PAGES = ["/okdhs", "/ohca", "/health"];
  var LIVE_ORIGIN = "https://oklahoma.gov";
  var OK_HOSTS = ["oklahoma.gov", "www.oklahoma.gov"];
  var AUTHOR_PREFIX = /^\/content\/sok-wcm\/en(?=\/|$|\.html$)/i;
  function splitPath(path) {
    const m = path.match(/^([^?#]*)(.*)$/);
    return [m[1], m[2]];
  }
  function toPublicPath(pathname) {
    if (!AUTHOR_PREFIX.test(pathname)) return pathname;
    const p = pathname.replace(AUTHOR_PREFIX, "");
    if (p === "" || p === ".html") return "/";
    return p;
  }
  function workspacePage(pathname) {
    const p = pathname.replace(/\/+$/, "").replace(/\.html$/i, "");
    return WORKSPACE_PAGES.find((w) => w.toLowerCase() === p.toLowerCase()) || null;
  }
  function toLivePath(pathname) {
    if (pathname === "" || pathname === "/") return "/";
    if (/^\/content\/dam\//i.test(pathname)) return pathname;
    let p = pathname.replace(/\/+$/, "");
    if (p === "") return "/";
    const last = p.split("/").pop();
    if (!last.includes(".")) p += ".html";
    return p;
  }
  function resolvePath(rawPath) {
    const [pathname, suffix] = splitPath(rawPath);
    const publicPath = toPublicPath(pathname || "/");
    const ws = workspacePage(publicPath);
    if (ws) return ws + suffix;
    return `${LIVE_ORIGIN}${toLivePath(publicPath)}${suffix}`;
  }
  function rewriteHref(href) {
    if (!href) return null;
    const raw = href.trim();
    if (!raw || raw.startsWith("#") || /^(mailto|tel|javascript):/i.test(raw)) return null;
    if (raw.startsWith("/") && !raw.startsWith("//")) return resolvePath(raw);
    const abs = raw.match(/^((?:https?:)?\/\/)([^/?#]+)(.*)$/i);
    if (!abs) return null;
    const [, , host, rest] = abs;
    if (!OK_HOSTS.includes(host.toLowerCase().replace(/:\d+$/, ""))) return null;
    return resolvePath(rest.startsWith("/") ? rest : `/${rest}`);
  }
  function transform3(hookName, element, payload) {
    if (hookName !== "afterTransform") return;
    [...element.querySelectorAll("a[href]")].forEach((a) => {
      const href = a.getAttribute("href");
      const next = rewriteHref(href);
      if (next && next !== href) a.setAttribute("href", next);
    });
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
  function transform4(hookName, element, payload) {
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

  // tools/importer/import-health-home.js
  var PAGE_TEMPLATE = {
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
  var parsers = {
    "hero-search": parse,
    "cards-service-tile": parse2,
    "tabs-persona": parse3,
    "accordion-boxed": parse4
  };
  var sectionTransformers = [transform4];
  var fragmentTransformers = [];
  var lateTransformers = [...sectionTransformers, ...fragmentTransformers];
  var correctionTransformers = [];
  var transformers = [transform, transform2, transform3, ...lateTransformers, ...correctionTransformers];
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
  var import_health_home_default = {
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
  return __toCommonJS(import_health_home_exports);
})();
