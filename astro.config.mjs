import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://elerac.github.io',
  build: { format: 'file' },
  devToolbar: { enabled: false },
});
