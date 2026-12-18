import { getCollection } from 'astro:content';

export const articleUrl = (id: string) => `/articles/${id}.html`;

export async function getArticles() {
  const articles = await getCollection('articles', ({ data }) => !data.draft);
  for (const { id } of articles) {
    if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)) throw new Error('Invalid article slug: ' + id);
  }
  return articles;
}
