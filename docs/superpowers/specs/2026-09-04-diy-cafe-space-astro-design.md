# DIY Cafe Space — Astro Implementation Design

## Purpose

Build a maintainable English editorial website for U.S. apartment residents who want better home coffee in limited space and on a reasonable budget. The implementation must reproduce the user-approved Stitch visual system while treating Stitch copy, measurements, test claims, dates, people, prices, and legal statements as non-authoritative layout samples.

## Authority order

1. Approved screenshots listed in `docs/planning/02-stitch-final-screenshot-manifest-v1.json`.
2. Approved Stitch HTML/CSS in the Skill 02 production-source archive.
3. Approved local brand assets in `assets/brand/`.
4. Skill 01 blueprint, legal draft, hierarchy, SEO/GEO map, and time policy for structure and content.

The original mobile homepage and original single-letter icon are superseded and must not appear in production.

## Technical approach

Use Astro as a static, content-driven site. Shared layouts and components provide the visual structure; project data and Markdown/content collections provide navigation, modules, articles, dates, metadata, and Legal copy. No external CMS, database, account system, newsletter provider, comment platform, checkout, or runtime API is required.

The site must build without remote runtime dependencies. Approved images, logos, icons, and fonts used in production are stored locally. Remote Stitch image URLs are source references only and are replaced or localized during implementation.

## Routes

- `/` — Home
- `/all/` — aggregate of all four editorial modules
- `/recipes/`
- `/spaces/`
- `/equipment/`
- `/lifestyle/`
- `/articles/[slug]/` — article detail
- `/about/`
- `/contact/`
- `/privacy-policy/`
- `/terms/`
- `/user-agreement/`
- `/affiliate-disclosure/`

The information model remains Home → All → module → article. Legal and trust pages are utility routes and do not create another editorial level.

## Component boundaries

- `BaseLayout` owns metadata, canonical URL, global styles, header, main landmark, and footer.
- `SiteHeader` renders the approved wordmark, desktop navigation, search control, and accessible mobile hamburger/drawer. It contains no profile or login control.
- `SiteFooter` renders brand context plus About, Contact, Privacy Policy, Terms, User Agreement, and Affiliate Disclosure links. It contains no subscription form.
- `Hero`, `SectionHeading`, `StoryCard`, `StoryList`, `RankedList`, `ModuleIndex`, and `GuideBand` reproduce the approved homepage composition.
- `ModuleLanding` supports the four module variants through structured data rather than duplicated page markup.
- `ArticleLayout` provides breadcrumbs, published/updated rules, long-form prose, figures, disclosure, FAQ when supplied, and related stories.
- `LegalLayout` provides readable long-form legal typography and navigation between the four legal documents without treating Stitch legal text as content.

## Content and data flow

Site identity, navigation, footer links, modules, and route labels have one structured authority source. Articles are stored as validated content entries with title, slug, module, summary, published date, optional updated date, reading time, hero image, body, and optional related-story references. `updated` is displayed only when later than `published`.

The four approved Legal documents come from `docs/planning/legal-pages-draft-v1.md` and its manifest. About and Contact use truthful site-purpose and contact wording only. Unsupported claims about laboratories, engineering staff, test databases, offices, subscribers, print editions, purchases, performance tests, or legal jurisdiction are excluded.

Initial article cards may use clearly controlled seed entries needed to exercise layouts, but no Stitch sample statement is promoted as a factual editorial claim. Later Site Factory content packaging replaces or expands these entries through the same data contract.

## Visual system

- Paper: `#D7D8D2`
- Coffee Ink: `#211D1A`
- Mineral Blue: `#356A82`
- Forest Green: `#234438`
- Acid Chartreuse: `#C7D63B`
- Sharp rectangular geometry with zero decorative corner rounding.
- Editorial serif display typography paired with a neutral sans-serif body face.
- Asymmetric magazine grids, fine rules, restrained uppercase metadata, and varied full-width color bands.
- The approved apartment coffee photograph remains the homepage hero image without an unapproved color wash.

Desktop preserves the approved section order and density. Mobile converts grids into a readable single-column sequence, preserves image hierarchy, uses touch targets of at least 44 CSS pixels, prevents horizontal overflow, and exposes the full primary navigation through a hamburger drawer.

## Search and interaction

Search is a lightweight local content search over published article titles, summaries, modules, and keywords. It may use a progressively enhanced dialog or dedicated results surface, but must remain usable without an account or server. Navigation, filters, and disclosure controls receive keyboard focus states and appropriate ARIA labels. Motion is minimal and respects `prefers-reduced-motion`.

## SEO, GEO, and metadata

Use the planned origin `https://diycafespace.com`. Every indexable route receives a unique title, description, canonical URL, Open Graph metadata, and semantic heading structure. Generate sitemap and robots output. Article pages expose suitable Article structured data; site identity exposes Organization/WebSite data only where supported by truthful project information. No unsupported ratings, reviews, test results, people, address, or organization claims enter structured data.

## Validation and error handling

A project validation script rejects duplicate slugs, invalid module references, missing required fields, invalid dates, `updated <= published`, missing local media, unsafe absolute local paths, and unsupported structural values. Related-story references that do not resolve fail validation rather than rendering broken cards.

Astro build, type/check tasks, and data validation must pass before visual review. Missing optional content renders nothing rather than placeholder UI; missing required content blocks the build with a clear error.

## Verification

- Validate Skill 01/02 identities and hashes before implementation.
- Audit approved Stitch source and record portable versus prohibited material.
- Test data validation failures before implementing the validator behavior.
- Run data validation, Astro check, and production build.
- Exercise Home, All, every module, an article, About, Contact, and all Legal routes.
- Verify desktop and mobile navigation, search, keyboard operation, focus visibility, and no horizontal overflow.
- Capture local desktop and mobile screenshots and compare them with the approved sources using a written fidelity ledger covering layout, typography, palette, images, spacing, navigation, and section order.
- Stop at the mandatory local visual approval gate; do not commit, push, or deploy in Skill 03.

## Intentional implementation corrections

- Add the missing functional mobile hamburger menu.
- Remove the account-like avatar control.
- Build Contact from the approved editorial visual language because Stitch supplied no separate Contact screen.
- Reuse the approved Legal layout for separate Legal routes while rendering only the canonical Skill 01 text.
- Replace or remove all fictitious Stitch content during data integration.

