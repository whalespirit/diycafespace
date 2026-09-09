import sitemap from '@astrojs/sitemap';
import { defineConfig } from 'astro/config';
import { siteConfig } from './src/config/site.ts';
import { stripRawHtml } from './src/lib/markdown.ts';

export default defineConfig({
  site: siteConfig.origin,
  output: 'static',
  devToolbar: { enabled: false },
  markdown: { remarkPlugins: [stripRawHtml] },
  integrations: [sitemap()],
});
