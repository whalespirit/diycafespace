import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import path from 'node:path';

const primaryLinks = [
  ['Home', '/'],
  ['All', '/all/'],
  ['Recipes', '/recipes/'],
  ['Spaces', '/spaces/'],
  ['Equipment', '/equipment/'],
  ['Lifestyle', '/lifestyle/'],
  ['About', '/about/'],
] as const;

const footerLinks = [
  ['About', '/about/'],
  ['Contact', '/contact/'],
  ['Privacy Policy', '/privacy-policy/'],
  ['Terms', '/terms/'],
  ['User Agreement', '/user-agreement/'],
  ['Affiliate Disclosure', '/affiliate-disclosure/'],
] as const;

test.describe('global site shell', () => {
  test('renders the exact shared navigation and footer links without account or subscription controls', async ({ page }) => {
    await page.goto('/');

    const desktopNavigation = page.getByRole('navigation', { name: 'Primary navigation' });
    await expect(desktopNavigation).toBeVisible();
    await expect(desktopNavigation.getByRole('link')).toHaveText(primaryLinks.map(([label]) => label));
    for (const [label, href] of primaryLinks) {
      await expect(desktopNavigation.getByRole('link', { name: label })).toHaveAttribute('href', href);
    }

    const footer = page.getByRole('contentinfo');
    await expect(footer).toBeVisible();
    await expect(footer.getByRole('link')).toHaveText(footerLinks.map(([label]) => label));
    for (const [label, href] of footerLinks) {
      await expect(footer.getByRole('link', { name: label })).toHaveAttribute('href', href);
    }

    await expect(page.getByRole('button', { name: /account|profile|sign in|log in/i })).toHaveCount(0);
    await expect(page.getByRole('form', { name: /newsletter|subscription/i })).toHaveCount(0);
  });

  test('opens a local search dialog, filters published article metadata, and closes with Escape', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Search articles' }).click();

    const dialog = page.getByRole('dialog', { name: 'Search articles' });
    const input = dialog.getByRole('searchbox', { name: 'Search articles' });
    await expect(dialog).toBeVisible();
    await expect(input).toBeFocused();

    await input.fill('matcha');
    await expect(dialog.getByRole('link', { name: 'Easy Matcha Latte Recipe Without Expensive Equipment' })).toHaveAttribute(
      'href',
      '/articles/easy-matcha-latte-without-expensive-equipment/',
    );

    await input.fill('not-a-published-article');
    await expect(dialog.getByText('No published articles match “not-a-published-article”.')).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('button', { name: 'Search articles' })).toBeFocused();
  });

  test('traps keyboard focus and announces local-search updates while its background is inert', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('button', { name: 'Search articles' }).click();

    const dialog = page.getByRole('dialog', { name: 'Search articles' });
    const input = dialog.getByRole('searchbox', { name: 'Search articles' });
    const closeButton = dialog.getByRole('button', { name: 'Close search' });
    const lastResult = dialog.locator('.search-results a').last();

    await expect(page.locator('#main-content')).toHaveJSProperty('inert', true);
    await input.fill('matcha');
    await expect(dialog.getByRole('status')).toHaveText('1 published article found.');

    await input.focus();
    await page.keyboard.press('Shift+Tab');
    await expect(closeButton).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(lastResult).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(closeButton).toBeFocused();

    await input.fill('not-a-published-article');
    await expect(dialog.getByRole('status')).toHaveText('0 published articles found.');

    await page.keyboard.press('Escape');
    await expect(page.locator('#main-content')).toHaveJSProperty('inert', false);
  });

  test('reveals the skip link as a usable control when it receives focus', async ({ page }) => {
    await page.goto('/');
    const skipLink = page.getByRole('link', { name: 'Skip to main content' });

    await skipLink.focus();
    await expect(skipLink).toBeFocused();
    const box = await skipLink.boundingBox();
    expect(box?.x).toBeGreaterThanOrEqual(0);
    expect(box?.y).toBeGreaterThanOrEqual(0);
    expect(box?.width).toBeGreaterThanOrEqual(44);
    expect(box?.height).toBeGreaterThanOrEqual(44);
  });

  test('emits route metadata for the current authority-backed page', async ({ page }) => {
    await page.goto('/');

    await expect(page).toHaveTitle('DIY Cafe Space');
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', 'DIY Cafe Space');
    await expect(page.locator('meta[property="og:description"]')).toHaveAttribute(
      'content',
      'Practical editorial guidance for better home coffee in limited apartment space.',
    );
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', 'https://diycafespace.com/');
    await expect(page.locator('meta[property="og:type"]')).toHaveAttribute('content', 'website');
  });

  test('supports keyboard mobile-drawer navigation and returns focus after Escape', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto('/');

    const menuButton = page.getByRole('button', { name: 'Open menu' });
    await expect(menuButton).toHaveAttribute('aria-expanded', 'false');
    const box = await menuButton.boundingBox();
    expect(box?.width).toBeGreaterThanOrEqual(44);
    expect(box?.height).toBeGreaterThanOrEqual(44);

    await menuButton.focus();
    await page.keyboard.press('Enter');
    const drawer = page.getByRole('dialog', { name: 'Menu' });
    await expect(menuButton).toHaveAttribute('aria-expanded', 'true');
    await expect(drawer).toBeVisible();
    await expect(drawer.getByRole('link', { name: 'Home' })).toBeFocused();

    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();
    await expect(menuButton).toBeFocused();
    await expect(menuButton).toHaveAttribute('aria-expanded', 'false');
  });
});

test.describe('homepage composition', () => {
  test('renders the approved desktop editorial sequence with authority-backed links and media', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1100 });
    await page.goto('/');

    const sections = page.locator('[data-home-section]');
    await expect(sections).toHaveCount(5);
    expect(await sections.evaluateAll((items) => items.map((item) => item.getAttribute('data-home-section')))).toEqual([
      'hero',
      'featured-stories',
      'module-index',
      'latest-stories',
      'small-space-guide',
    ]);

    const hero = page.locator('[data-home-section="hero"]');
    await expect(hero.getByRole('heading', { level: 1, name: 'Better Coffee for the Space You Have.' })).toBeVisible();
    const heroImage = hero.locator('img[src="/assets/site/home-hero-v1.webp"]');
    await expect(heroImage).toBeVisible();
    await expect(heroImage).toHaveJSProperty('complete', true);
    expect(await heroImage.evaluate((image: HTMLImageElement) => image.naturalWidth > 0)).toBe(true);
    await expect(hero.getByRole('link', { name: 'Explore All Stories' })).toHaveAttribute('href', '/all/');

    for (const [label, href] of [
      ['Recipes', '/recipes/'],
      ['Spaces', '/spaces/'],
      ['Equipment', '/equipment/'],
      ['Lifestyle', '/lifestyle/'],
    ] as const) {
      await expect(page.locator('[data-home-section="module-index"]').getByRole('link', { name: label })).toHaveAttribute('href', href);
    }

    await expect(page.getByRole('heading', { name: 'Most Read' })).toBeVisible();
    await expect(page.locator('[data-home-section="small-space-guide"]').getByRole('link', { name: 'Browse Spaces' })).toHaveAttribute('href', '/spaces/');
    await expect(page.getByRole('form', { name: /newsletter|subscription/i })).toHaveCount(0);
    await expect(page.getByText(/rigorous|technical archive|rental quarters|apartment coffee journal|selected from the journal|current edit|editorial order · newest published|editorial navigation/i)).toHaveCount(0);
  });

  test('uses the locked inset hero geometry and compact paper module index on desktop', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1100 });
    await page.goto('/');

    const heroImage = page.locator('.home-hero__image-wrap');
    const heroPanel = page.locator('.home-hero__copy');
    const imageBox = await heroImage.boundingBox();
    const panelBox = await heroPanel.boundingBox();
    expect(imageBox).not.toBeNull();
    expect(panelBox).not.toBeNull();
    expect(imageBox!.x).toBeGreaterThanOrEqual(20);
    expect(imageBox!.width / imageBox!.height).toBeGreaterThan(1.6);
    expect(imageBox!.width / imageBox!.height).toBeLessThanOrEqual(1.91);
    expect(Math.abs(panelBox!.x - imageBox!.x)).toBeLessThanOrEqual(2);
    expect(panelBox!.y).toBeGreaterThan(imageBox!.y);
    expect(panelBox!.y).toBeLessThan(imageBox!.y + imageBox!.height);

    const moduleIndex = page.locator('[data-home-section="module-index"]');
    await expect(moduleIndex).toHaveCSS('background-color', 'rgb(215, 216, 210)');
    expect((await moduleIndex.boundingBox())!.height).toBeLessThan(430);
    await expect(moduleIndex.locator('.module-index__grid > a')).toHaveCount(4);
    await expect(moduleIndex.locator('.module-index__grid > a p')).toHaveCount(0);
  });

  for (const width of [360, 375, 390, 414]) {
    test(`keeps the mobile homepage within the viewport at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      await page.goto('/');

      await expect(page.locator('[data-home-section="hero"]')).toBeVisible();
      await expect(page.locator('[data-home-section="featured-stories"]')).toBeVisible();
      const overflow = await page.locator('html').evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        offenders: [...document.querySelectorAll<HTMLElement>('body *')]
          .filter((element) => element.getBoundingClientRect().right > innerWidth + 0.5)
          .slice(0, 8)
          .map((element) => ({ tag: element.tagName, className: element.className, right: element.getBoundingClientRect().right })),
      }));
      expect(overflow.scrollWidth, JSON.stringify(overflow.offenders)).toBeLessThanOrEqual(width);
      expect(await page.locator('[data-home-section="hero"] img').evaluate((image: HTMLImageElement) => image.naturalWidth > 0)).toBe(true);

      const featuredImage = page.locator('[data-home-section="featured-stories"] .story-card--featured .story-card__image');
      const featuredImageBox = await featuredImage.boundingBox();
      expect(featuredImageBox).not.toBeNull();
      expect(featuredImageBox!.y).toBeLessThan(1000);

      const heroImageBox = await page.locator('.home-hero__image-wrap').boundingBox();
      const heroPanelBox = await page.locator('.home-hero__copy').boundingBox();
      expect(heroImageBox).not.toBeNull();
      expect(heroPanelBox).not.toBeNull();
      expect(heroImageBox!.x).toBeGreaterThanOrEqual(16);
      expect(heroPanelBox!.x).toBeGreaterThanOrEqual(16);
      expect(heroPanelBox!.y).toBeGreaterThanOrEqual(heroImageBox!.y + heroImageBox!.height);
      expect(featuredImageBox!.y).toBeGreaterThan(heroPanelBox!.y);
    });
  }

});

const landingRoutes = [
  {
    href: '/all/',
    heading: 'All Stories',
    activeLabel: 'All',
    slugs: [
      'morning-coffee-ritual',
      'coffee-journal',
      'espresso-setup-checklist-small-kitchens',
      'compact-espresso-setup-for-beginners',
      'small-coffee-bar-storage-ideas',
      'minimalist-coffee-corner-setup',
      'easy-matcha-latte-without-expensive-equipment',
      'brown-sugar-cold-foam-iced-latte',
    ],
  },
  {
    href: '/recipes/',
    heading: 'Recipes',
    activeLabel: 'Recipes',
    slugs: ['easy-matcha-latte-without-expensive-equipment', 'brown-sugar-cold-foam-iced-latte'],
  },
  {
    href: '/spaces/',
    heading: 'Spaces',
    activeLabel: 'Spaces',
    slugs: ['small-coffee-bar-storage-ideas', 'minimalist-coffee-corner-setup'],
  },
  {
    href: '/equipment/',
    heading: 'Equipment',
    activeLabel: 'Equipment',
    slugs: ['espresso-setup-checklist-small-kitchens', 'compact-espresso-setup-for-beginners'],
  },
  {
    href: '/lifestyle/',
    heading: 'Lifestyle',
    activeLabel: 'Lifestyle',
    slugs: [
      'weekend-cafe-ideas',
      'strawberry-matcha-breakfast-cafe-tray',
      'morning-coffee-ritual',
      'hosting-coffee-friends',
      'coffee-table-styling',
      'coffee-journal',
    ],
  },
] as const;

test.describe('All Stories and module landings', () => {
  for (const landing of landingRoutes) {
    test(`${landing.href} has the authority-backed active navigation and chronological results`, async ({ page }) => {
      const response = await page.goto(landing.href);
      expect(response?.status()).toBe(200);

      await expect(page.getByRole('heading', { level: 1, name: landing.heading })).toBeVisible();
      const navigation = page.getByRole('navigation', { name: 'Primary navigation' });
      await expect(navigation.getByRole('link', { name: landing.activeLabel })).toHaveAttribute('aria-current', 'page');
      await expect(navigation.locator('a[aria-current="page"]')).toHaveCount(1);

      const grid = page.locator('[data-story-grid]');
      await expect(grid).toBeVisible();
      const cards = grid.locator('[data-story-slug]');
      await expect(cards).toHaveCount(landing.slugs.length);
      expect(await cards.evaluateAll((items) => items.map((item) => item.getAttribute('data-story-slug')))).toEqual(landing.slugs);

      for (const slug of landing.slugs) {
        const card = grid.locator(`[data-story-slug="${slug}"]`);
        await expect(card.getByRole('link', { name: /read/i }).first()).toHaveAttribute('href', `/articles/${slug}/`);
        const image = card.locator('img');
        await expect(image).toHaveJSProperty('complete', true);
        expect(await image.evaluate((element: HTMLImageElement) => element.naturalWidth > 0)).toBe(true);
      }
    });
  }

  test('/all/ retains all modules in its archive order', async ({ page }) => {
    await page.goto('/all/');
    const modulesInOrder = await page.locator('[data-story-grid] [data-story-slug]').evaluateAll((items) =>
      items.map((item) => item.getAttribute('data-story-module')),
    );
    expect(modulesInOrder).toEqual(['lifestyle', 'lifestyle', 'equipment', 'equipment', 'spaces', 'spaces', 'recipes', 'recipes']);
  });

  for (const width of [360, 375, 390, 414]) {
    test(`keeps every landing route within the ${width}px viewport`, async ({ page }) => {
      await page.setViewportSize({ width, height: 800 });
      for (const landing of landingRoutes) {
        const response = await page.goto(landing.href);
        expect(response?.status()).toBe(200);
        await expect(page.locator('[data-story-grid]')).toBeVisible();
        expect(await page.locator('html').evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      }
    });
  }
});

test.describe('landing-page source fidelity contracts', () => {
  test('renders the approved archive index, split lead pair, and complete register from real articles', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/all/');

    await expect(page.locator('[data-all-index]')).toBeVisible();
    await expect(page.locator('[data-all-index] a')).toHaveCount(4);
    await expect(page.locator('[data-all-leads] [data-story-slug]')).toHaveCount(2);
    await expect(page.locator('[data-all-register] [data-story-slug]')).toHaveCount(6);

    const leads = page.locator('[data-all-leads]');
    const leadBox = await leads.boundingBox();
    expect(leadBox).not.toBeNull();
    expect(leadBox!.y).toBeLessThan(800);
    await expect(leads.locator('[data-story-slug]').first()).toBeVisible();
  });

  for (const [href, variant, markers] of [
    ['/recipes/', 'recipes', ['recipe-feature', 'recipe-register']],
    ['/spaces/', 'spaces', ['spatial-feature', 'spatial-rail', 'spatial-stories']],
    ['/equipment/', 'equipment', ['comparison-feature', 'comparison-register']],
    ['/lifestyle/', 'lifestyle', ['dossier-register', 'reading-band']],
  ] as const) {
    test(`${variant} uses its approved landing rhythm rather than the generic module grid`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(href);

      const landing = page.locator(`[data-landing-variant="${variant}"]`);
      await expect(landing).toBeVisible();
      for (const marker of markers) await expect(landing.locator(`[data-landing-marker="${marker}"]`)).toBeVisible();

      const firstMarkerBox = await landing.locator(`[data-landing-marker="${markers[0]}"]`).boundingBox();
      expect(firstMarkerBox).not.toBeNull();
      expect(firstMarkerBox!.y).toBeLessThan(800);
    });
  }

  test('visually distinguishes the active primary navigation item with the coffee-gold accent', async ({ page }) => {
    await page.goto('/equipment/');

    const navigation = page.getByRole('navigation', { name: 'Primary navigation' });
    const active = navigation.getByRole('link', { name: 'Equipment' });
    const inactive = navigation.getByRole('link', { name: 'Recipes' });
    await expect(active).toHaveAttribute('aria-current', 'page');
    await expect(active).toHaveCSS('color', 'rgb(216, 185, 90)');
    await expect(active).toHaveCSS('border-bottom-width', '2px');
    expect(await active.evaluate((link) => getComputedStyle(link).color)).not.toBe(
      await inactive.evaluate((link) => getComputedStyle(link).color),
    );
  });

  test('visually distinguishes the active mobile drawer item with the coffee-gold accent at 390px', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/spaces/');
    await page.getByRole('button', { name: 'Open menu' }).click();

    const navigation = page.getByRole('navigation', { name: 'Mobile navigation' });
    const active = navigation.getByRole('link', { name: 'Spaces' });
    const inactive = navigation.getByRole('link', { name: 'Recipes' });
    await expect(active).toHaveAttribute('aria-current', 'page');
    await expect(active).toHaveCSS('color', 'rgb(216, 185, 90)');
    await expect(active).toHaveCSS('border-bottom-width', '2px');
    expect(await active.evaluate((link) => getComputedStyle(link).color)).not.toBe(
      await inactive.evaluate((link) => getComputedStyle(link).color),
    );
  });

  test('loads a meaningful first viewport without an Astro toolbar, framework overlay, or console errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/all/');

    await expect(page.getByRole('heading', { level: 1, name: 'All Stories' })).toBeVisible();
    await expect(page.locator('astro-dev-toolbar, [data-astro-dev-toolbar], [data-astro-dev-toolbar-app]')).toHaveCount(0);
    await expect(page.locator('[data-all-leads]')).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('uses the full lead width for a module feature rather than leaving an empty desktop column', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/recipes/');

    const leads = page.locator('.story-grid--recipes .story-grid__leads');
    const leadItem = leads.locator('.story-grid__item').first();
    const leadsBox = await leads.boundingBox();
    const leadItemBox = await leadItem.boundingBox();
    expect(leadsBox).not.toBeNull();
    expect(leadItemBox).not.toBeNull();
    expect(leadItemBox!.width / leadsBox!.width).toBeGreaterThan(0.95);
  });

  for (const [href, variant, meaningfulMarker] of [
    ['/recipes/', 'recipes', 'recipe-register'],
    ['/spaces/', 'spaces', 'spatial-stories'],
    ['/equipment/', 'equipment', 'comparison-register'],
    ['/lifestyle/', 'lifestyle', 'dossier-register'],
  ] as const) {
    test(`${variant} keeps its named landing structure meaningful and full-width`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.goto(href);

      const landing = page.locator(`[data-landing-variant="${variant}"]`);
      const marker = landing.locator(`[data-landing-marker="${meaningfulMarker}"]`);
      await expect(marker).toBeVisible();
      expect((await marker.innerText()).trim().length + await marker.locator('a, article, blockquote').count()).toBeGreaterThan(0);
      await expect(marker).not.toHaveAttribute('aria-label', /stories|dossiers/i);

      const storyGroup = landing.locator(variant === 'lifestyle' ? '.story-grid__register' : '.story-grid__leads');
      const groupBox = await storyGroup.boundingBox();
      const storyItemBox = await storyGroup.locator('.story-grid__item').first().boundingBox();
      expect(groupBox).not.toBeNull();
      expect(storyItemBox).not.toBeNull();
      expect(storyItemBox!.width / groupBox!.width).toBeGreaterThan(0.95);
    });
  }

  for (const landing of landingRoutes) {
    test(`${landing.href} has a clean meaningful first viewport at desktop and mobile`, async ({ page }) => {
      const errors: string[] = [];
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
      });

      for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
        await page.setViewportSize(viewport);
        await page.goto(landing.href);
        await expect(page.getByRole('heading', { level: 1, name: landing.heading })).toBeVisible();
        await expect(page.locator('astro-dev-toolbar, [data-astro-dev-toolbar], [data-astro-dev-toolbar-app]')).toHaveCount(0);
        await expect(page.locator('[data-story-grid]').first()).toBeVisible();
      }
      expect(errors).toEqual([]);
    });
  }

  test('waits for every All archive image before producing the 390px evidence screenshot', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/all/');
    const images = page.locator('img');
    await expect(images).not.toHaveCount(0);
    for (let index = 0; index < await images.count(); index += 1) {
      await images.nth(index).scrollIntoViewIfNeeded();
    }
    await expect.poll(() => images.evaluateAll((items) => items.every((image) => {
      const element = image as HTMLImageElement;
      return element.complete && element.naturalWidth > 0;
    }))).toBe(true);
    await page.screenshot({
      path: '.superpowers/sdd/2026-09-04-diy-cafe-space-astro-implementation/task-7-screenshots/all-mobile-390.png',
      fullPage: true,
    });
  });
});

const articleRoutes = [
  ['brown-sugar-cold-foam-iced-latte', 'Brown Sugar Cold Foam Iced Latte'],
  ['easy-matcha-latte-without-expensive-equipment', 'Easy Matcha Latte Recipe Without Expensive Equipment'],
  ['minimalist-coffee-corner-setup', 'Minimalist Coffee Corner Setup Guide'],
  ['small-coffee-bar-storage-ideas', 'Small Coffee Bar Storage Ideas'],
  ['compact-espresso-setup-for-beginners', 'Compact Espresso Setup for Beginners'],
  ['espresso-setup-checklist-small-kitchens', 'Espresso Setup Checklist for Small Kitchens'],
  ['coffee-journal', 'Coffee Journal'],
  ['morning-coffee-ritual', 'Morning Coffee Ritual'],
] as const;

const legalRoutes = [
  ['/privacy-policy/', 'Privacy Policy', 'Privacy Policy', ['Introduction', 'Information We May Collect', 'Policy Changes']],
  ['/terms/', 'Terms of Use', 'Terms', ['Acceptance', 'Informational Content Only', 'Contact']],
  ['/user-agreement/', 'User Agreement', 'User Agreement', ['Responsible Use', 'No Account, Comment, Payment, or Subscription Services', 'Related Policies']],
  ['/affiliate-disclosure/', 'Affiliate Disclosure', 'Affiliate Disclosure', []],
] as const;

const functionalQaRoutes = [
  ['/', 'DIY Cafe Space'],
  ['/all/', 'All Stories'],
  ['/recipes/', 'Recipes'],
  ['/spaces/', 'Spaces'],
  ['/equipment/', 'Equipment'],
  ['/lifestyle/', 'Lifestyle'],
  ...articleRoutes.map(([slug, title]) => [`/articles/${slug}/`, title] as const),
  ['/about/', 'About DIY Cafe Space'],
  ['/contact/', 'Contact DIY Cafe Space'],
  ...legalRoutes.map(([href, title]) => [href, title] as const),
] as const;

test.describe('article detail and trust routes', () => {
  for (const width of [360, 375, 390, 414]) {
    test(`keeps every article document and code block within the ${width}px viewport`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      for (const [slug] of articleRoutes) {
        const response = await page.goto(`/articles/${slug}/`);
        expect(response?.status(), slug).toBe(200);
        const htmlWidth = await page.locator('html').evaluate(() => document.documentElement.scrollWidth);
        expect(htmlWidth, slug).toBeLessThanOrEqual(width);
        for (const pre of await page.locator('[data-article-body] pre').all()) {
          expect(await pre.evaluate((element) => element.scrollWidth), `${slug} code block`).toBeLessThanOrEqual(width);
        }
      }
    });
  }

  test('builds every canonical article detail route with semantic content, local figures, and correct date state', async ({ page }) => {
    for (const [slug, title] of articleRoutes) {
      const response = await page.goto(`/articles/${slug}/`);
      expect(response?.status(), slug).toBe(200);

      const article = page.locator('[data-article-detail]');
      await expect(article).toBeVisible();
      await expect(article.getByRole('heading', { level: 1, name: title })).toHaveCount(1);
      await expect(article.locator('[data-article-metadata]')).toContainText('Published');
      await expect(article.locator('[data-article-metadata]')).not.toContainText('Updated');

      const featuredImage = article.locator('[data-article-featured-image] img');
      const closingImage = article.locator('[data-article-closing-image] img');
      await expect(featuredImage).toHaveAttribute('src', new RegExp(`^/assets/articles/${slug}/hero\\.png$`));
      await expect(closingImage).toHaveAttribute('src', new RegExp(`^/assets/articles/${slug}/process\\.png$`));
      expect(await featuredImage.evaluate((image: HTMLImageElement) => image.naturalWidth > 0)).toBe(true);
      await closingImage.scrollIntoViewIfNeeded();
      await expect.poll(() => closingImage.evaluate((image: HTMLImageElement) => image.naturalWidth > 0)).toBe(true);

      const body = article.locator('[data-article-body]');
      await expect(body).toBeVisible();
      await expect(body.locator('h2')).not.toHaveCount(0);
      await expect(body.locator('script, iframe, style')).toHaveCount(0);
      expect(await body.boundingBox()).not.toBeNull();
      expect((await body.boundingBox())!.y).toBeGreaterThan((await featuredImage.boundingBox())!.y);
      expect((await closingImage.boundingBox())!.y).toBeGreaterThan((await body.boundingBox())!.y);
      await expect(article.locator('[data-article-faq], [data-article-related]')).toHaveCount(0);
    }
  });

  test('renders source citations as safe external links without raw HTML injection', async ({ page }) => {
    await page.goto('/articles/easy-matcha-latte-without-expensive-equipment/');
    const sourceLinks = page.locator('[data-article-body] h2', { hasText: 'Sources' }).locator('xpath=..').locator('a');
    await expect(sourceLinks).toHaveCount(3);
    for (let index = 0; index < await sourceLinks.count(); index += 1) {
      await expect(sourceLinks.nth(index)).toHaveAttribute('href', /^https:\/\//);
    }
    await expect(page.locator('[data-article-body] script')).toHaveCount(0);
  });

  test('loads the local closing figure for a full-page article capture without requiring a scroll trigger', async ({ page }) => {
    await page.goto('/articles/easy-matcha-latte-without-expensive-equipment/');
    const closingImage = page.locator('[data-article-closing-image] img');
    await expect.poll(() => closingImage.evaluate((image: HTMLImageElement) => image.naturalWidth > 0), { timeout: 2000 }).toBe(true);
  });

  test('renders truthful About and Contact pages from the trust-page authority without forms or unsupported contact controls', async ({ page }) => {
    for (const [href, title, uniqueCopy] of [
      ['/about/', 'About DIY Cafe Space', 'What we cover'],
      ['/contact/', 'Contact DIY Cafe Space', 'Before sending information'],
    ] as const) {
      const response = await page.goto(href);
      expect(response?.status(), href).toBe(200);
      const trustPage = page.locator('[data-trust-page]');
      await expect(trustPage.getByRole('heading', { level: 1, name: title })).toBeVisible();
      await expect(trustPage.getByRole('heading', { level: 2, name: uniqueCopy })).toBeVisible();
      await expect(trustPage.locator('form, input, textarea, button[type="submit"]')).toHaveCount(0);
    }
  });

  test('renders every independent canonical legal document in full and cross-links the legal registry', async ({ page }) => {
    for (const [href, title, _label, requiredSections] of legalRoutes) {
      const response = await page.goto(href);
      expect(response?.status(), href).toBe(200);
      const legal = page.locator('[data-legal-document]');
      await expect(legal.getByRole('heading', { level: 1, name: title })).toHaveCount(1);
      for (const section of requiredSections) await expect(legal.getByRole('heading', { level: 2, name: section })).toBeVisible();
      const registry = page.getByRole('navigation', { name: 'Legal documents' });
      for (const [linkedHref, _linkedTitle, linkedLabel] of legalRoutes) {
        await expect(registry.getByRole('link', { name: linkedLabel })).toHaveAttribute('href', linkedHref);
      }
    }
  });

  test('renders canonical Legal backtick paths as same-origin links rather than literal artifacts', async ({ page }) => {
    await page.goto('/user-agreement/');
    const legal = page.locator('[data-legal-document]');
    await expect(legal.getByRole('link', { name: '/privacy-policy/' })).toHaveAttribute('href', '/privacy-policy/');
    await expect(legal.getByRole('link', { name: '/terms/' })).toHaveAttribute('href', '/terms/');
    await expect(legal).not.toContainText('`/privacy-policy/`');
  });

  test('projects every canonical Legal heading and paragraph boundary without omissions, including Affiliate', async ({ page }) => {
    for (const [href, filename] of [
      ['/privacy-policy/', 'privacy-policy.md'], ['/terms/', 'terms.md'], ['/user-agreement/', 'user-agreement.md'], ['/affiliate-disclosure/', 'affiliate-disclosure.md'],
    ] as const) {
      const document = await readFile(path.join(process.cwd(), 'src', 'data', 'legal', filename), 'utf8');
      const expectedBlocks = document.trim().split(/\r?\n\r?\n/).map((block) => block.replace(/^#+\s+/, '').replaceAll('`', '').replaceAll('\n', ' ').trim());
      await page.goto(href);
      const legal = page.locator('[data-legal-document]');
      for (const block of expectedBlocks) await expect(legal).toContainText(block);
    }
  });

  test('uses approved desktop editorial rails and planar trust bands rather than a linear reading stack', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/articles/easy-matcha-latte-without-expensive-equipment/');
    const articleRail = await page.locator('.article-detail__rail').boundingBox();
    const articleBody = await page.locator('[data-article-body]').boundingBox();
    expect(articleRail?.x).toBeLessThan(articleBody?.x ?? 0);
    expect(articleRail?.y).toBeLessThanOrEqual(articleBody?.y ?? 0);
    await page.goto('/about/');
    await expect(page.locator('.trust-page__band')).toHaveCount(2);
    await expect(page.locator('.trust-page__closing')).toHaveCSS('background-color', 'rgb(35, 68, 56)');
    await page.goto('/privacy-policy/');
    const legalRail = await page.locator('.legal-layout__rail').boundingBox();
    const legalBody = await page.locator('.legal-layout__content').boundingBox();
    expect(legalRail?.x).toBeLessThan(legalBody?.x ?? 0);
  });

  for (const width of [360, 375, 390, 414]) {
    test(`keeps article, trust, and legal reading layouts within the ${width}px viewport`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      for (const href of [
        '/articles/easy-matcha-latte-without-expensive-equipment/',
        '/about/',
        '/contact/',
        '/privacy-policy/',
      ]) {
        const response = await page.goto(href);
        expect(response?.status(), href).toBe(200);
        expect(await page.locator('html').evaluate(() => document.documentElement.scrollWidth), href).toBeLessThanOrEqual(width);
      }
    });
  }

  test('audits every declared route across desktop and required mobile widths without broken local navigation, media, overflow, clipping, or hidden focus', async ({ page }) => {
    test.setTimeout(180_000);
    const consoleErrors: string[] = [];
    const pageErrors: string[] = [];
    const failedImageRequests: string[] = [];
    const rejectedImageResponses: string[] = [];
    const discoveredInternalLinks = new Set<string>();
    page.on('console', (message) => {
      if (message.type() === 'error') consoleErrors.push(message.text());
    });
    page.on('pageerror', (error) => pageErrors.push(error.message));
    page.on('requestfailed', (request) => {
      if (request.resourceType() === 'image') failedImageRequests.push(`${request.url()}: ${request.failure()?.errorText ?? 'unknown failure'}`);
    });
    page.on('response', (response) => {
      if (response.request().resourceType() === 'image' && response.status() >= 400) {
        rejectedImageResponses.push(`${response.status()} ${response.url()}`);
      }
    });

    for (const viewport of [
      { width: 1440, height: 900 },
      { width: 360, height: 844 },
      { width: 375, height: 844 },
      { width: 390, height: 844 },
      { width: 414, height: 844 },
    ]) {
      await page.setViewportSize(viewport);
      for (const [href, heading] of functionalQaRoutes) {
        const response = await page.goto(href);
        expect(response?.status(), href).toBe(200);
        await expect(page.locator('h1'), href).toHaveCount(1);
        const renderedHeading = href === '/' ? 'Better Coffee for the Space You Have.' : heading;
        await expect(page.getByRole('heading', { level: 1, name: renderedHeading })).toHaveCount(1);
        const title = await page.title();
        expect(title.trim(), `${href} title`).toBeTruthy();
        expect(title, `${href} title`).toContain(heading);
        await expect(page.locator('main')).toBeVisible();
        await expect(page.locator('astro-dev-toolbar, [data-astro-dev-toolbar], [data-astro-dev-toolbar-app], vite-error-overlay, nextjs-portal, #webpack-dev-server-client-overlay')).toHaveCount(0);
        expect(await page.locator('html').evaluate(() => document.documentElement.scrollWidth), href).toBeLessThanOrEqual(viewport.width);

        const primaryContent = await page.locator('main').boundingBox();
        expect(primaryContent, `${href} primary content`).not.toBeNull();
        expect(primaryContent!.x, `${href} primary content`).toBeGreaterThanOrEqual(0);
        expect(primaryContent!.x + primaryContent!.width, `${href} primary content`).toBeLessThanOrEqual(viewport.width + 1);
        const textBounds = await page.locator('main :is(h1, h2, h3, p, li, a)').evaluateAll((elements) => elements
          .filter((element) => {
            const style = getComputedStyle(element);
            const box = element.getBoundingClientRect();
            return style.visibility !== 'hidden' && style.display !== 'none' && box.width > 0 && box.height > 0;
          })
          .map((element) => {
            const box = element.getBoundingClientRect();
            return { text: element.textContent?.trim().slice(0, 40) ?? '', left: box.left, right: box.right };
          }));
        expect(textBounds, `${href} meaningful text`).not.toHaveLength(0);
        for (const text of textBounds) {
          expect(text.left, `${href} left-clipped text: ${text.text}`).toBeGreaterThanOrEqual(-1);
          expect(text.right, `${href} right-clipped text: ${text.text}`).toBeLessThanOrEqual(viewport.width + 1);
        }

        const skipLink = page.getByRole('link', { name: 'Skip to main content' });
        await skipLink.focus();
        await expect(skipLink).toBeFocused();
        const focusBox = await skipLink.boundingBox();
        expect(focusBox, `${href} skip-link focus`).not.toBeNull();
        expect(focusBox!.x, `${href} skip-link focus`).toBeGreaterThanOrEqual(0);
        expect(focusBox!.y, `${href} skip-link focus`).toBeGreaterThanOrEqual(0);
        expect(focusBox!.width, `${href} skip-link focus`).toBeGreaterThanOrEqual(44);
        expect(focusBox!.height, `${href} skip-link focus`).toBeGreaterThanOrEqual(44);
        await page.keyboard.press('Tab');
        const keyboardFocus = await page.evaluate(() => {
          const element = document.activeElement as HTMLElement | null;
          const box = element?.getBoundingClientRect();
          return {
            label: element?.getAttribute('aria-label') ?? element?.textContent?.trim() ?? '',
            isSkipLink: element?.id === 'skip-link',
            focusVisible: element?.matches(':focus-visible') ?? false,
            left: box?.left ?? -1,
            right: box?.right ?? -1,
            top: box?.top ?? -1,
            bottom: box?.bottom ?? -1,
          };
        });
        expect(keyboardFocus.isSkipLink, `${href} next keyboard focus`).toBe(false);
        expect(keyboardFocus.focusVisible, `${href} next keyboard focus`).toBe(true);
        expect(keyboardFocus.left, `${href} next keyboard focus: ${keyboardFocus.label}`).toBeGreaterThanOrEqual(0);
        expect(keyboardFocus.right, `${href} next keyboard focus: ${keyboardFocus.label}`).toBeLessThanOrEqual(viewport.width + 1);
        expect(keyboardFocus.top, `${href} next keyboard focus: ${keyboardFocus.label}`).toBeGreaterThanOrEqual(0);
        expect(keyboardFocus.bottom, `${href} next keyboard focus: ${keyboardFocus.label}`).toBeLessThanOrEqual(viewport.height + 1);

        for (const hrefValue of await page.locator('a[href]').evaluateAll((links) => links.map((link) => link.getAttribute('href')))) {
          if (hrefValue?.startsWith('/') && !hrefValue.startsWith('//') && !hrefValue.startsWith('/#')) {
            discoveredInternalLinks.add(hrefValue.split('#')[0]);
          }
        }

        const images = page.locator('img');
        for (let index = 0; index < await images.count(); index += 1) {
          const image = images.nth(index);
          const source = await image.getAttribute('src');
          expect(source, `${href} image ${index} source`).toMatch(/^\/assets\//);
          await image.scrollIntoViewIfNeeded();
          await expect.poll(async () => image.evaluate(async (element: HTMLImageElement) => {
            try {
              await element.decode();
              return true;
            } catch {
              return false;
            }
          }), { message: `${href} image ${index} should decode` }).toBe(true);
        }
      }
    }

    expect([...discoveredInternalLinks].sort()).toEqual(functionalQaRoutes.map(([href]) => href).sort());
    for (const href of discoveredInternalLinks) {
      const response = await page.request.get(href);
      expect(response.status(), `internal link ${href}`).toBe(200);
    }
    expect(consoleErrors).toEqual([]);
    expect(pageErrors).toEqual([]);
    expect(failedImageRequests).toEqual([]);
    expect(rejectedImageResponses).toEqual([]);
  });
});
