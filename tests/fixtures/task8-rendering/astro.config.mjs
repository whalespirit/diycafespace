import { defineConfig } from 'astro/config';
import { stripRawHtml } from '../../../src/lib/markdown.ts';

export default defineConfig({
  output: 'static',
  markdown: { remarkPlugins: [stripRawHtml] },
});
