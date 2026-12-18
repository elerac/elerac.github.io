import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';

import { articleFigures } from './scripts/article-figures.mjs';

export default defineConfig({
  site: 'https://elerac.github.io',
  image: { service: { entrypoint: './scripts/photo-service.mjs' } },
  markdown: {
    processor: unified({
      remarkPlugins: [remarkMath],
      rehypePlugins: [rehypeKatex, articleFigures],
    }),
  },
  build: { format: 'file' },
  devToolbar: { enabled: false },
});
