import { getCollection, type CollectionEntry } from 'astro:content';

export async function ordered<T extends 'papers' | 'activities' | 'projects' | 'series'>(name: T) {
  const entries: CollectionEntry<T>[] = await getCollection(name);
  return entries.sort((a, b) => a.data.order - b.data.order);
}
