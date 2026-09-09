# DIY Cafe Space Astro Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build and locally verify the complete DIY Cafe Space Astro editorial site from the approved Skill 01 content authority and Skill 02 visual/code-source lock.

**Architecture:** A static Astro application renders shared site configuration, module definitions, legal documents, and validated article content through focused layouts and components. Approved screenshots control appearance; approved Stitch HTML/CSS is reference material only, while all reader-facing facts come from project-local content authority.

**Tech Stack:** Astro, TypeScript, Astro Content Collections, CSS custom properties, Node.js validation scripts, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-09-04-diy-cafe-space-astro-design.md`

## Global Constraints

- Production origin is exactly `https://diycafespace.com`.
- Routes are `/`, `/all/`, four module routes, `/articles/[slug]/`, `/about/`, `/contact/`, and four Legal routes.
- Palette is exactly `#D7D8D2`, `#211D1A`, `#356A82`, `#234438`, and `#C7D63B`.
- No newsletter, account, login, comment, payment, submission, database, or user-profile feature.
- Stitch prose, names, dates, prices, scores, measurements, legal claims, and institutional claims are not production content.
- The superseded mobile homepage and single-letter icon must never be used.
- Brand assets are integrated from `assets/brand/` without redesign.
- Mobile navigation is an accessible hamburger drawer; the account-like avatar is absent.
- Do not commit, push, or deploy during Skill 03. The current workspace is not a Git repository.
- Stop after local screenshot generation at `LOCAL_UI_READY_FOR_USER_VISUAL_CONFIRMATION` until the user explicitly approves.

## Planned file structure

```text
astro.config.mjs                 Astro origin, integrations, output mode
package.json                     scripts and locked runtime dependencies
tsconfig.json                    strict Astro TypeScript configuration
vitest.config.ts                 unit/data validation test configuration
playwright.config.ts             local browser test configuration
src/config/site.ts               single authority for identity, navigation, footer, modules, display limits
src/content.config.ts            article collection schema
src/content/articles/*.md        production article projections
src/data/legal/*.md              canonical Legal projections
src/data/pages.ts                truthful About and Contact content
src/lib/content.ts               article querying, sorting, related resolution
src/lib/validate.ts              reusable content and authority validation
src/layouts/BaseLayout.astro     metadata, header, footer and document shell
src/layouts/ArticleLayout.astro  long-form article shell
src/layouts/LegalLayout.astro    legal/trust shell
src/components/*.astro           shared visual components
src/pages/**/*.astro             route composition only
src/styles/global.css            approved tokens, typography and responsive system
public/assets/**                 localized production images and brand assets
scripts/validate-data.mjs        executable validation entry point
tests/unit/*.test.ts             authority, dates, routes and content tests
tests/e2e/site.spec.ts           route, navigation, accessibility and overflow checks
docs/planning/*.json|md          Skill 03 contracts, audit, screenshot and handoff evidence
```

---

### Task 1: Skill 03 source identity and audit evidence

**Files:**
- Create: `docs/planning/03-code-source-lock-v1.json`
- Create: `docs/planning/ui-code-audit-decision-v1.md`
- Create: `docs/planning/controlled-astro-port-report-v1.md`
- Create: `docs/planning/source-to-final-slug-map-skill03-20260904-000001.json`

**Interfaces:**
- Consumes: Skill 01 output manifest, Skill 02 output manifest, approved archive SHA256, screenshot manifest and rejected signatures.
- Produces: verified `site_id`, selected page authorities, prohibited-source list, and per-page port actions.

- [ ] Verify every Skill 02 output path and SHA256 against disk; fail on any mismatch.
- [ ] Expand the project-local approved archive to an exact temporary audit directory and inventory HTML, CSS, images, fonts, remote URLs, scripts and demo text.
- [ ] Record each source item under `portable_visual_structure`, `reference_only`, `requires_rewrite_for_astro`, `sample_content_to_remove`, or `prohibited_for_production`.
- [ ] Create a comparison table covering Home desktop/mobile, All, modules, article, About/Contact, Legal, Header, Footer, logo, hero and cards.
- [ ] Verify rejected screenshot hashes have zero production-authority references.
- [ ] Run JSON parse and hash checks; expected result: `PASS_FOR_CONTROLLED_PORT`.

### Task 2: Astro foundation and failing contract tests

**Files:**
- Create: `package.json`
- Create: `astro.config.mjs`
- Create: `tsconfig.json`
- Create: `vitest.config.ts`
- Create: `.gitignore`
- Create: `tests/unit/site-authority.test.ts`
- Create: `src/config/site.ts`

**Interfaces:**
- Produces: `siteConfig`, `primaryNavigation`, `legalNavigation`, `modules`, and `displayLimits` typed exports.

- [ ] Write tests asserting origin, exact primary navigation order, four module slugs, required footer links, and absence of forbidden features.
- [ ] Run `npm test -- tests/unit/site-authority.test.ts`; expected result: FAIL because `src/config/site.ts` does not exist.
- [ ] Add the minimum typed configuration needed for those assertions, with all project structure sourced from this file.
- [ ] Configure Astro static output and sitemap using `https://diycafespace.com`.
- [ ] Run the unit test; expected result: PASS.
- [ ] Run `npm run check`; expected result: PASS after dependency installation.

### Task 3: Unified article and date validation contract

**Files:**
- Create: `src/content.config.ts`
- Create: `src/lib/validate.ts`
- Create: `src/lib/content.ts`
- Create: `scripts/validate-data.mjs`
- Create: `tests/unit/content-contract.test.ts`
- Create: `docs/planning/astro-data-contract-v1.md`

**Interfaces:**
- Produces: `validateArticle(input): ValidationIssue[]`, `getPublishedArticles()`, `getArticlesByModule(slug)`, and `getRelatedArticles(entry)`.

- [ ] Write failing tests for duplicate slugs, invalid modules, missing local media, invalid dates, `updated <= published`, unresolved related slugs and valid entries.
- [ ] Run `npm test -- tests/unit/content-contract.test.ts`; expected result: FAIL because validation functions do not exist.
- [ ] Implement schemas and validation with deterministic error codes.
- [ ] Implement chronological sorting and conditional Updated-date behavior.
- [ ] Make `scripts/validate-data.mjs` scan UTF-8/BOM, body type, hierarchy, media paths and route collisions.
- [ ] Run unit tests and `npm run validate:data`; expected result: PASS on the production projection.

### Task 4: Project truthful content and local media

**Files:**
- Create: `src/content/articles/*.md`
- Create: `src/data/legal/privacy-policy.md`
- Create: `src/data/legal/terms.md`
- Create: `src/data/legal/user-agreement.md`
- Create: `src/data/legal/affiliate-disclosure.md`
- Create: `src/data/pages.ts`
- Copy: approved files into `public/assets/brand/`, `public/assets/site/`, and `public/assets/articles/`

**Interfaces:**
- Consumes: Skill 01 Legal draft/manifest and the approved raw article archive.
- Produces: only validated reader-facing content and local asset paths.

- [ ] Select a small, representative initial set with at least one article per module and map each source slug to its final route.
- [ ] Copy article Markdown without research notes, writer instructions, audit residue or unsupported claims.
- [ ] Project the four full canonical Legal texts from the Skill 01 draft into separate Markdown files.
- [ ] Write truthful About and Contact data without invented staff, offices, testing facilities or subscriber programs.
- [ ] Localize hero, article figures and all approved brand assets; preserve image aspect and record source hashes.
- [ ] Run forbidden-phrase, remote-URL, missing-media and data-contract scans; expected blocking count: zero.

### Task 5: Global visual system, shell and navigation

**Files:**
- Create: `src/styles/global.css`
- Create: `src/layouts/BaseLayout.astro`
- Create: `src/components/SiteHeader.astro`
- Create: `src/components/SiteFooter.astro`
- Create: `src/components/SearchDialog.astro`
- Create: `tests/e2e/site.spec.ts`

**Interfaces:**
- Consumes: `siteConfig`, navigation arrays and approved brand files.
- Produces: semantic page shell, desktop nav, mobile drawer and local search interface.

- [ ] Write browser assertions for the exact header/footer link set, no profile control, hamburger keyboard operation, Escape close, focus return and no subscription form.
- [ ] Run the targeted Playwright test; expected result: FAIL because pages and shell do not exist.
- [ ] Implement tokens, sharp geometry, editorial typography, focus styles and reduced-motion rules.
- [ ] Implement desktop navigation and a 44px-minimum mobile menu button/drawer using the single navigation authority.
- [ ] Implement local search over published article metadata without a server or account.
- [ ] Run component/browser tests; expected result: PASS.

### Task 6: Homepage composition

**Files:**
- Create: `src/pages/index.astro`
- Create: `src/components/Hero.astro`
- Create: `src/components/SectionHeading.astro`
- Create: `src/components/StoryCard.astro`
- Create: `src/components/StoryList.astro`
- Create: `src/components/RankedList.astro`
- Create: `src/components/ModuleIndex.astro`
- Create: `src/components/GuideBand.astro`

**Interfaces:**
- Produces: approved Home section order and responsive Home presentation.

- [ ] Add failing e2e assertions for hero copy, section sequence, module links, no newsletter and the next-section preview.
- [ ] Implement the hero with `/assets/site/home-hero-v1.png` and no color wash.
- [ ] Implement Featured, four-module index, Latest, Most Read and Small-Space Guide sections from structured article queries.
- [ ] Match desktop and mobile spacing, image crops, rule lines, typography and color bands to their respective approved screenshots.
- [ ] Run Home tests at 1440px and widths 360, 375, 390 and 414; expected overflow count: zero.

### Task 7: All Stories and four module landings

**Files:**
- Create: `src/pages/all.astro`
- Create: `src/pages/recipes.astro`
- Create: `src/pages/spaces.astro`
- Create: `src/pages/equipment.astro`
- Create: `src/pages/lifestyle.astro`
- Create: `src/layouts/ModuleLanding.astro`
- Create: `src/components/StoryGrid.astro`

**Interfaces:**
- Consumes: module configuration and validated article queries.
- Produces: aggregate and module routes without duplicated structural authority.

- [ ] Write failing tests for route status, active nav state, module filtering and chronological article ordering.
- [ ] Implement All using the approved archive/index composition.
- [ ] Implement one configurable module layout with approved per-module accent and content variants.
- [ ] Ensure cards never display fabricated scores, prices, tests or measurements from Stitch.
- [ ] Test all routes at desktop and four mobile widths; expected route failures and overflow count: zero.

### Task 8: Article detail, About, Contact and Legal routes

**Files:**
- Create: `src/layouts/ArticleLayout.astro`
- Create: `src/layouts/LegalLayout.astro`
- Create: `src/pages/articles/[slug].astro`
- Create: `src/pages/about.astro`
- Create: `src/pages/contact.astro`
- Create: `src/pages/privacy-policy.astro`
- Create: `src/pages/terms.astro`
- Create: `src/pages/user-agreement.astro`
- Create: `src/pages/affiliate-disclosure.astro`

**Interfaces:**
- Produces: static paths for every published article and complete trust/legal surfaces.

- [ ] Write failing tests for article image placement, Published, conditional Updated, body rendering, FAQ-after-body ordering, related resolution and all Legal footer links.
- [ ] Implement semantic article header, top image, safe Markdown body, closing image, optional FAQ and related stories.
- [ ] Implement About and Contact in the approved editorial layout with truthful copy.
- [ ] Implement four independent Legal routes using full canonical text and shared Legal navigation.
- [ ] Run route and content tests; expected escaped-HTML, missing-section and broken-link counts: zero.

### Task 9: SEO outputs and runtime authority closure

**Files:**
- Create: `src/pages/robots.txt.ts`
- Create: `src/components/SeoHead.astro`
- Create: `docs/planning/effective-project-contract-v1.json`
- Create: `docs/planning/effective-project-contract-v1.md`
- Create: `docs/planning/runtime-input-manifest-v1.json`
- Create: `docs/planning/structure-display-contract-v1.json`
- Create: `docs/planning/hardcoded-business-authority-contract-v1.json`

**Interfaces:**
- Produces: canonical metadata, sitemap/robots readiness and downstream maintenance authority.

- [ ] Write assertions that every live route has a unique absolute canonical and description.
- [ ] Add WebSite and truthful Article structured data without ratings, people, address or laboratory claims.
- [ ] Verify sitemap contains all live hierarchy and Legal routes and robots references its absolute URL.
- [ ] Record every runtime file input and reject missing, case-mismatched, absolute-local, forbidden-location or unresolved dynamic paths.
- [ ] Validate Header, mobile navigation, Footer, Home, Legal, brand and origin all consume declared authority sources; expected runtime blocking findings: zero.

### Task 10: Build and functional browser QA

**Files:**
- Modify: `tests/e2e/site.spec.ts`
- Create: `docs/planning/skill03-output-completeness-check-v1.md`
- Create: `docs/planning/business-authority-validation-skill03-20260904-000001.json`

**Interfaces:**
- Produces: repeatable engineering evidence for the local visual gate.

- [ ] Run `npm run validate:data`; expected exit code: 0.
- [ ] Run `npm test`; expected result: all tests PASS.
- [ ] Run `npm run check`; expected exit code: 0.
- [ ] Run `npm run build`; expected exit code: 0 with `dist/` containing every declared route.
- [ ] Start the preview server and test search, desktop navigation, mobile drawer, article links and Legal links.
- [ ] Check console errors, broken images, keyboard focus and horizontal overflow at 360, 375, 390, 414 and desktop widths; expected counts: zero.

### Task 11: Screenshot fidelity gate and Skill 03 evidence

**Files:**
- Create: `docs/planning/skill03-local-screenshot-manifest-v1.json`
- Create: `docs/planning/skill03-fidelity-ledger-v1.md`
- Create: `docs/planning/human-review-summary-local-ui-skill03-20260904-000001.md`
- Create: `docs/planning/03-skill-output-manifest-v1.json`
- Create: `docs/planning/orchestrator-handoff-03-skill03-20260904-000001.json`
- Create: `docs/planning/skill03-cleanup-report-skill03-20260904-000001.json`
- Modify: `docs/planning/artifact-lifecycle-registry-v1.json`

**Interfaces:**
- Produces: persisted screenshots, element-level fidelity decisions, lifecycle classification and the mandatory user review phrase.

- [ ] Capture Home desktop at the approved native width, Home mobile at 390px, All, one module, one article, About/Contact and one Legal page.
- [ ] Inspect each approved screenshot and local render in the same QA pass.
- [ ] Record at least five concrete comparisons for layout, typography, palette, imagery, spacing, navigation, section order and icon treatment.
- [ ] Fix every material mismatch that is not an approved implementation correction and repeat screenshots.
- [ ] Scan above-the-fold copy, remote assets, rejected signatures and Stitch/internal workflow residue; expected count: zero.
- [ ] Validate all evidence paths, hashes, lifecycle states and the Skill 03 output manifest.
- [ ] Set final status to `LOCAL_UI_READY_FOR_USER_VISUAL_CONFIRMATION`, with downstream handoff disabled.
- [ ] Present screenshots and the exact approval phrase `确认本地页面视觉正确，允许完成 Skill 03。`; stop and wait for the user.

