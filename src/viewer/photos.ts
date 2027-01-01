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
  maxWidth: number;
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
