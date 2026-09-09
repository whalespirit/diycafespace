# Astro data contract v1

## Authority and collection

`src/config/site.ts` is the sole authority for editorial module slugs. The Astro `articles` collection and the standalone validator derive their allowed module values from that file.

Each Markdown/MDX article supplies these frontmatter fields: `module`, `title`, `excerpt`, `featuredImage`, `closingImage`, `tags`, `faq`, `relatedPosts`, `publishedAt`, optional `updatedAt`, `seoTitle`, and `seoDescription`, plus a string body. `slug` is not duplicated in frontmatter.

The canonical article slug is the lowercase kebab-case filename (and therefore the Astro collection entry identity). Production Markdown/MDX files must be top-level entries under `src/content/articles/` so one entry maps to the top-level `/articles/[slug]/` route. The standalone validator injects this filename-derived slug before shared validation and rejects nested article paths, invalid filename slugs, and redundant frontmatter slugs. JSON array fixtures retain an explicit `slug` because one JSON file may contain multiple records; production route entries use Markdown/MDX filename identity.

Articles are stored under `src/content/articles/` as Markdown/MDX with YAML frontmatter or JSON arrays. The JSON root is always an array. Markdown and MDX bodies become the article body; JSON articles include `body` directly.

## Validation rules

- Slugs are unique across the collection.
- Each module resolves to the configured editorial hierarchy; invalid modules are orphaned articles and fail validation.
- Required text fields are non-empty; `tags`, `faq`, and `relatedPosts` are arrays; body is a string.
- Media paths are relative, use the `assets/` root, contain no parent traversal, and must resolve to existing regular files. URLs and Unix or Windows absolute paths are rejected.
- Publication and update timestamps must parse. Initial projection uses `updatedAt === publishedAt`; later revisions may use a later `updatedAt`, but an update may never predate publication. Consumers display an update only when it is later than publication.
- Every `relatedPosts` slug resolves to an article.

`npm run validate:data` requires `src/content/articles/` to exist, then scans it. It accepts an empty existing collection during scaffolding and prints exactly `Data validation PASS` when valid. It also verifies that `src/config/site.ts` and `src/content.config.ts` exist and are UTF-8 without a BOM. On failure it prints stable validation issue codes and exits with status 1.

## Consumer helpers

`getPublishedArticles` returns a new list ordered by newest `publishedAt` first, using slug order as a deterministic tie-breaker. `getArticlesByModule` filters that ordered list. `getRelatedArticles` follows the declared related-slug order and omits unresolved values; validation prevents unresolved values in production data.
