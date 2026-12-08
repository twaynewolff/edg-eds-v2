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

  // tools/importer/import-ohca-home.js
  var import_ohca_home_exports = {};
  __export(import_ohca_home_exports, {
    default: () => import_ohca_home_default
  });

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
  function parse(element, { document }) {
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

  // tools/importer/parsers/cards-quick-links.js
  var KNOWN_ICONS = {
    "button-7daabafe15": { card: "user", button: "user" },
    // SoonerCare
    "button-d6e308c0eb": { card: "id-badge", button: "info-circle" },
    // SoonerSelect
    "button-5311495e44": { card: "users", button: "users" },
    // Providers
    "button-75b9c36c59": { card: "heartbeat", button: "cog" }
    // Resources
  };
  var FA_MODIFIER = /^fa-(solid|regular|light|thin|duotone|brands|sharp|fw|lg|xs|sm|[1-9]?x|spin|pulse|border|pull-left|pull-right|inverse|stack|stack-1x|stack-2x)$/;
  function isCard(el) {
    return !!(el && el.nodeType === 1 && el.classList && el.classList.contains("card") && el.classList.contains("card--plain"));
  }
  function cardsIn(el) {
    if (!el || el.nodeType !== 1) return [];
    if (isCard(el)) return [el];
    return [...el.querySelectorAll(".card.card--plain")];
  }
  function faIcon(i) {
    if (!i || !i.classList) return "";
    const name = [...i.classList].find((c) => c.startsWith("fa-") && !FA_MODIFIER.test(c));
    return name ? name.slice(3).toLowerCase() : "";
  }
  function cleanText2(text) {
    return (text || "").replace(/ /g, " ").replace(/\s+/g, " ").trim();
  }
  function buildLinkParagraph(p, document) {
    const links = [...p.querySelectorAll("a[href]")];
    const para = document.createElement("p");
    if (!links.length) {
      const text = cleanText2(p.textContent);
      if (!text) return null;
      para.textContent = text;
      return para;
    }
    links.forEach((link, idx) => {
      const a = document.createElement("a");
      a.href = link.getAttribute("href");
      a.textContent = cleanText2(link.textContent) || link.getAttribute("title") || link.getAttribute("href");
      if (link.getAttribute("title")) a.title = link.getAttribute("title");
      if (idx) para.append(document.createTextNode(" "));
      para.append(a);
    });
    return para;
  }
  function buildRow(cardEl, document) {
    const card = cardEl.querySelector(".cmp-card") || cardEl;
    const button = card.querySelector(".button a.cmp-button[href]") || card.querySelector(".button a[href]");
    const known = button && KNOWN_ICONS[button.id] || {};
    const iconWrap = card.querySelector(".cmp-card__icon");
    let iconCell = "";
    const cardIcon = faIcon(iconWrap && iconWrap.querySelector("i")) || known.card || "";
    const iconImg = iconWrap && iconWrap.querySelector("img");
    if (cardIcon) {
      const p = document.createElement("p");
      p.textContent = `:${cardIcon}:`;
      iconCell = p;
    } else if (iconImg && iconImg.getAttribute("src")) {
      const img = document.createElement("img");
      img.src = iconImg.getAttribute("src");
      if (iconImg.getAttribute("alt")) img.alt = iconImg.getAttribute("alt");
      iconCell = img;
    }
    const text = [];
    const headingWrap = card.querySelector(".cmp-card__heading") || card;
    const heading = headingWrap.querySelector("h1, h2, h3, h4, h5, h6");
    const title = heading ? cleanText2(heading.textContent) : "";
    if (title) {
      const h2 = document.createElement("h2");
      h2.textContent = title;
      text.push(h2);
    }
    [...headingWrap.querySelectorAll("p, li")].forEach((p) => {
      if (p.closest(".button")) return;
      if (p.tagName === "P" && p.closest("li")) return;
      const para = buildLinkParagraph(p, document);
      if (para) text.push(para);
    });
    if (button) {
      const label = button.querySelector(".cmp-button__text");
      const a = document.createElement("a");
      a.href = button.getAttribute("href");
      a.textContent = cleanText2((label || button).textContent) || title || button.getAttribute("href");
      const strong = document.createElement("strong");
      strong.append(a);
      const p = document.createElement("p");
      const btnIcon = faIcon(button.querySelector(".cmp-button__font-icon i") || button.querySelector("i")) || known.button || "";
      if (btnIcon) p.append(document.createTextNode(`:${btnIcon}: `));
      p.append(strong);
      text.push(p);
    }
    if (!iconCell && !text.length) return null;
    return [iconCell, text];
  }
  function parse2(element, { document }) {
    if (!element || !element.parentElement || !element.isConnected) return;
    try {
      let unit = element;
      for (let depth = 0; depth < 6; depth += 1) {
        const parent = unit.parentElement;
        if (!parent || parent.tagName === "MAIN" || parent.tagName === "BODY") break;
        if (cardsIn(parent).length > 1) break;
        unit = parent;
      }
      let first = unit;
      while (cardsIn(first.previousElementSibling).length) first = first.previousElementSibling;
      const cards = [];
      for (let el = first; el && cardsIn(el).length; el = el.nextElementSibling) {
        cardsIn(el).forEach((c) => {
          if (!cards.includes(c)) cards.push(c);
        });
      }
      if (!cards.includes(element)) cards.unshift(element);
      const cells = [];
      cards.forEach((card) => {
        const row = buildRow(card, document);
        if (row) cells.push(row);
      });
      if (!cells.length) return;
      const block = WebImporter.Blocks.createBlock(document, { name: "cards-quick-links", cells });
      cards[0].replaceWith(block);
      cards.slice(1).forEach((card) => card.remove());
    } catch (e) {
    }
  }

  // tools/importer/parsers/cards-ruled.js
  var HEADINGS = "h1, h2, h3, h4, h5, h6";
  function isItem(el) {
    return !!(el && el.nodeType === 1 && el.classList && el.classList.contains("responsivegrid") && el.querySelector(HEADINGS) && el.querySelector(".cmp-text p"));
  }
  function cleanText3(text) {
    return (text || "").replace(/ /g, " ").replace(/\s+/g, " ").trim();
  }
  function itemButtons(item) {
    return [...item.querySelectorAll("a.cmp-button[href], .button a[href]")].filter((a, idx, all) => all.indexOf(a) === idx);
  }
  function buildButtonParagraph(link, document) {
    const label = link.querySelector(".cmp-button__text");
    const text = cleanText3((label || link).textContent) || link.getAttribute("href");
    const a = document.createElement("a");
    a.href = link.getAttribute("href");
    a.textContent = text;
    const p = document.createElement("p");
    const fmt = link.parentElement && /^(STRONG|B|EM|I)$/.test(link.parentElement.tagName) ? document.createElement(link.parentElement.tagName.toLowerCase()) : null;
    if (fmt) {
      fmt.append(a);
      p.append(fmt);
    } else {
      p.append(a);
    }
    return p;
  }
  function buildCell(item, document) {
    const cell = [];
    const buttons = itemButtons(item);
    const heading = item.querySelector(HEADINGS);
    const title = heading ? cleanText3(heading.textContent) : "";
    if (title) {
      const h3 = document.createElement("h3");
      h3.textContent = title;
      cell.push(h3);
    }
    [...item.querySelectorAll(".cmp-text p, .cmp-text ul, .cmp-text ol")].forEach((node) => {
      if (node.closest("li") && node.tagName === "P") return;
      if (buttons.some((b) => node.contains(b))) return;
      if (heading && heading.contains(node)) return;
      if (!cleanText3(node.textContent) && !node.querySelector("img")) return;
      const clone = document.createElement(node.tagName.toLowerCase());
      clone.innerHTML = node.innerHTML.replace(/&nbsp;/g, " ").trim().replace(/^(\s*<br\s*\/?>)+/i, "").replace(/(<br\s*\/?>\s*)+$/i, "");
      cell.push(clone);
    });
    return cell;
  }
  function parse3(element, { document }) {
    if (!element || !element.parentElement || !element.isConnected) return;
    try {
      let first = element;
      while (isItem(first.previousElementSibling)) first = first.previousElementSibling;
      const items = [];
      for (let el = first; isItem(el); el = el.nextElementSibling) items.push(el);
      if (!items.includes(element)) {
        items.length = 0;
        items.push(element);
        first = element;
      }
      const cells = [];
      const moved = [];
      items.forEach((item) => {
        const cell = buildCell(item, document);
        if (cell.length) cells.push([cell]);
        itemButtons(item).forEach((link) => moved.push(buildButtonParagraph(link, document)));
      });
      if (!cells.length) return;
      const block = WebImporter.Blocks.createBlock(document, { name: "cards-ruled", cells });
      first.replaceWith(block);
      items.slice(1).forEach((item) => item.remove());
      let anchor = block;
      moved.forEach((p) => {
        anchor.after(p);
        anchor = p;
      });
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

  // tools/importer/transformers/ohca-content.js
  var WORKSPACE_PAGES = ["/okdhs", "/ohca"];
  var LIVE_ORIGIN = "https://oklahoma.gov";
  var OK_HOSTS = ["oklahoma.gov", "www.oklahoma.gov"];
  var LOGO_IDS = [
    "image-b32c3799cc",
    "image-b1d8c454c4",
    "image-3689acdf74",
    "image-60f8f2839d",
    "image-1bbf97c4b5",
    "image-ce481a9c4b"
  ];
  function removeAll2(root, selector) {
    let nodes = [];
    try {
      nodes = [...root.querySelectorAll(selector)];
    } catch (e) {
      return;
    }
    nodes.forEach((n) => n.remove());
  }
  function removeComponent(el, wrapperClass) {
    if (!el) return;
    const wrap = wrapperClass ? el.closest(`.${wrapperClass}`) : null;
    (wrap && wrap.children.length === 1 ? wrap : el).remove();
  }
  function byId(root, id) {
    return root.querySelector(`#${id}`);
  }
  function splitPath(path) {
    const m = path.match(/^([^?#]*)(.*)$/);
    return [m[1], m[2]];
  }
  function workspacePage(pathname) {
    const p = pathname.replace(/\.html$/i, "").replace(/\/+$/, "");
    return WORKSPACE_PAGES.find((w) => w.toLowerCase() === p.toLowerCase()) || null;
  }
  function toLivePath(pathname) {
    if (pathname === "" || pathname === "/") return "/";
    if (pathname.startsWith("/content/dam/")) return pathname;
    let p = pathname.replace(/\/+$/, "");
    const last = p.split("/").pop();
    if (!last.includes(".")) p += ".html";
    return p;
  }
  function rewriteHref(href) {
    if (!href) return null;
    const raw = href.trim();
    if (!raw || raw.startsWith("#") || /^(mailto|tel|javascript):/i.test(raw)) return null;
    if (raw.startsWith("/") && !raw.startsWith("//")) {
      const [pathname2, suffix2] = splitPath(raw);
      const ws2 = workspacePage(pathname2);
      if (ws2) return ws2 + suffix2;
      return `${LIVE_ORIGIN}${toLivePath(pathname2)}${suffix2}`;
    }
    const abs = raw.match(/^((?:https?:)?\/\/)([^/?#]+)(.*)$/i);
    if (!abs) return null;
    const [, scheme, host, rest] = abs;
    if (!OK_HOSTS.includes(host.toLowerCase())) return null;
    const [pathname, suffix] = splitPath(rest);
    const ws = workspacePage(pathname);
    if (ws) return ws + suffix;
    const proto = scheme === "//" ? "https://" : scheme;
    return `${proto}${host}${toLivePath(pathname)}${suffix}`;
  }
  function transform2(hookName, element, payload) {
    const document = payload && payload.document || element.ownerDocument;
    const root = element;
    if (hookName === "beforeTransform") {
      removeAll2(root, "#main > div.sok-container-fluid");
      [...root.querySelectorAll(".card.card--plain")].forEach((plain) => {
        const grid = plain.parentElement;
        if (!grid) return;
        [...grid.children].forEach((sib) => {
          if (sib.classList.contains("card") && !sib.classList.contains("card--plain")) sib.remove();
        });
      });
      removeComponent(byId(root, "image-94111e4869"), "image");
      removeComponent(byId(root, "image-22c054bd54"), "image");
      removeAll2(root, "#custom-greeting-bubble, df-messenger, #ZN_BPr8bwxhQSyqAgh, .QSIFeedbackButton");
      const alert = byId(root, "agency-alert");
      if (alert && !alert.closest("header, .cmp-agency-header-wrapper")) alert.remove();
      const headingText = byId(root, "text-1c9c3256db");
      if (headingText) {
        const h4 = headingText.querySelector("h4");
        if (h4) {
          const h2 = document.createElement("h2");
          h2.textContent = h4.textContent.replace(/\s+/g, " ").trim() || "Things to know";
          h4.replaceWith(h2);
        }
      }
      const listA = byId(root, "text-15b4415307");
      const listB = byId(root, "text-99d64d5e2d");
      const ulA = listA && listA.querySelector("ul");
      const ulB = listB && listB.querySelector("ul");
      if (ulA && ulB) {
        [...ulB.children].forEach((li) => ulA.append(li));
        removeComponent(listB, "text");
      }
      const more = byId(root, "button-c71d56dd3f");
      if (more) {
        const a = document.createElement("a");
        a.href = more.getAttribute("href");
        const label = more.querySelector(".cmp-button__text");
        a.textContent = (label || more).textContent.replace(/\s+/g, " ").trim();
        const p = document.createElement("p");
        p.append(a);
        more.replaceWith(p);
      }
      const sep = byId(root, "separator-d43284cb37");
      if (sep) sep.querySelectorAll("hr").forEach((hr) => hr.remove());
      const logos = LOGO_IDS.map((id) => byId(root, id)).filter(Boolean);
      if (logos.length) {
        const p = document.createElement("p");
        logos.forEach((logo) => {
          const img = logo.querySelector("img");
          if (!img) return;
          const link = img.closest("a");
          if (link && logo.contains(link)) {
            const a = document.createElement("a");
            a.href = link.getAttribute("href");
            a.append(img);
            p.append(a);
          } else {
            p.append(img);
          }
        });
        const first = logos[0].closest(".image") || logos[0];
        first.before(p);
        logos.forEach((logo) => removeComponent(logo, "image"));
      }
    }
    if (hookName === "afterTransform") {
      [...root.querySelectorAll("a[href]")].forEach((a) => {
        const next = rewriteHref(a.getAttribute("href"));
        if (next && next !== a.getAttribute("href")) a.setAttribute("href", next);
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
  function transform3(hookName, element, payload) {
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

  // tools/importer/import-ohca-home.js
  var PAGE_TEMPLATE = {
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
  var parsers = {
    "cards-service-tile": parse,
    "cards-quick-links": parse2,
    "cards-ruled": parse3
  };
  var sectionTransformers = [transform3];
  var fragmentTransformers = [];
  var lateTransformers = [...sectionTransformers, ...fragmentTransformers];
  var correctionTransformers = [];
  var transformers = [transform, transform2, ...lateTransformers, ...correctionTransformers];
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
  var import_ohca_home_default = {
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
  return __toCommonJS(import_ohca_home_exports);
})();
