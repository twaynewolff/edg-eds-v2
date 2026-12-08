/*
 * Embed (video) block.
 * One row: a video URL (YouTube, Vimeo or any iframe-able URL), optionally
 * preceded by a poster image. With a poster the video loads on click;
 * otherwise it loads lazily when scrolled into view.
 */

const wrap = (iframe) => `<div class="embed-video-frame">${iframe}</div>`;

const embedYoutube = (url, autoplay) => {
  const usp = new URLSearchParams(url.search);
  let vid = usp.get('v') || '';
  if (url.hostname.includes('youtu.be')) [, vid] = url.pathname.split('/');
  if (!vid && url.pathname.startsWith('/embed/')) [, , vid] = url.pathname.split('/');
  vid = encodeURIComponent(vid || '');
  const suffix = autoplay ? '&mute=1&autoplay=1' : '';
  const src = vid ? `https://www.youtube.com/embed/${vid}?rel=0${suffix}` : url.href;
  return wrap(`<iframe src="${src}" allow="autoplay; fullscreen; picture-in-picture; encrypted-media; accelerometer; gyroscope"
    allowfullscreen title="Content from YouTube" loading="lazy"></iframe>`);
};

const embedVimeo = (url, autoplay) => {
  const video = encodeURIComponent(url.pathname.split('/').filter(Boolean).pop() || '');
  const suffix = autoplay ? '?muted=1&autoplay=1' : '';
  return wrap(`<iframe src="https://player.vimeo.com/video/${video}${suffix}"
    allow="autoplay; fullscreen; picture-in-picture" allowfullscreen
    title="Content from Vimeo" loading="lazy"></iframe>`);
};

const embedDefault = (url) => wrap(`<iframe src="${url.href}" allowfullscreen allow="encrypted-media"
  title="Content from ${url.hostname}" loading="lazy"></iframe>`);

const EMBEDS = [
  { match: ['youtube', 'youtu.be'], type: 'youtube', render: embedYoutube },
  { match: ['vimeo'], type: 'vimeo', render: embedVimeo },
];

function loadEmbed(block, url, autoplay) {
  if (block.classList.contains('embed-video-is-loaded')) return;
  const config = EMBEDS.find((e) => e.match.some((m) => url.hostname.includes(m)));
  block.innerHTML = config ? config.render(url, autoplay) : embedDefault(url);
  if (config) block.classList.add(`embed-video-${config.type}`);
  block.classList.add('embed-video-is-loaded');
}

function findUrl(block) {
  const link = block.querySelector('a[href]');
  const candidate = link ? link.href : block.textContent.trim().split(/\s+/).find((t) => /^https?:\/\//.test(t));
  if (!candidate) return null;
  try {
    const url = new URL(candidate, window.location.href);
    return /^https?:$/.test(url.protocol) ? url : null;
  } catch (e) {
    return null;
  }
}

export default function decorate(block) {
  const url = findUrl(block);
  if (!url) return; // nothing to embed; leave authored content in place

  const placeholder = block.querySelector('picture');
  block.textContent = '';

  if (placeholder) {
    const wrapper = document.createElement('div');
    wrapper.className = 'embed-video-placeholder';
    wrapper.innerHTML = '<div class="embed-video-placeholder-play"><button type="button" title="Play" aria-label="Play video"></button></div>';
    wrapper.prepend(placeholder);
    wrapper.addEventListener('click', () => loadEmbed(block, url, true));
    block.append(wrapper);
  } else {
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) {
        observer.disconnect();
        loadEmbed(block, url, false);
      }
    });
    observer.observe(block);
  }
}
