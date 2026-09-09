import { expect, test } from '@playwright/test';

test('lifestyle presents every story in one compact horizontal register', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/lifestyle/');

  const landing = page.locator('[data-landing-variant="lifestyle"]');
  const register = landing.locator('[data-lifestyle-register]');
  const stories = register.locator('[data-story-slug]');

  await expect(landing.locator('[data-landing-marker="chronicle-feature"]')).toHaveCount(0);
  await expect(landing.locator('.story-card--featured')).toHaveCount(0);
  await expect(stories).toHaveCount(6);
  await expect(stories.first()).toHaveAttribute('data-story-slug', 'weekend-cafe-ideas');

  const firstCard = stories.first().locator('.story-card');
  const imageBox = await firstCard.locator('.story-card__image').boundingBox();
  const contentBox = await firstCard.locator('.story-card__content').boundingBox();
  expect(imageBox).not.toBeNull();
  expect(contentBox).not.toBeNull();
  expect(imageBox!.x).toBeLessThan(contentBox!.x);
  expect(Math.abs(imageBox!.y - contentBox!.y)).toBeLessThan(2);
});
