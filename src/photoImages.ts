// Reuse the same generated files and browser cache across galleries.
export const thumbnail = { width: 800, widths: [160, 240, 320, 360, 480, 640, 800, 1024], quality: 87 };

type Dimensions = { width: number; height: number };

function fitWidth(src: Dimensions, longEdge: number) {
  return Math.max(1, Math.min(src.width, longEdge, Math.floor(src.width * longEdge / src.height)));
}

export function photograph(src: Dimensions, mode: 'display' | 'viewer' = 'display') {
  const width = fitWidth(src, 2560);
  const widths = [360, 480, 720, 960, 1200, 1440, 1600, 2048].filter(w => w < width);
  widths.push(width);
  if (mode === 'viewer') {
    const full = fitWidth(src, 3840);
    if (full > width) widths.push(full);
  }
  return { width, widths, quality: 92 };
}

export function socialPreview(src: ImageMetadata) {
  return { src, width: Math.min(src.width, 1200), format: 'jpg' as const };
}
