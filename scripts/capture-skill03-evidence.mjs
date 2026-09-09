import { chromium } from '@playwright/test';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';

const root = process.cwd();
const directory = 'docs/evidence/skill03-local-ui';
await mkdir(directory, { recursive: true });
const refs = JSON.parse(await readFile('docs/planning/02-stitch-final-screenshot-manifest-v1.json', 'utf8')).screenshots;
const cases = [
  ['home-desktop', '/', 'homepage_desktop', 1440, 900], ['home-mobile-390', '/', 'homepage_mobile', 390, 844],
  ['all-desktop', '/all/', 'all_stories', 1440, 900],
  ...['recipes', 'spaces', 'equipment', 'lifestyle'].map(name => [`${name}-desktop`, `/${name}/`, `${name}_module`, 1440, 900]),
  ['article-desktop', '/articles/easy-matcha-latte-without-expensive-equipment/', 'article', 1440, 900],
  ['about-desktop', '/about/', 'about', 1440, 900], ['contact-desktop', '/contact/', 'about', 1440, 900],
  ['legal-desktop', '/privacy-policy/', 'legal_family', 1440, 900],
  ...[['all', '/all/', 'all_stories'], ['lifestyle', '/lifestyle/', 'lifestyle_module'], ['article', '/articles/easy-matcha-latte-without-expensive-equipment/', 'article'], ['about', '/about/', 'about'], ['contact', '/contact/', 'about'], ['legal', '/privacy-policy/', 'legal_family']].map(([n,r,a]) => [`${n}-mobile-390`,r,a,390,844]),
];
const browser = await chromium.launch({ headless: true });
const routeFilter = process.argv[2];
const previous = routeFilter ? JSON.parse(await readFile(path.join(root, directory, 'capture-records.json'), 'utf8')) : null;
const records = [];
try {
  for (const [name, route, authority, width, height] of cases.filter(([, route]) => !routeFilter || route === routeFilter)) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    const errors = [], remote = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    page.on('request', request => { if (!request.url().startsWith('http://127.0.0.1:4322/')) remote.push(request.url()); });
    const response = await page.goto(`http://127.0.0.1:4322${route}`, { waitUntil: 'networkidle' });
    if (response.status() !== 200) throw Error(`${route}: ${response.status()}`);
    await page.evaluate(async () => {
      await document.fonts.ready;
      for (const image of document.images) { image.loading = 'eager'; await image.decode(); }
      window.scrollTo(0, 0);
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
      await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });
    const diagnostics = await page.evaluate(() => ({
      title: document.title, h1: document.querySelector('h1')?.textContent,
      image_count: document.images.length,
      broken_images: [...document.images].filter(i => !i.complete || i.naturalWidth === 0).length,
      overflow: document.documentElement.scrollWidth > window.innerWidth,
      overlay_count: document.querySelectorAll('astro-dev-toolbar,vite-error-overlay,nextjs-portal,[role="dialog"]:not([hidden])').length,
      visible_copy: [...document.querySelectorAll('main h1,main h2,main p')].filter(e => { const r=e.getBoundingClientRect(); return r.bottom>0 && r.top<innerHeight; }).map(e => e.textContent.trim()),
      tokens: Object.fromEntries(['paper','coffee-ink','mineral-blue','forest-green','acid-chartreuse'].map(n=>[n,getComputedStyle(document.documentElement).getPropertyValue(`--${n}`).trim()])),
    }));
    if (errors.length || remote.length || diagnostics.broken_images || diagnostics.overflow || diagnostics.overlay_count) throw Error(JSON.stringify({name, errors, remote, diagnostics}));
    for (const fullPage of [false, true]) {
      const relative = `${directory}/${name}-${fullPage ? 'full' : 'viewport'}.png`;
      await page.screenshot({ path: relative, fullPage, animations: 'disabled' });
      records.push({ id: `${name}-${fullPage ? 'full' : 'viewport'}`, path: relative, sha256: createHash('sha256').update(await readFile(relative)).digest('hex'), route, viewport: { width, height, device_scale_factor: 1 }, full_page: fullPage, authority_source: refs.find(r=>r.page_type===authority), captured_at: new Date().toISOString(), lifecycle_status: 'CURRENT', diagnostics: {...diagnostics, console_errors: errors, remote_requests: remote} });
    }
    console.log(`${name}: captured viewport + full page; ${diagnostics.image_count} decoded images`);
    await page.close();
  }
} finally { await browser.close(); }
if (!records.length) throw Error('No capture cases match requested route');
const screenshots = previous ? previous.screenshots.map(record => records.find(fresh => fresh.id === record.id) ?? record) : records;
await writeFile(path.join(root,directory,'capture-records.json'), JSON.stringify({captured_with:'Playwright Chromium; Browser plugin not available',base_url:'http://127.0.0.1:4322',timestamp_policy:'Actual UTC capture instant; historical run id is an identifier, not a capture date.',last_capture_scope:routeFilter ?? 'all routes',screenshots},null,2)+'\n');
