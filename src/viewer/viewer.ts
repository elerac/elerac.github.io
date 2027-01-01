import { gestures } from './gestures';
import { anchored, clamp, pose, spring, thumbnail, type Pose } from './motion';
import { discardFrame, previewSource, requestImage, type Frame } from './images';
import { metadata, number, plainClick, saveData, type Photo } from './photos';

const dialog = document.querySelector<HTMLDialogElement>('.viewer')!;
const get = <T extends HTMLElement = HTMLElement>(selector: string) => dialog.querySelector<T>(selector)!;
const screen = get('.screen');
const fullscreen = get<HTMLButtonElement>('.fullscreen');
const canvas = get('.canvas');
const shade = get('.shade');
const panel = get('#photo-info');
const details = get('.details');
const capture = get('.capture');
const grip = get('.grip');
const counter = dialog.querySelector<HTMLElement>('.counter');
const chrome = get('.chrome');
const previous = get<HTMLButtonElement>('.previous');
const next = get<HTMLButtonElement>('.next');
const info = get('.info');
const series = get<HTMLAnchorElement>('.series-link, .album-link');
const seriesTitle = series.querySelector('span')!;
const status = get('[role="status"]');
const close = get('.close');
const photos: Photo[] = [...dialog.querySelectorAll<HTMLTemplateElement>('template[data-photo]')]
  .map(info => ({ ...JSON.parse(info.dataset.photo!), info }));
const byPath = new Map(photos.map(p => [p.href, p]));
const gallery = document.querySelector<HTMLElement>('[data-gallery]')?.dataset.gallery;
const galleryMetadata = gallery ? JSON.parse(gallery) : undefined;
const thumbnails = new Map<Photo, HTMLAnchorElement>();
const frames = new Map<Photo, Frame>();
let sequence: Photo[];
let index: number;
let source: HTMLImageElement;
let direct = false;
let closing = false;
let backing = false;
let sliding = false;
let boundsRect: DOMRect;
let sheet = false;
let panelSize = 0;
let infoOpen = false;
let idleTimer = 0;
let scrollMode: ScrollRestoration;

function current() { return sequence[index]; }
function active() { return dialog.open && !closing && !backing; }
function measure() {
  boundsRect = canvas.getBoundingClientRect();
  sheet = getComputedStyle(panel).getPropertyValue('--sheet').trim() === '1';
  const rect = panel.getBoundingClientRect();
  panelSize = sheet ? rect.height : rect.width;
}
function area(progress = Number(infoOpen)) {
  const space = panelSize * progress;
  return {
    width: boundsRect.width - (sheet ? 0 : space),
    height: Math.max(1, boundsRect.height - (sheet ? space : 0)),
  };
}
function slideDistance() { return area().width + 16; }
function fit(p = current(), progress = Number(infoOpen)) {
  const { width, height } = area(progress);
  return pose(boundsRect.left + width / 2, boundsRect.top + height / 2,
    Math.min(width, height * p.width / p.height, p.width), 1, progress);
}
function origin() {
  const style = getComputedStyle(source);
  const [x, y] = style.objectPosition.split(' ').map(value => parseFloat(value) / 100);
  return thumbnail(source.getBoundingClientRect(), current().width / current().height,
    style.objectFit === 'cover', x, y);
}
function limit(p: Pose) {
  const base = fit();
  const { width, height } = area();
  const dx = Math.max(0, (p.width - width) / 2);
  const dy = Math.max(0, (p.width * current().height / current().width - height) / 2);
  return pose(clamp(p.x, base.x - dx, base.x + dx), clamp(p.y, base.y - dy, base.y + dy), p.width, 1, base.info);
}
function paint(photo: Photo, p: Pose) {
  const image = frames.get(photo)?.image;
  if (!image) return;
  const x = p.x - p.width / 2;
  const y = p.y - p.width * photo.height / photo.width / 2;
  image.style.transform = `translate3d(${x}px,${y}px,0) scale(${p.width / parseFloat(image.style.width)})`;
  if (p.top || p.right || p.bottom || p.left) {
    image.style.clipPath = `inset(${p.top}% ${p.right}% ${p.bottom}% ${p.left}%)`;
  } else if (image.style.clipPath) image.style.removeProperty('clip-path');
}
let lastOpacity = 1;
let lastInfo = -1;
function draw(p: Pose) {
  const opacity = clamp(p.opacity, 0, 1);
  // Don't invalidate the whole dialog's inherited styles during a pan.
  if (lastOpacity !== opacity) {
    shade.style.opacity = String(opacity);
    lastOpacity = opacity;
    chrome.style.opacity = String(clamp((opacity - .6) * 2.5, 0, 1));
  }
  // Share one spring with the photograph. Only composite transforms while
  // the panel moves, without resizing the layout at every pointer event.
  const progress = clamp(p.info, 0, 1);
  if (lastInfo !== progress) {
    lastInfo = progress;
    const offset = (1 - progress) * panelSize;
    const shift = -progress * panelSize;
    panel.style.transform = sheet ? `translateY(${offset}px)` : `translateX(${offset}px)`;
    next.style.transform = sheet ? '' : `translateX(${shift}px)`;
  }
  paint(current(), p);
  const base = fit();
  const offset = p.x - base.x;
  const aligned = !closing && p.info === base.info && Math.abs(p.width - base.width) <= .1 && p.opacity >= .999;
  for (const step of [-1, 1]) {
    const photo = sequence[index + step];
    const image = frames.get(photo)?.image;
    if (!image) continue;
    const hidden = !aligned || offset * step >= 0;
    if (image.hidden !== hidden) {
      // A lazy thumbnail may have loaded since we prepared the neighbor.
      if (!hidden && !image.src) {
        const src = thumbnails.get(photo)?.querySelector('img')?.currentSrc;
        if (src) image.src = src;
      }
      image.hidden = hidden;
    }
    if (!hidden) paint(photo, { ...fit(photo), x: p.x + step * slideDistance() });
  }
}
const motion = spring(draw);

function mount(photo: Photo, image: HTMLImageElement) {
  const frame = frames.get(photo);
  // Size the composited layer to the selected resource, not the original
  // 3840px file at device pixel ratio. Keep the exact aspect during swaps.
  if (frame?.image !== image) {
    const width = parseFloat(image.sizes) || fit(photo).width;
    image.style.width = width + 'px';
    image.style.height = (width * photo.height / photo.width) + 'px';
    image.draggable = false;
    image.alt = photo.alt;
    if (frame) {
      frame.image.replaceWith(image);
      frame.image = image;
    } else {
      frames.set(photo, { image });
      canvas.append(image);
    }
  }
  const selected = photo === current();
  if (image.hidden === selected) image.hidden = !selected;
  image.toggleAttribute('data-current', selected);
  image.ariaHidden = selected ? null : 'true';
}
function failure(photo: Photo) {
  if (photo !== current() || !active() || dialog.querySelector('.failure')) return;
  const message = document.createElement('div');
  message.className = 'failure';
  message.setAttribute('role', 'alert');
  const retry = document.createElement('button');
  retry.textContent = 'Try again';
  retry.addEventListener('click', () => {
    message.remove();
    // A retry can arrive while the thumbnail is still expanding.
    void sharpen(photo, (motion.destination ?? motion.current).width);
  });
  message.append('Higher resolution unavailable. ', retry);
  screen.append(message);
}
async function sharpen(photo: Photo, width: number) {
  const frame = frames.get(photo)!;
  const image = requestImage(frame, photo, width, photo === current());
  if (!image) return;
  try {
    await image.decode();
  } catch {
    if (frames.get(photo)?.request === image) {
      frame.request = undefined;
      failure(photo);
    }
    return;
  }
  // A fast swipe or another zoom may have superseded this request.
  if (frames.get(photo)?.request !== image) return;
  if (photo === current()) dialog.querySelector('.failure')?.remove();
  const visible = !frame.image.hidden;
  mount(photo, image);
  if (visible) draw(motion.current);
}
function prepare() {
  const nearby = [current(), sequence[index - 1], sequence[index + 1]].filter(Boolean);
  for (const [photo, frame] of frames) {
    if (nearby.includes(photo)) continue;
    discardFrame(frame);
    frames.delete(photo);
  }
  for (const photo of nearby) {
    const selected = photo === current();
    const preview = frames.get(photo)?.image ?? new Image();
    if (!preview.src) {
      const thumb = thumbnails.get(photo)?.querySelector('img');
      const src = previewSource(photo, thumb?.currentSrc, selected);
      if (src) preview.src = src;
    }
    mount(photo, preview);
    if (selected || !saveData) void sharpen(photo, fit(photo).width);
  }
}

function hideControls() {
  clearTimeout(idleTimer);
  if (active() && !infoOpen) dialog.setAttribute('data-idle', '');
}
function showControls(keepVisible = false) {
  clearTimeout(idleTimer);
  dialog.removeAttribute('data-idle');
  if (!keepVisible && active() && !infoOpen) idleTimer = window.setTimeout(hideControls, 2200);
}
function toggleControls() {
  if (dialog.hasAttribute('data-idle')) showControls();
  else hideControls();
}
function fillPanel() {
  capture.replaceChildren(current().info.content.cloneNode(true));
  details.scrollTop = 0;
}
function previewInfo(progress: number) {
  if (!capture.firstChild) fillPanel();
  return fit(current(), progress);
}
function setInfo(enabled: boolean) {
  if (!active()) return;
  reset();
  if (enabled && !capture.firstChild) fillPanel();
  infoOpen = enabled;
  info.ariaExpanded = String(enabled);
  if (!enabled && panel.contains(document.activeElement)) info.focus({ preventScroll: true });
  panel.inert = !enabled;
  showControls();
  zoomState(false);
  sliding = false;
  const target = fit();
  motion.frameInfo(target);
  if (!enabled) void sharpen(current(), target.width);
}
function revealSource() {
  const rect = source.getBoundingClientRect();
  if (rect.top < 0 || rect.bottom > innerHeight) {
    window.scrollBy({ top: (rect.top + rect.bottom - innerHeight) / 2, behavior: 'instant' });
  }
}
function select(sync: boolean) {
  const p = current();
  source?.style.removeProperty('opacity');
  const link = thumbnails.get(p)!;
  if (dialog.dataset.context === 'home') link.dispatchEvent(new Event('photo-select'));
  source = link.querySelector('img')!;
  if (!source.currentSrc) source.loading = 'eager';
  if (sync) revealSource();
  source.style.opacity = '0';
  metadata(p);
  const focus = document.activeElement;
  previous.disabled = !sequence[index - 1];
  next.disabled = !sequence[index + 1];
  if ((focus === previous && previous.disabled) || (focus === next && next.disabled)) {
    close.focus({ preventScroll: true });
  }
  series.href = p.seriesUrl;
  seriesTitle.textContent = p.series;
  if (counter) counter.textContent = number(index + 1) + ' / ' + number(sequence.length);
  status.textContent = `${index + 1} of ${sequence.length}. ${p.alt}`;
  if (infoOpen) fillPanel();
  else capture.replaceChildren();
  dialog.querySelector('.failure')?.remove();
  zoomState(false);
  prepare();
}
function zoomState(enabled: boolean) {
  if (dialog.hasAttribute('data-zoomed') === enabled) return;
  dialog.toggleAttribute('data-zoomed', enabled);
}
function settle(target: Pose, direct = false) {
  sliding = false;
  const zoomed = target.width > fit().width + .01;
  zoomState(zoomed);
  if (zoomed) void sharpen(current(), target.width);
  if (direct) motion.set(target);
  else motion.to(target, undefined, 45);
}
function toggle(x: number, y: number) {
  const base = fit();
  reset();
  const enlarged = dialog.hasAttribute('data-zoomed');
  settle(enlarged ? base : limit(anchored(base, base.width * 2.5, x, y)));
}
function slide(step: number, speedX = 0) {
  if (!active() || !sequence[index + step]) return;
  reset();
  const dx = motion.current.x - fit().x;
  const offset = (sliding && dx * step > 0) || dialog.hasAttribute('data-zoomed') ? 0 : dx;
  index += step;
  history.replaceState(history.state, '', current().href);
  select(true);
  sliding = true;
  motion.slide(fit(), step * slideDistance() + offset, speedX, () => { sliding = false; });
}

function open(photo: Photo, entry: 'push' | 'forward' | 'direct' = 'push') {
  const wasOpen = dialog.open;
  const reverse = wasOpen && current() === photo;
  reset();
  sequence = photos.filter(p => thumbnails.get(p)?.hidden === false);
  index = sequence.indexOf(photo);
  if (index < 0) { location.assign(photo.href); return; }
  if (!wasOpen) {
    scrollMode = history.scrollRestoration;
    history.scrollRestoration = 'manual';
  }
  direct = entry === 'direct';
  if (entry === 'push') history.pushState({ viewer: true }, '', photo.href);
  backing = closing = sliding = false;
  infoOpen = false;
  info.ariaExpanded = 'false';
  panel.inert = true;
  if (!wasOpen) dialog.showModal();
  measure();
  lastInfo = -1;
  showControls();
  if (direct) {
    // Reuse the server-rendered image without flashing the gallery or replaying the opening animation.
    const initial = canvas.querySelector<HTMLImageElement>('.initial')!;
    initial.classList.remove('initial');
    mount(photo, initial);
  }
  select(entry !== 'push');
  if (direct) {
    motion.set(fit());
    return;
  }
  if (!reverse) motion.set(origin());
  motion.to(fit());
}
function dismiss() {
  if (!active()) return;
  if (direct) {
    // No in-site history entry to pop. Browser Back remains native for external referrals.
    const target = dialog.dataset.context === 'stream' ? '/photo/photostream.html' : current().seriesUrl;
    history.replaceState(null, '', target);
    leave();
    return;
  }
  backing = true;
  startReturn();
  history.back();
}
function startReturn() {
  reset();
  closing = true;
  clearTimeout(idleTimer);
  if (document.fullscreenElement === screen) void document.exitFullscreen().catch(() => {});
  motion.land(origin(), finish);
}
function finish() {
  // Reduced motion can land synchronously, before Back updates the URL.
  if (backing) return;
  source.style.removeProperty('opacity');
  dialog.close();
  dialog.querySelector('.failure')?.remove();
  capture.replaceChildren();
  for (const frame of frames.values()) discardFrame(frame);
  frames.clear();
  history.scrollRestoration = scrollMode;
  thumbnails.get(current())!.focus({ preventScroll: true });
  closing = false;
}
function leave() {
  backing = false;
  metadata(galleryMetadata);
  // Browser Back starts the return here. A gesture already started it.
  if (!closing) startReturn();
  else if (!motion.destination) finish();
}

const reset = gestures(canvas, {
  motion, fit, origin, active, limit, settle, toggle, toggleControls, dismiss, slide,
  canMove: step => !!sequence[index + step],
  grip, infoOpen: () => infoOpen, previewInfo, setInfo,
});
// Browsers can match :focus-visible on dialog autofocus and focus restoration.
function hidePhotoFocus() {
  document.documentElement.classList.add('hide-photo-focus');
}
hidePhotoFocus();
document.addEventListener('pointerdown', hidePhotoFocus, true);
document.addEventListener('keydown', event => {
  if (event.key === 'Tab') document.documentElement.classList.remove('hide-photo-focus');
}, true);

for (const link of document.querySelectorAll<HTMLAnchorElement>('a[data-viewer]')) {
  const photo = byPath.get(link.pathname);
  if (!photo) continue;
  thumbnails.set(photo, link);
  link.setAttribute('aria-haspopup', 'dialog');
  link.addEventListener('click', event => {
    if (!plainClick(event)) return;
    event.preventDefault();
    open(photo);
  });
}
close.addEventListener('click', dismiss);
// A dialog cannot enter fullscreen itself. Keep the image and its controls together.
fullscreen.hidden = !document.fullscreenEnabled || !screen.requestFullscreen;
async function toggleFullscreen() {
  if (!active() || fullscreen.hidden) return;
  try {
    if (document.fullscreenElement === screen) await document.exitFullscreen();
    else await screen.requestFullscreen();
  } catch {
    if (!active()) return;
    const message = document.createElement('div');
    message.className = 'failure';
    message.setAttribute('role', 'alert');
    message.textContent = 'Full screen unavailable in this browser.';
    screen.append(message);
    window.setTimeout(() => message.remove(), 3000);
  }
}
fullscreen.addEventListener('click', toggleFullscreen);
screen.addEventListener('fullscreenchange', () => {
  const expanded = document.fullscreenElement === screen;
  const label = expanded ? 'Exit full screen' : 'Enter full screen';
  fullscreen.setAttribute('aria-label', label);
  fullscreen.title = label + ' (F)';
  if (active()) showControls();
  else if (expanded) void document.exitFullscreen().catch(() => {});
});
// A series title points back to the grid already underneath this viewer.
if (dialog.dataset.context === 'series') series.addEventListener('click', event => {
  if (!plainClick(event)) return;
  event.preventDefault();
  dismiss();
});
function escape() {
  if (document.fullscreenElement === screen) void toggleFullscreen();
  else if (infoOpen) setInfo(false);
  else dismiss();
}
dialog.addEventListener('cancel', e => {
  e.preventDefault();
  escape();
});
dialog.addEventListener('pointermove', event => {
  if (event.pointerType === 'mouse' && !event.buttons) showControls();
}, { passive: true });
dialog.addEventListener('pointerdown', event => {
  if (event.pointerType === 'mouse' || chrome.contains(event.target as Node)) showControls();
}, { passive: true });
dialog.addEventListener('focusin', event => {
  showControls(event.target instanceof Element && event.target.matches(':focus-visible'));
});
previous.addEventListener('click', () => slide(-1));
next.addEventListener('click', () => slide(1));
info.addEventListener('click', () => setInfo(!infoOpen));
dialog.addEventListener('keydown', e => {
  // A second native dialog cancel can be non-cancelable after dismissing the info panel.
  if (e.key === 'Escape') {
    e.preventDefault();
    if (!e.repeat && active()) escape();
    return;
  }
  showControls(e.key === 'Tab');
  if (!active() || e.metaKey || e.ctrlKey || e.altKey) return;
  if (['+', '=', '-', '0'].includes(e.key)) {
    e.preventDefault();
    reset();
    const base = fit();
    const from = motion.destination ?? motion.current;
    const factor = e.key === '-' ? 1 / 1.5 : 1.5;
    const width = clamp(from.width * factor, base.width, base.width * 6);
    settle(e.key === '0' ? base : limit(anchored(from, width, base.x, base.y)));
  } else if (e.key.toLowerCase() === 'f' && !fullscreen.hidden && !e.repeat) {
    e.preventDefault();
    void toggleFullscreen();
  } else if (e.key.toLowerCase() === 'i' && !e.repeat) {
    e.preventDefault();
    setInfo(!infoOpen);
  } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    e.preventDefault();
    slide(e.key === 'ArrowRight' ? 1 : -1);
  }
});

// A permalink starts with a non-modal, usable HTML view. Upgrade it in place.
if (dialog.open) {
  dialog.removeAttribute('open');
  dialog.querySelector('.fallback')?.remove();
  if (history.state?.viewer) history.replaceState(null, '');
  open(byPath.get(location.pathname)!, 'direct');
}
window.addEventListener('popstate', e => {
  const p = byPath.get(location.pathname);
  if (e.state?.viewer && p) open(p, 'forward');
  else if (dialog.open && (backing || !closing)) leave();
});
const resize = new ResizeObserver(() => {
  if (!dialog.open) return;
  const before = boundsRect;
  const size = panelSize;
  const wasSheet = sheet;
  const scale = (motion.destination ?? motion.current).width / fit().width;
  measure();
  if (boundsRect.width === before.width && boundsRect.height === before.height &&
      boundsRect.top === before.top && size === panelSize && sheet === wasSheet) return;
  lastInfo = -1;
  if (sheet && (document.activeElement === previous || document.activeElement === next)) {
    close.focus({ preventScroll: true });
  }
  revealSource();
  if (closing) motion.land(origin(), finish);
  else if (active()) {
    reset();
    const base = fit();
    const zoomed = dialog.hasAttribute('data-zoomed');
    settle(zoomed ? { ...base, width: base.width * scale } : base);
    if (!zoomed) void sharpen(current(), base.width);
  }
});
resize.observe(canvas);
resize.observe(panel);
