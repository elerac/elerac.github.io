// These older albums still have public URLs that redirect to Astrophotography.
export const legacySeries = {
  'arc-line-disc': ['trails', 'streak', 'moon'],
  'night-skies': ['observer', 'pines', 'power-lines', 'bridge'],
};

const reserved = new Set(['archive', 'series', ...Object.keys(legacySeries)]);

export function isSeriesId(id: string) {
  return /^[a-z0-9]+(-[a-z0-9]+)*$/.test(id) && !reserved.has(id);
}
