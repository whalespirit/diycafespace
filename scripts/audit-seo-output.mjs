import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { parse } from 'parse5';
import sax from 'sax';

function canonicalLinks(html) {
  const document = parse(html);
  const links = [];
  const visit = (node) => {
    if (node.nodeName === 'link') {
      const attributes = Object.fromEntries((node.attrs ?? []).map((attribute) => [attribute.name.toLowerCase(), attribute.value]));
      if ((attributes.rel ?? '').split(/\s+/).some((value) => value.toLowerCase() === 'canonical')) links.push(attributes.href);
    }
    for (const child of node.childNodes ?? []) visit(child);
  };
  visit(document);
  return links;
}

function sitemapLocations(xml) {
  const locations = [];
  const parser = sax.parser(true);
  let inLocation = false;
  let value = '';
  parser.onopentag = (node) => { if (node.name.toLowerCase() === 'loc') { inLocation = true; value = ''; } };
  parser.ontext = (text) => { if (inLocation) value += text; };
  parser.onclosetag = (name) => { if (name.toLowerCase() === 'loc') { locations.push(value.trim()); inLocation = false; } };
  parser.write(xml).close();
  return locations;
}

async function htmlFiles(directory, root = directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  return (await Promise.all(entries.map(async (entry) => {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return htmlFiles(entryPath, root);
    return entry.isFile() && entry.name.endsWith('.html') ? [path.relative(root, entryPath).replaceAll('\\', '/')] : [];
  }))).flat();
}

function routeForHtmlFile(file) {
  if (file === 'index.html') return '/';
  return file.endsWith('/index.html') ? `/${file.slice(0, -'/index.html'.length)}/` : `/${file}`;
}

export async function auditBuiltSeo(outputDirectory, routes, origin, sitemapFile = 'sitemap-0.xml') {
  const discovered = (await htmlFiles(outputDirectory)).map((file) => ({ file, route: routeForHtmlFile(file) }));
  const actualRoutes = new Set(discovered.map(({ route }) => route));
  const expectedRoutes = new Set(routes.map(({ route }) => route));
  if (actualRoutes.size !== expectedRoutes.size || [...actualRoutes].some((route) => !expectedRoutes.has(route))) {
    throw new Error('route inventory: built HTML routes must exactly equal the declared live route set.');
  }
  const pages = [];
  for (const { route, file } of discovered) {
    const html = await readFile(path.join(outputDirectory, file), 'utf8');
    const canonicals = canonicalLinks(html);
    if (canonicals.length !== 1) throw new Error(`${route}: canonical tag count must be exactly one.`);
    if (canonicals[0] !== `${origin}${route}`) throw new Error(`${route}: canonical URL must equal the configured origin and route.`);
    pages.push({ route, canonical: canonicals[0] });
  }
  const sitemap = await readFile(path.join(outputDirectory, sitemapFile), 'utf8');
  const locations = sitemapLocations(sitemap);
  const expected = new Set([...actualRoutes].map((route) => `${origin}${route}`));
  if (locations.length !== expected.size || new Set(locations).size !== locations.length || locations.some((location) => !expected.has(location))) {
    throw new Error('sitemap: locations must exactly equal the configured-origin built route set.');
  }
  return { pages, sitemapLocations: locations };
}
