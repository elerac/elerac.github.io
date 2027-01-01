export interface Photo {
  href: string;
  title: string;
  alt: string;
  series: string;
  seriesUrl: string;
  width: number;
  height: number;
  display: string;
  srcset: string;
  full: string;
  cover: string;
  info: HTMLTemplateElement;
}

export const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
export const number = (n: number) => String(n).padStart(2, '0');
export const plainClick = (e: MouseEvent) =>
  !e.defaultPrevented && e.button === 0 && !e.metaKey && !e.ctrlKey && !e.altKey && !e.shiftKey;

const canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')!;
const meta = [...document.head.querySelectorAll<HTMLMetaElement>('meta[name="description"], meta[property^="og:"]')];
const initial = { title: document.title, url: canonical.href, meta: meta.map(tag => tag.content) };
const extraCover = !document.querySelector('meta[property="og:image"]') && document.createElement('meta');
export function metadata(photo?: Pick<Photo, 'title' | 'alt' | 'href' | 'cover'>) {
  document.title = photo ? photo.title + ' — Ryota Maeda' : initial.title;
  canonical.href = photo ? new URL(photo.href, initial.url).href : initial.url;
  if (extraCover) {
    if (photo) {
      extraCover.setAttribute('property', 'og:image');
      extraCover.content = new URL(photo.cover, initial.url).href;
      document.head.append(extraCover);
    } else extraCover.remove();
  }
  meta.forEach((tag, i) => {
    if (!photo) tag.content = initial.meta[i];
    else switch (tag.getAttribute('property')) {
      case 'og:title': tag.content = document.title; break;
      case 'og:url': tag.content = canonical.href; break;
      case 'og:image': tag.content = new URL(photo.cover, initial.url).href; break;
      default: tag.content = photo.alt;
    }
  });
}

// Keep only the active neighborhood alive. Decode off-DOM and install the
// actual decoded node, so an upgrade never clears the preview's bitmap.
const cache = new Map<Photo, { size: number; image: HTMLImageElement; ready: Promise<HTMLImageElement> }>();
export function retain(photos: Photo[]) {
  for (const key of cache.keys()) if (!photos.includes(key)) cache.delete(key);
}
export function load(photo: Photo, width: number, priority: 'low' | 'high') {
  // Above the original pixel count a larger CSS layer only adds GPU work.
  const fullWidth = Math.min(3840, photo.width);
  const size = Math.ceil(Math.min(width, fullWidth / devicePixelRatio));
  const cached = cache.get(photo);
  if (cached && cached.size >= size) {
    if (priority === 'high' && cached.image.fetchPriority !== 'high') cached.image.fetchPriority = 'high';
    return cached.ready;
  }
  const image = new Image();
  image.fetchPriority = priority;
  image.decoding = 'async';
  image.draggable = false;
  image.alt = photo.alt;
  image.sizes = size + 'px';
  image.srcset = photo.srcset + (fullWidth > 2560 || photo.height > 2560 ? `, ${photo.full} ${fullWidth}w` : '');
  image.src = photo.display;
  const ready = image.decode().then(() => image, error => {
    if (cache.get(photo)?.image === image) cache.delete(photo);
    throw error;
  });
  cache.set(photo, { size, image, ready });
  return ready;
}
