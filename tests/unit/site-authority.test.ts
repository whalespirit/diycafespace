import { describe, expect, it } from 'vitest';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import {
  capabilities,
  displayLimits,
  footerNavigation,
  legalNavigation,
  modules,
  primaryNavigation,
  siteConfig,
} from '../../src/config/site';

describe('site authority', () => {
  it('uses the shared site origin in the Astro configuration', async () => {
    const configPath = fileURLToPath(new URL('../../astro.config.mjs', import.meta.url));
    const astroConfig = await readFile(configPath, 'utf8');

    expect(astroConfig).toMatch(
      /import\s+\{\s*siteConfig\s*\}\s+from\s+['"]\.\/src\/config\/site(?:\.ts)?['"];/,
    );
    expect(astroConfig).toMatch(/site:\s*siteConfig\.origin,/);
    expect(astroConfig).not.toContain('https://diycafespace.com');
  });

  it('publishes the approved site identity at its production origin', () => {
    expect(siteConfig).toEqual({
      name: 'DIY Cafe Space',
      id: 'diy-cafe-space',
      origin: 'https://diycafespace.com',
      description: 'Practical editorial guidance for better home coffee in limited apartment space.',
    });
  });

  it('exposes the primary navigation in the approved hierarchy', () => {
    expect(primaryNavigation).toEqual([
      { label: 'Home', href: '/' },
      { label: 'All', href: '/all/' },
      { label: 'Recipes', href: '/recipes/' },
      { label: 'Spaces', href: '/spaces/' },
      { label: 'Equipment', href: '/equipment/' },
      { label: 'Lifestyle', href: '/lifestyle/' },
      { label: 'About', href: '/about/' },
    ]);
  });

  it('maps each editorial module to its canonical route', () => {
    expect(modules).toEqual([
      { slug: 'recipes', label: 'Recipes', href: '/recipes/' },
      { slug: 'spaces', label: 'Spaces', href: '/spaces/' },
      { slug: 'equipment', label: 'Equipment', href: '/equipment/' },
      { slug: 'lifestyle', label: 'Lifestyle', href: '/lifestyle/' },
    ]);
  });

  it('projects about, contact, and every legal route into the footer', () => {
    expect(legalNavigation).toEqual([
      { label: 'Privacy Policy', href: '/privacy-policy/' },
      { label: 'Terms', href: '/terms/' },
      { label: 'User Agreement', href: '/user-agreement/' },
      { label: 'Affiliate Disclosure', href: '/affiliate-disclosure/' },
    ]);
    expect(footerNavigation).toEqual([
      { label: 'About', href: '/about/' },
      { label: 'Contact', href: '/contact/' },
      { label: 'Privacy Policy', href: '/privacy-policy/' },
      { label: 'Terms', href: '/terms/' },
      { label: 'User Agreement', href: '/user-agreement/' },
      { label: 'Affiliate Disclosure', href: '/affiliate-disclosure/' },
    ]);
  });

  it('sets homepage editorial limits supported by the approved composition', () => {
    expect(displayLimits).toEqual({
      homepage: {
        featured: 1,
        latest: 4,
        mostRead: 5,
      },
    });
  });

  it('keeps every unsupported interactive capability disabled', () => {
    expect(capabilities).toEqual({
      newsletter: false,
      accounts: false,
      comments: false,
      payments: false,
      submissions: false,
      database: false,
    });
  });
});
