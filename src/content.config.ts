import { defineCollection } from 'astro:content';
import { file, glob } from 'astro/loaders';
import { z } from 'astro/zod';

const links = z.record(z.string(), z.string());
const orderedList = (name: string) => file(`src/data/${name}.json`, {
  parser: (text) => JSON.parse(text).map((item: object, order: number) => ({
    id: String(order), ...item, order,
  })),
});

const publication = z.object({
  title: z.string(),
  authors: z.string(),
  citation: z.string(),
  links,
});

const papers = defineCollection({
  loader: orderedList('papers'),
  schema: ({ image }) => publication.extend({
    order: z.number(),
    venue: z.string(),
    presentation: z.string().trim().min(1).optional(),
    image: image().optional(),
    selected: z.boolean().optional(),
    preprint: z.boolean().optional(),
  }),
});

const activityGroup = z.object({ order: z.number(), title: z.string() });
const activities = defineCollection({
  loader: orderedList('activities'),
  schema: ({ image }) => z.union([
    activityGroup.extend({ entries: z.array(z.object({
      text: z.string(),
      presentation: z.string().trim().min(1).optional(),
      award: z.string().trim().min(1).optional(),
      links: links.optional(),
    })) }),
    activityGroup.extend({ books: z.array(publication.extend({
      image: image(),
      editors: z.array(z.string()).optional(),
    })) }),
  ]),
});

const projects = defineCollection({
  loader: orderedList('projects'),
  schema: ({ image }) => z.object({
    order: z.number(),
    title: z.string(),
    description: z.string(),
    article: z.string().optional(),
    year: z.number().int().min(1900).max(9999),
    image: image(),
    links,
  }),
});

const capture = z.strictObject({
  camera: z.string().trim().min(1).optional(),
  lens: z.string().trim().min(1).optional(),
  telescope: z.string().trim().min(1).optional(),
  focalLength: z.number().positive().optional(),
  focalLength35mm: z.number().positive().optional(),
  aperture: z.number().positive().optional(),
  shutter: z.string().regex(/^(?:1\/[1-9]\d*|\d+(?:\.\d+)?)$/).refine(value => parseFloat(value) > 0).optional(),
  iso: z.number().int().positive().optional(),
});

const series = defineCollection({
  loader: glob({
    base: './src/photography',
    pattern: '*/series.json',
    generateId: ({ entry }) => entry.split('/')[0],
  }),
  schema: ({ image }) => z.object({
    title: z.string().min(1),
    order: z.number(),
    japanese: z.string().optional(),
    edition: z.object({
      dateline: z.string().optional(),
      sequence: z.array(z.string().min(1)).min(1),
    }).optional(),
    statement: z.string().optional(),
    cover: z.string().optional(),
    photos: z.array(z.object({
      id: z.string().regex(/^[a-z0-9_-]+$/),
      date: z.iso.date().optional(),
      time: z.iso.time({ precision: -1 }).optional(),
      location: z.string().trim().min(1).optional(),
      subject: z.string().trim().min(1).optional(),
      notes: z.string().trim().min(1).optional(),
      capture: capture.optional(),
      src: image(),
      alt: z.string().trim().min(1),
      caption: z.string().optional(),
    })).min(1).refine(photos => new Set(photos.map(p => p.id)).size === photos.length,
      'Each photo in a series must have a unique id.'),
  }),
});

const articles = defineCollection({
  loader: glob({
    base: './src/articles',
    pattern: '*/index.md',
    generateId: ({ entry }) => entry.split('/')[0],
  }),
  schema: ({ image }) => z.object({
    title: z.string().trim().min(1),
    description: z.string().trim().min(1),
    kind: z.enum(['project', 'essay']),
    originalDate: z.iso.date().optional(),
    englishDate: z.iso.date(),
    originalUrl: z.url().optional(),
    koreanUrl: z.url().optional(),
    cover: image(),
    gallery: z.array(z.object({
      src: image(),
      alt: z.string().trim().min(1),
    })).min(1).optional(),
    draft: z.boolean().default(false),
  }),
});

export const collections = { articles, papers, activities, projects, series };
