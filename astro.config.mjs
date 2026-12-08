import sitemap from '@astrojs/sitemap';
import { defineConfig } from 'astro/config';
import { siteConfig } from './src/config/site.ts';
import { stripRawHtml } from './src/lib/markdown.ts';

export default defineConfig({
  site: siteConfig.origin,
  output: 'static',
  redirects: {
    '/articles/we-tested-10-coffee-grinders/': {
      status: 301,
      destination: '/articles/10-coffee-grinders-compared-small-apartments/',
    },
  },
  devToolbar: { enabled: false },
  markdown: { remarkPlugins: [stripRawHtml] },
  integrations: [sitemap()],
});
