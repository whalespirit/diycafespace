import { test, expect } from '@playwright/test';

for (const width of [390, 832, 833, 834, 850, 875, 900, 925, 950, 1440]) {
  test(`round2: All cards and media remain contained at ${width}px`, async ({ page }) => {
    // A height-derived minimum width must not push an image beyond its grid column.
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/all/');
    await page.evaluate(async () => {
      await document.fonts.ready;
      for (const image of document.images) { image.loading = 'eager'; await image.decode(); }
    });
    expect.soft(await page.evaluate(() => document.documentElement.scrollWidth), 'document width').toBe(width);
    for (const card of await page.locator('.archive-landing .story-card').all()) {
      const bounds = await card.boundingBox();
      const parent = await card.locator('..').boundingBox();
      expect.soft(bounds!.x, 'card left').toBeGreaterThanOrEqual(parent!.x - 1);
      expect.soft(bounds!.x + bounds!.width, 'card right').toBeLessThanOrEqual(parent!.x + parent!.width + 1);
      expect.soft(bounds!.x + bounds!.width, 'card inside document').toBeLessThanOrEqual(width);
      for (const media of await card.locator('.story-card__image, .story-card__image img').all()) {
        const box = await media.boundingBox();
        expect.soft(box!.x, 'media left').toBeGreaterThanOrEqual(bounds!.x - 1);
        expect.soft(box!.x + box!.width, 'media right').toBeLessThanOrEqual(bounds!.x + bounds!.width + 1);
        expect.soft(box!.y + box!.height, 'media bottom').toBeLessThanOrEqual(bounds!.y + bounds!.height + 1);
      }
    }
    const lead = await page.locator('[data-all-leads]').boundingBox();
    const index = await page.locator('[data-all-index]').boundingBox();
    expect.soft(index!.x + index!.width, 'masthead index right').toBeLessThanOrEqual(width);
    expect.soft(lead!.x + lead!.width, 'lead grid right').toBeLessThanOrEqual(width);
  });
}

test('round1: Home lead keeps a full-width 16:10 photo above forest copy at desktop and mobile', async ({ page }) => {
  // Selected Candidate 002 lead is flex-col with an aspect-[16/10] image.
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const lead = page.locator('.home-featured .story-card--featured');
    const box = await lead.boundingBox();
    const media = await lead.locator('.story-card__image').boundingBox();
    const copy = await lead.locator('.story-card__content').boundingBox();
    expect.soft(Math.abs(media!.width - box!.width), `${width}: full-width image`).toBeLessThan(1);
    expect.soft(media!.width / media!.height, `${width}: 16:10 image`).toBeCloseTo(1.6, 2);
    expect.soft(Math.abs(copy!.x - media!.x), `${width}: vertical alignment`).toBeLessThan(1);
    expect.soft(Math.abs(copy!.y - media!.y - media!.height), `${width}: copy below image`).toBeLessThan(1);
  }
});

test('Home secondary features align beside the lead card as two horizontal rows', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/');
  const lead = await page.locator('.home-featured .story-card--featured').boundingBox();
  const group = await page.locator('.featured-stories__secondary').boundingBox();
  const cards = page.locator('.featured-stories__secondary .story-card');
  const first = await cards.nth(0).boundingBox();
  const second = await cards.nth(1).boundingBox();
  const image = await cards.nth(0).locator('.story-card__image').boundingBox();
  const copy = await cards.nth(0).locator('.story-card__content').boundingBox();
  expect.soft(Math.abs(lead!.y - group!.y)).toBeLessThanOrEqual(1);
  expect.soft(Math.abs((lead!.y + lead!.height) - (group!.y + group!.height))).toBeLessThanOrEqual(1);
  expect.soft(image!.x + image!.width).toBeLessThanOrEqual(copy!.x + 1);
  expect.soft(Math.abs(first!.height - second!.height)).toBeLessThanOrEqual(1);
});

test('Home uses the approved hero hierarchy and a two-line desktop guide title', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/');
  await expect(page.locator('.home-hero__eyebrow')).toHaveText('DIY Cafe Space');
  await expect(page.locator('.home-hero h1')).toHaveText('Better Coffee for the Space You Have.');
  const guideTitle = page.locator('.guide-band h2');
  const lineHeight = Number.parseFloat(await guideTitle.evaluate((element) => getComputedStyle(element).lineHeight));
  const height = await guideTitle.evaluate((element) => element.getBoundingClientRect().height);
  expect.soft(height).toBeLessThanOrEqual(lineHeight * 2.1);
});

test('Home editorial headings avoid duplicate rules and the Latest and Most Read panels align', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/');

  for (const section of ['.home-featured', '.home-latest__grid > div', '.home-most-read']) {
    await expect.soft(page.locator(`${section} .section-heading`)).toHaveCSS('border-bottom-width', '0px');
  }
  await expect.soft(page.locator('.story-list__item').first()).toHaveCSS('border-top-width', '0px');
  await expect.soft(page.locator('.ranked-list')).toHaveCSS('border-top-width', '0px');

  const latest = await page.locator('.home-latest__grid > div').boundingBox();
  const mostRead = await page.locator('.home-most-read').boundingBox();
  const latestList = await page.locator('.story-list').boundingBox();
  const rankedList = await page.locator('.ranked-list').boundingBox();
  const latestAction = await page.locator('.home-latest__all-link').boundingBox();
  expect.soft(Math.abs(latest!.y - mostRead!.y)).toBeLessThanOrEqual(1);
  expect.soft(Math.abs((latest!.y + latest!.height) - (mostRead!.y + mostRead!.height))).toBeLessThanOrEqual(1);
  expect.soft(Math.abs((latestList!.y + latestList!.height) - (rankedList!.y + rankedList!.height))).toBeLessThanOrEqual(1);
  expect.soft(latestAction!.y).toBeGreaterThanOrEqual(rankedList!.y + rankedList!.height);
  await expect.soft(page.locator('.home-most-read')).toHaveCSS('border-left-width', '1px');
});

test('Home keeps Browse All between Latest Stories and Most Read on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const latest = await page.locator('.story-list').boundingBox();
  const action = await page.locator('.home-latest__all-link').boundingBox();
  const mostRead = await page.locator('.home-most-read').boundingBox();
  expect.soft(action!.y).toBeGreaterThanOrEqual(latest!.y + latest!.height);
  expect.soft(action!.y + action!.height).toBeLessThanOrEqual(mostRead!.y);
});

test('round1: All module index sits compactly beside the masthead without changing Home index', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/all/');
  const heading = await page.locator('h1').boundingBox();
  const index = await page.locator('[data-all-index]').boundingBox();
  const leads = await page.locator('[data-all-leads]').boundingBox();
  expect.soft(index!.x).toBeGreaterThan(heading!.x + heading!.width);
  expect.soft(index!.y).toBeLessThan(heading!.y + heading!.height);
  expect.soft(index!.height).toBeLessThan(110);
  expect.soft(leads!.y).toBeLessThan(350);
  await page.goto('/');
  expect((await page.locator('.module-index__grid a').first().boundingBox())!.height).toBeGreaterThan(130);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/all/');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expect(page.locator('[data-all-index] a')).toHaveCount(4);
});

test('round1: Equipment reading register uses light source plane and paper rows with dark text and rules', async ({ page }) => {
  await page.goto('/equipment/');
  const register = page.locator('.module-landing__comparison-register');
  await expect.soft(register).toHaveCSS('background-color', 'rgb(243, 244, 238)');
  await expect.soft(register).toHaveCSS('color', 'rgb(33, 29, 26)');
  await expect.soft(register.locator('a').first()).toHaveCSS('background-color', 'rgb(215, 216, 210)');
  await expect.soft(register.locator('a').first()).toHaveCSS('border-bottom-color', 'rgb(33, 29, 26)');
});

test('round1: Legal document navigation follows title and precedes summary in DOM and layout', async ({ page }) => {
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/privacy-policy/');
    expect.soft(await page.locator('.legal-layout__nav').evaluate(nav => {
      const title = document.querySelector('.legal-layout h1')!;
      const summary = document.querySelector('.legal-layout__summary')!;
      return !!(title.compareDocumentPosition(nav) & Node.DOCUMENT_POSITION_FOLLOWING)
        && !!(nav.compareDocumentPosition(summary) & Node.DOCUMENT_POSITION_FOLLOWING);
    })).toBe(true);
    const nav = await page.locator('.legal-layout__nav').boundingBox();
    const summary = await page.locator('.legal-layout__summary').boundingBox();
    expect.soft(nav!.y + nav!.height).toBeLessThanOrEqual(summary!.y);
  }
});

test('keeps article hero in the approved wide landscape proportion with separation before prose', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/articles/easy-matcha-latte-without-expensive-equipment/');
  const hero = await page.locator('[data-article-featured-image]').boundingBox();
  const body = await page.locator('[data-article-body]').boundingBox();
  expect.soft(hero!.width / hero!.height).toBeGreaterThan(2);
  expect.soft(body!.y - hero!.y - hero!.height).toBeGreaterThanOrEqual(40);
});

test('preserves the equipment feature beside its reading register at desktop', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/equipment/');
  const feature = await page.locator('.module-landing__comparison-flow').boundingBox();
  const register = await page.locator('.module-landing__comparison-register').boundingBox();
  expect.soft(register!.x).toBeGreaterThan(feature!.x + feature!.width);
  expect.soft(Math.abs(register!.y - feature!.y)).toBeLessThan(5);
});

test('bounds editorial feature imagery and keeps module titles and actions in the first viewport', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const route of ['/recipes/', '/spaces/', '/equipment/']) {
    await page.goto(route);
    const heading = await page.locator('h1').boundingBox();
    expect.soft(heading!.height, `${route} oversized masthead`).toBeLessThan(90);
    const lead = page.locator('.story-grid__leads .story-card').first();
    const image = await lead.locator('.story-card__image').boundingBox();
    expect.soft(image!.height, `${route} portrait stretch`).toBeLessThan(620);
    const action = await lead.locator('.story-card__link').boundingBox();
    expect.soft(action!.y + action!.height, `${route} feature action below fold`).toBeLessThan(900);
  }
});

test('keeps the All lead media inside its colored card and uses an airy two-card gutter', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/all/');
  const cards = page.locator('[data-all-leads] > .story-grid__item');
  const first = await cards.nth(0).boundingBox();
  const second = await cards.nth(1).boundingBox();
  expect.soft(second!.x - first!.x - first!.width).toBeGreaterThanOrEqual(20);
  for (const card of await cards.all()) {
    const bounds = await card.boundingBox();
    const media = await card.locator('img').boundingBox();
    expect.soft(media!.x + media!.width).toBeLessThanOrEqual(bounds!.x + bounds!.width + 1);
  }
});

test('preserves forest recipe panels and uses the approved compact Lifestyle register', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/recipes/');
  await expect.soft(page.locator('.story-grid__leads > :first-child')).toHaveCSS('background-color', 'rgb(35, 68, 56)');
  await page.goto('/lifestyle/');
  await expect.soft(page.locator('.story-card--featured')).toHaveCount(0);
  const stories = page.locator('[data-lifestyle-register] [data-story-slug]');
  await expect.soft(stories).toHaveCount(6);
  const media = await stories.first().locator('.story-card__image').boundingBox();
  const panel = await stories.first().locator('.story-card__content').boundingBox();
  expect.soft(media!.x).toBeLessThan(panel!.x);
  expect.soft(Math.abs(media!.y - panel!.y)).toBeLessThan(2);
});

test('renders trust summaries as normal reading copy and restores the approved About photographic plane', async ({ page }) => {
  for (const route of ['/about/', '/contact/']) {
    await page.goto(route);
    await expect.soft(page.locator('.trust-page header > p:last-child')).toHaveCSS('text-transform', 'none');
    await expect.soft(page.locator('.trust-page header > p:last-child')).toHaveCSS('font-weight', '400');
  }
  await page.goto('/about/');
  await expect(page.locator('main img[src="/assets/site/home-hero-v1.webp"]')).toHaveCount(1);
});

test('uses a readable legal summary band and sans-serif legal headings', async ({ page }) => {
  await page.goto('/privacy-policy/');
  await expect.soft(page.locator('.legal-layout__summary')).toHaveCSS('text-transform', 'none');
  await expect.soft(page.locator('.legal-layout__summary')).toHaveCSS('background-color', 'rgb(35, 68, 56)');
  expect(await page.locator('.legal-layout h1').evaluate(e => getComputedStyle(e).fontFamily)).not.toContain('Georgia');
});
