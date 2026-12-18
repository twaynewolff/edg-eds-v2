/*
 * Hero (search) block.
 * Split hero: text column (h1, a search link turned into a GET form, a
 * "Popular:" label + chip links) and a media column (a link to an .mp4/.webm
 * rendered as a muted, looping autoplay <video>, or an authored image).
 * Rows/cells may come in any order; the block finds each part by content.
 */

const VIDEO_RE = /\.(mp4|webm|ogv|mov)$/i;
const SEARCH_RE = /(^|\/)search(\.html?)?\/?$/i;
// source shows the media column only on desktop (AEM grid default breakpoint)
const VIDEO_QUERY = '(width > 1200px)';
const CHEVRON = {
  prev: 'M9.4 233.4c-12.5 12.5-12.5 32.8 0 45.3l192 192c12.5 12.5 32.8 12.5 45.3 0s12.5-32.8 0-45.3L77.3 256 246.6 86.6c12.5-12.5 12.5-32.8 0-45.3s-32.8-12.5-45.3 0l-192 192z',
  next: 'M310.6 233.4c12.5 12.5 12.5 32.8 0 45.3l-192 192c-12.5 12.5-32.8 12.5-45.3 0s-12.5-32.8 0-45.3L242.7 256 73.4 86.6c-12.5-12.5-12.5-32.8 0-45.3s32.8-12.5 45.3 0l192 192z',
};

let formCount = 0;

function toUrl(href) {
  try {
    return new URL(href, window.location.href);
  } catch (e) {
    return null;
  }
}

function isVideoLink(a) {
  const url = toUrl(a.getAttribute('href') || '');
  return !!url && VIDEO_RE.test(url.pathname);
}

function isSearchLink(a) {
  const url = toUrl(a.getAttribute('href') || '');
  return !!url && /^https?:$/.test(url.protocol) && SEARCH_RE.test(url.pathname);
}

function buildSearchForm(link) {
  const url = toUrl(link.getAttribute('href'));
  if (!url) return null;
  formCount += 1;
  const id = `hero-search-input-${formCount}`;
  const placeholder = link.textContent.trim() || 'Search';

  const form = document.createElement('form');
  form.className = 'hero-search-form';
  form.setAttribute('role', 'search');
  form.method = 'get';
  form.action = `${url.origin}${url.pathname}`;

  const label = document.createElement('label');
  label.className = 'hero-search-label';
  label.htmlFor = id;
  label.textContent = placeholder;

  const input = document.createElement('input');
  input.type = 'search';
  input.name = 'q';
  input.id = id;
  input.placeholder = placeholder;
  input.autocomplete = 'off';

  const button = document.createElement('button');
  button.type = 'submit';
  button.className = 'hero-search-submit';
  button.setAttribute('aria-label', 'Search');

  // keep any extra query params of the authored link (except q) as hidden fields
  url.searchParams.forEach((value, name) => {
    if (name === 'q') return;
    const hidden = document.createElement('input');
    hidden.type = 'hidden';
    hidden.name = name;
    hidden.value = value;
    form.append(hidden);
  });

  form.append(label, input, button);
  return form;
}

function buildVideo(link) {
  const url = toUrl(link.getAttribute('href'));
  if (!url) return null;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const wrapper = document.createElement('div');
  wrapper.className = 'hero-search-video';

  const video = document.createElement('video');
  video.muted = true;
  video.setAttribute('muted', '');
  video.loop = true;
  video.playsInline = true;
  video.setAttribute('playsinline', '');
  video.preload = 'none';
  video.setAttribute('aria-label', link.textContent.trim() || 'Video');
  if (reduceMotion) {
    video.controls = true;
  } else {
    video.autoplay = true;
  }
  wrapper.append(video);

  // pause/play toggle (autoplaying motion must be stoppable)
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'hero-search-video-toggle';
  const setState = () => {
    const playing = !video.paused;
    toggle.setAttribute('aria-label', playing ? 'Pause video' : 'Play video');
    toggle.classList.toggle('is-playing', playing);
  };
  toggle.addEventListener('click', () => {
    if (video.paused) video.play().catch(() => {});
    else video.pause();
  });
  video.addEventListener('play', setState);
  video.addEventListener('pause', setState);
  setState();
  if (!reduceMotion) wrapper.append(toggle);

  // the media column is hidden on phones: only load the file when it is shown
  const mq = window.matchMedia(VIDEO_QUERY);
  const load = () => {
    if (!mq.matches || video.src) return;
    video.src = url.href;
    if (!reduceMotion) video.play().catch(() => setState());
  };
  load();
  mq.addEventListener('change', load);

  return wrapper;
}

function buildPopular(text, searchLink) {
  const chips = [...text.querySelectorAll('a[href]')]
    .filter((a) => a !== searchLink && !a.closest('h1, h2, h3, h4, h5, h6'));
  if (!chips.length) return null;

  // a bold label (e.g. "Popular:") that is not itself a link
  const label = [...text.querySelectorAll('strong, b')]
    .find((el) => !el.querySelector('a') && !el.closest('a') && el.textContent.trim());

  const popular = document.createElement('div');
  popular.className = 'hero-search-popular';
  if (label) {
    const span = document.createElement('span');
    span.className = 'hero-search-popular-label';
    span.textContent = label.textContent.trim();
    popular.append(span);
  }

  const list = document.createElement('ul');
  list.className = 'hero-search-chips';
  const first = label || chips[0];
  const placeholder = document.createComment('hero-search-popular');
  (first.closest('ul, ol') || first.closest('p') || first).before(placeholder);

  chips.forEach((a) => {
    a.classList.remove('button', 'primary', 'secondary', 'accent');
    const li = document.createElement('li');
    li.append(a);
    list.append(li);
  });
  if (label) label.remove();

  // drop paragraphs/lists left empty (or holding only separators), innermost first
  [...text.querySelectorAll('p, li, ul, ol')].reverse().forEach((el) => {
    if (el.textContent.replace(/[\s,|•·]/g, '') || el.querySelector('picture, img, video, a, form')) return;
    el.remove();
  });

  // prev/next arrows scroll the chip row; edge fades show which side has more
  const arrow = (dir) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `hero-search-arrow hero-search-arrow-${dir}`;
    button.setAttribute('aria-label', dir === 'prev' ? 'Scroll popular links left' : 'Scroll popular links right');
    button.hidden = true;
    button.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 512" aria-hidden="true" focusable="false"><path d="${CHEVRON[dir]}"/></svg>`;
    button.addEventListener('click', () => {
      const step = Math.max(list.clientWidth / 2, 100);
      list.scrollBy({ left: dir === 'prev' ? -step : step, behavior: 'smooth' });
    });
    return button;
  };
  const prev = arrow('prev');
  const next = arrow('next');
  const update = () => {
    const max = list.scrollWidth - list.clientWidth;
    const atStart = list.scrollLeft <= 1;
    const atEnd = list.scrollLeft >= max - 1;
    prev.hidden = max <= 1 || atStart;
    next.hidden = max <= 1 || atEnd;
    list.classList.toggle('fade-start', max > 1 && !atStart);
    list.classList.toggle('fade-end', max > 1 && !atEnd);
  };
  list.addEventListener('scroll', update, { passive: true });
  if (window.ResizeObserver) new ResizeObserver(update).observe(list);
  else window.addEventListener('resize', update);

  popular.append(prev, list, next);
  if (placeholder.isConnected) placeholder.replaceWith(popular);
  else text.append(popular);
  return popular;
}

export default function decorate(block) {
  const cells = [...block.querySelectorAll(':scope > div > div')];
  const videoLink = [...block.querySelectorAll('a[href]')].find(isVideoLink);
  const isText = (c) => !!c.querySelector('h1, h2, h3');
  let mediaCell = (videoLink && cells.find((c) => c.contains(videoLink)))
    || cells.find((c) => c.querySelector('picture, img') && !isText(c));
  if (mediaCell && isText(mediaCell)) mediaCell = null; // single-cell authoring
  const textCell = cells.find((c) => c !== mediaCell && isText(c))
    || cells.find((c) => c !== mediaCell && c.textContent.trim());

  const content = document.createElement('div');
  content.className = 'hero-search-content';
  const media = document.createElement('div');
  media.className = 'hero-search-media';

  // media: a video link becomes a <video>; otherwise the first authored image
  if (videoLink) {
    const video = buildVideo(videoLink);
    if (video) {
      media.append(video);
      // a missing or blocked file must not leave an empty box with a dead play button
      video.querySelector('video').addEventListener('error', () => {
        media.remove();
        block.classList.remove('hero-search-has-media');
      });
      const holder = videoLink.closest('p, li') || videoLink;
      if (holder.textContent.trim() === videoLink.textContent.trim()) holder.remove();
      else videoLink.remove();
    }
  } else if (mediaCell) {
    const picture = mediaCell.querySelector('picture') || mediaCell.querySelector('img');
    if (picture) media.append(picture);
  }

  if (textCell) {
    const searchLink = [...textCell.querySelectorAll('a[href]')].find(isSearchLink);
    if (searchLink) {
      const form = buildSearchForm(searchLink);
      if (form) {
        const holder = searchLink.closest('p, li') || searchLink;
        if (holder.textContent.trim() === searchLink.textContent.trim()) holder.replaceWith(form);
        else searchLink.replaceWith(form);
      }
    }
    buildPopular(textCell, searchLink);
    content.append(...textCell.childNodes);
  }

  // any other authored text cells are kept in the text column
  cells.filter((c) => c !== textCell && c !== mediaCell && c.textContent.trim())
    .forEach((c) => content.append(...c.childNodes));

  block.replaceChildren(content);
  if (media.children.length) {
    block.append(media);
    block.classList.add('hero-search-has-media');
  }
}
