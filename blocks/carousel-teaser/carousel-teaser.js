import { createOptimizedPicture } from '../../scripts/aem.js';

/**
 * Carousel (teaser) block.
 * Multi-item carousel: fixed-width teasers in a scrolling track; prev/next
 * buttons scroll one teaser at a time and wrap around at either end (like the
 * source AEM core carousel, whose arrows are never disabled).
 * Each row is one teaser: [image] | [heading + CTA link]. Either cell may be
 * missing; a single-cell row is classified by whether it holds a picture.
 */

let carouselId = 0;

function getStep(track) {
  const first = track.querySelector('.carousel-teaser-slide');
  if (!first) return track.clientWidth;
  const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
  return first.getBoundingClientRect().width + gap;
}

function updateButtons(block) {
  const track = block.querySelector('.carousel-teaser-slides');
  if (!track) return;
  const max = track.scrollWidth - track.clientWidth - 1;
  block.classList.toggle('carousel-teaser-static', max <= 0);
}

function scrollTrack(track, dir) {
  const max = track.scrollWidth - track.clientWidth - 1;
  if (dir > 0 && track.scrollLeft >= max) {
    track.scrollTo({ left: 0, behavior: 'smooth' });
  } else if (dir < 0 && track.scrollLeft <= 1) {
    track.scrollTo({ left: track.scrollWidth, behavior: 'smooth' });
  } else {
    track.scrollBy({ left: dir * getStep(track), behavior: 'smooth' });
  }
}

function updateVisibility(block) {
  const track = block.querySelector('.carousel-teaser-slides');
  const trackRect = track.getBoundingClientRect();
  block.querySelectorAll('.carousel-teaser-slide').forEach((slide) => {
    const r = slide.getBoundingClientRect();
    const visible = r.left >= trackRect.left - 2 && r.right <= trackRect.right + 2;
    slide.setAttribute('aria-hidden', !visible);
    slide.querySelectorAll('a, button').forEach((el) => {
      if (visible) el.removeAttribute('tabindex');
      else el.setAttribute('tabindex', '-1');
    });
  });
}

function createSlide(row, idx, id) {
  const slide = document.createElement('li');
  slide.className = 'carousel-teaser-slide';
  slide.id = `carousel-teaser-${id}-slide-${idx}`;
  slide.dataset.slideIndex = idx;

  const cells = [...row.querySelectorAll(':scope > div')];
  cells.forEach((cell) => {
    const isImage = cell.querySelector('picture') && !cell.textContent.trim();
    cell.className = isImage ? 'carousel-teaser-slide-image' : 'carousel-teaser-slide-content';
    if (cell.textContent.trim() || cell.querySelector('picture, img')) slide.append(cell);
  });

  const content = slide.querySelector('.carousel-teaser-slide-content');
  if (content) {
    const links = content.querySelectorAll('a');
    const cta = links[links.length - 1];
    if (cta && !cta.closest('h1, h2, h3, h4, h5, h6')) {
      const holder = cta.closest('p') || cta;
      holder.classList.add('carousel-teaser-slide-cta');
      holder.classList.remove('button-container');
      cta.classList.remove('button', 'primary', 'secondary');
    }
    const heading = content.querySelector('h1, h2, h3, h4, h5, h6');
    if (heading) {
      if (!heading.id) heading.id = `${slide.id}-title`;
      slide.setAttribute('aria-labelledby', heading.id);
    }
  }

  return slide;
}

export default function decorate(block) {
  carouselId += 1;
  const id = carouselId;
  block.id = `carousel-teaser-${id}`;
  block.setAttribute('role', 'region');
  block.setAttribute('aria-roledescription', 'Carousel');

  const track = document.createElement('ul');
  track.className = 'carousel-teaser-slides';

  [...block.querySelectorAll(':scope > div')].forEach((row, idx) => {
    const slide = createSlide(row, idx, id);
    if (slide.children.length) track.append(slide);
  });

  track.querySelectorAll('picture > img').forEach((img) => {
    const url = new URL(img.src, window.location.href);
    if (url.origin !== window.location.origin || /\.svg$/i.test(url.pathname)) return;
    img.closest('picture').replaceWith(createOptimizedPicture(img.src, img.alt, false, [{ width: '750' }]));
  });

  const container = document.createElement('div');
  container.className = 'carousel-teaser-slides-container';
  container.append(track);

  block.replaceChildren(container);

  if (track.children.length < 2) {
    block.classList.add('carousel-teaser-static');
    return;
  }

  const nav = document.createElement('div');
  nav.className = 'carousel-teaser-navigation-buttons';
  nav.innerHTML = `
    <button type="button" class="carousel-teaser-prev" aria-label="Previous Slide" aria-controls="${block.id}"></button>
    <button type="button" class="carousel-teaser-next" aria-label="Next Slide" aria-controls="${block.id}"></button>
  `;
  container.append(nav);

  nav.querySelector('.carousel-teaser-prev').addEventListener('click', () => scrollTrack(track, -1));
  nav.querySelector('.carousel-teaser-next').addEventListener('click', () => scrollTrack(track, 1));

  let ticking = false;
  const refresh = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      updateButtons(block);
      updateVisibility(block);
    });
  };
  track.addEventListener('scroll', refresh, { passive: true });
  // decorate runs while the page is still hidden (0px layout), so re-measure
  // whenever the track gets / changes size instead of once on the next frame
  if (window.ResizeObserver) new ResizeObserver(refresh).observe(track);
  else window.addEventListener('resize', refresh);
  requestAnimationFrame(refresh);
}
