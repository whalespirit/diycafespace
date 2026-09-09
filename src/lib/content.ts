import type { ArticleInput } from './validate';

function byPublicationDateDescending(left: ArticleInput, right: ArticleInput): number {
  const dateDifference = Date.parse(right.publishedAt) - Date.parse(left.publishedAt);
  return dateDifference || left.slug.localeCompare(right.slug);
}

export function getPublishedArticles(entries: readonly ArticleInput[]): ArticleInput[] {
  return [...entries].sort(byPublicationDateDescending);
}

export function getArticlesByModule(entries: readonly ArticleInput[], moduleSlug: ArticleInput['module']): ArticleInput[] {
  return getPublishedArticles(entries.filter((entry) => entry.module === moduleSlug));
}

export function getRelatedArticles(entry: ArticleInput, entries: readonly ArticleInput[]): ArticleInput[] {
  const entriesBySlug = new Map(entries.map((candidate) => [candidate.slug, candidate]));

  return entry.relatedPosts.flatMap((slug) => {
    const relatedEntry = entriesBySlug.get(slug);
    return relatedEntry ? [relatedEntry] : [];
  });
}
