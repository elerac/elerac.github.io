import type { Photo } from './photos';

// The preview stays on screen until the requested image has decoded. Keep the
// last request on its frame so eviction also drops the decoded image cache.
export interface Frame {
  image: HTMLImageElement;
  request?: HTMLImageElement;
}

export function discardFrame({ image, request }: Frame) {
  image.remove();
  // Dropping the map entry alone leaves the off-screen decode running.
  if (request && request !== image && !request.complete) {
    request.removeAttribute('src');
    request.removeAttribute('srcset');
  }
}

export function previewSource(photo: Photo, thumbnail: string | undefined, selected: boolean) {
  // Neighbors can wait for their full preview instead of fetching two sizes.
  return thumbnail || (selected ? photo.srcset.split(' ', 1)[0] : undefined);
}

export function requestImage(frame: Frame, photo: Photo, width: number, selected: boolean) {
  const size = Math.ceil(Math.min(width, photo.maxWidth / devicePixelRatio));
  const cached = frame.request;
  if (cached && parseInt(cached.sizes, 10) >= size) {
    if (selected && cached.fetchPriority !== 'high') cached.fetchPriority = 'high';
    return;
  }
  const image = new Image();
  frame.request = image;
  image.fetchPriority = selected ? 'high' : 'low';
  image.decoding = 'async';
  image.sizes = size + 'px';
  image.srcset = photo.srcset;
  image.src = photo.display;
  return image;
}
