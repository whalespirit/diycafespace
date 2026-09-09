# Effective project contract v1

Status: PASS. DIY Cafe Space is a static Astro editorial site at `https://diycafespace.com`.

`src/config/site.ts` is the sole implementation authority for the site identity, origin, navigation, modules, route descriptions, footer projection, display limits, and capability flags. The design specification, approved visual locks, validated article data, Legal manifest, SEO/GEO manifest, time policy, and lifecycle registry remain the named upstream authorities listed in `effective-project-contract-v1.json`.

The live hierarchy is Home → All → module → article. About, Contact, and the four Legal documents are utility/trust routes. `robots.txt`, `sitemap-index.xml`, and `sitemap-0.xml` are generated outputs. The runtime has no CMS, database, accounts, comments, subscriptions, payments, submissions, remote API, remote runtime asset, or external analytics service.

Maintenance rule: change business identity, navigation, origin, module labels, route descriptions, or capabilities in `src/config/site.ts`, then run the runtime-input audit, authority-contract validator, data validation, tests, Astro, production build, built canonicals/JSON-LD, sitemap, robots, and the runtime-input manifest. Preserve the current content/date, Legal, visual-lock, and lifecycle authorities unless their source contract is deliberately revised.
