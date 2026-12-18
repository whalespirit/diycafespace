import type { ArticleInput } from './validate';

export const ARCHIVE_LEAD_COUNT = 2;
export const ARCHIVE_PAGE_SIZE = 6;

export function getArchivePageCount(articleCount: number): number {
  const cardCount = Math.max(0, articleCount - ARCHIVE_LEAD_COUNT);
  return Math.max(1, Math.ceil(cardCount / ARCHIVE_PAGE_SIZE));
}

export function getArchiveCardsForPage<T extends ArticleInput>(articles: readonly T[], page: number): T[] {
  const start = ARCHIVE_LEAD_COUNT + (page - 1) * ARCHIVE_PAGE_SIZE;
  return articles.slice(start, start + ARCHIVE_PAGE_SIZE);
}
