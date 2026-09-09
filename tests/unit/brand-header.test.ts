import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import sharp from 'sharp';

describe('site header brand lockup', () => {
  it('uses light artwork directly on the shared dark header background', async () => {
    const [logo, css] = await Promise.all([
      readFile('public/assets/brand/diy-cafe-space-lockup.svg', 'utf8'),
      readFile('src/styles/global.css', 'utf8'),
    ]);

    expect(logo).toContain('stroke="#D7D8D2"');
    expect(logo).toContain('fill="#D7D8D2"');
    expect(logo).not.toContain('fill="#211D1A"');
    expect(logo).not.toContain('opacity=".45"');
    expect(css).toMatch(/\.site-brand\s*\{[^}]*background:\s*transparent;/s);
  });

  it('uses coffee gold for the mark accent in every public SVG and PNG', async () => {
    const svgPaths = [
      'public/assets/brand/favicon.svg',
      'public/assets/brand/diy-cafe-space-mark.svg',
      'public/assets/brand/diy-cafe-space-lockup.svg',
      'public/assets/brand/brand-preview.svg',
    ];
    const pngPaths = [
      'public/assets/brand/favicon-32.png',
      'public/assets/brand/favicon-48.png',
      'public/assets/brand/apple-touch-icon-180.png',
      'public/assets/brand/diy-cafe-space-mark-512.png',
      'public/assets/brand/diy-cafe-space-lockup-1120.png',
      'public/assets/brand/brand-preview.png',
    ];

    for (const path of svgPaths) {
      const svg = await readFile(path, 'utf8');
      expect(svg, path).toContain('#D8B95A');
      expect(svg, path).not.toContain('#C7D63B');
    }

    for (const path of pngPaths) {
      const { data } = await sharp(path).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
      let goldPixels = 0;
      let greenPixels = 0;
      for (let index = 0; index < data.length; index += 4) {
        if (data[index] === 216 && data[index + 1] === 185 && data[index + 2] === 90 && data[index + 3] > 0) goldPixels += 1;
        if (data[index] === 199 && data[index + 1] === 214 && data[index + 2] === 59 && data[index + 3] > 0) greenPixels += 1;
      }
      expect(goldPixels, path).toBeGreaterThan(0);
      expect(greenPixels, path).toBe(0);
    }
  });
});

describe('site footer illustration', () => {
  it('places a hand-drawn espresso machine beside the footer copy', async () => {
    const [footer, css, image] = await Promise.all([
      readFile('src/components/SiteFooter.astro', 'utf8'),
      readFile('src/styles/global.css', 'utf8'),
      sharp('public/assets/brand/footer-espresso-machine.png').metadata(),
    ]);

    expect(footer).toContain('class="site-footer__illustration"');
    expect(footer).toContain('src="/assets/brand/footer-espresso-machine.png"');
    expect(footer).toContain('alt=""');
    expect(css).toMatch(/\.site-footer__identity\s*\{[^}]*grid-template-columns:/s);
    expect(css).toMatch(/\.site-footer__context\s*\{[^}]*max-width:\s*24rem;/s);
    expect(image.format).toBe('png');
    expect(image.width).toBeGreaterThan(image.height ?? 0);
  });
});

describe('Home editorial rule system', () => {
  it('uses one heading rule and removes duplicate list-start borders', async () => {
    const css = await readFile('src/styles/global.css', 'utf8');
    expect(css).toMatch(/\.section-heading\s*\{[^}]*border-bottom:\s*0;/s);
    expect(css).toMatch(/\.story-list__item:first-child\s*\{[^}]*border-top:\s*0;/s);
    expect(css).toMatch(/\.ranked-list\s*\{[^}]*border-top:\s*0;/s);
  });
});
