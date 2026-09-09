# Skill 03 local fidelity ledger

Status: PASS_SKILL03_LOCAL_UI_APPROVED. User approval was received on 2026-09-08 with the required phrase. Downstream Skill 04 handoff is enabled.

This is a controlled content port, not a pixel-difference assertion against fictitious Stitch articles. Approved screenshots were opened with `view_image` beside the current local full-page screenshots in the same Task 11 QA pass on 2026-09-07. Every required desktop viewport was also opened at 1440×900, and the revised Home mobile and supplementary reading layouts at 390px. Exact source identities, dimensions, hashes, local viewport/full screenshots and capture times are in `skill03-local-screenshot-manifest-v1.json`.

## Comparison policy and explicit source limitations

The approved Home desktop PNG is 113×1600 and cannot establish a useful desktop CSS viewport. The practical comparison width is 1440px, with the approved revised mobile source's responsive 16:9/inset HTML geometry used as documented in Task 6. The revised mobile PNG is 858×13956; its long-form composition is compared at the required 390 CSS pixels, rather than treating bitmap width as device CSS width. Other source PNG dimensions are recorded without claiming an unknown source device scale factor.

All five exact CSS tokens were inspected in browser capture diagnostics: paper #D7D8D2, ink #211D1A, blue #356A82, forest #234438, chartreuse #C7D63B. Translucent rule/text colors are derived from these tokens. Serif display, neutral sans body, compact uppercase metadata and sharp rectangular geometry carry through. The locked archive has no font binaries; Georgia/Arial/system monospace remain the documented local fallbacks. Font glyph shapes therefore differ from the remotely named Stitch fonts.

## Home desktop

Reference: `candidate-001/home-desktop/screen.png`, supplemented by the selected revised Home responsive HTML. Evidence: `home-desktop-viewport.png` and `home-desktop-full.png` under `docs/evidence/skill03-local-ui/`.

1. Layout: paper gutters frame the apartment photo; the blue copy panel shares its left edge and overlaps the lower-left region at desktop, matching the established inset interpretation.
2. Typography: compact metadata, serif hero/section/card headings and sans explanatory copy preserve the hierarchy; the factual site name replaces the Stitch promotional H1.
3. Palette: photo remains unwashed; blue hero, forest feature/guide, paper sections and ink shell use locked tokens.
4. Imagery: the exact approved Home asset is used; card photography comes from the validated articles. No remote Stitch image URL is loaded.
5. Spacing and order: Hero → Featured → numbered module register → Latest/Most Read → Guide → Footer remain in order. Latest and Most Read form two desktop columns; module cells form four columns.
6. Brand/navigation: approved horizontal mark replaces the pre-brand text-only wordmark; seven configured links and local search are visible. Only Home is chartreuse-active.
7. Rhythm: review round 1 corrects the lead to the selected Candidate 002 `flex-col` composition: full-width 16:10 image above the forest copy, not the former 414px-wide side-by-side media. The desktop lead now uses its natural stacked height; mobile remains stacked. The ruled reading list and full-width forest guide follow. Source database/newsletter/sample claim areas are omitted per controlled-port authority.

## Home mobile 390

Reference: `candidate-002/home-mobile/screen.png`; evidence: `home-mobile-390-viewport.png`, `home-mobile-390-full.png`.

1. Layout: inset 16:9 photo followed immediately by the blue copy panel; this is the revised image-first mobile source.
2. Hierarchy: serif H1 and Featured heading, a prominent real lead image, then two paper support stories; the initial viewport includes actual feature imagery.
3. Spacing: 16px side gutters, readable stacked copy and ruled numbered module rows; no horizontal overflow at 360/375/390/414.
4. Palette/crop: blue panel and forest lead/guide retain the exact tokens; image subjects remain visible in bounded crops with no black lazy placeholders.
5. Navigation/brand: approved compact lockup, search and 44px hamburger targets; functional drawer replaces the source account circle.
6. Section rhythm: all sections stack in source order; Latest precedes Most Read, then forest Guide and ink footer. No synthetic quote, metric, subscription or account area is added.

## All Stories

Reference: `candidate-001/all-desktop/screen.png`; evidence: `all-desktop-{viewport,full}.png`, `all-mobile-390-{viewport,full}.png`.

1. Hierarchy: four compact module cells sit alongside the desktop masthead in the same header, matching the approved source. A route-specific compact ModuleIndex variant removes the former 234px full-width band; Home's larger module register is unchanged. Mobile shows the compact cells as a 2×2 grid before the stories. Six remaining real articles form a three-column desktop register.
2. Geometry: lead ratio remains asymmetric 1.4:1 with a 32px paper gutter. Round 2 exposed a missed intermediate-width defect: the 240px media height floor transferred through its 16:10 aspect ratio to a 384px minimum width, overflowing a 312.922px card at an 833px viewport (document scrollWidth879). Removing that floor only above the 832px stacking breakpoint restores document/card/media containment. Explicitly tested widths are390,832,833,834,850,875,900,925,950,1440px; all pass. Existing route-matrix coverage also checks360,375,414px. These are measured samples, not a claim that every possible width was exhaustively tested. The 390px/832px stacked geometry, 1440px crop and compact masthead index are unchanged.
3. Palette: left forest/right blue planes preserve source differentiation; chartreuse action labels and ink/paper rules remain consistent.
4. Typography: oversized 118px masthead was reduced to a 64px maximum; real titles and excerpts have a readable serif/sans hierarchy.
5. Images: all eight real article images decode, remain local, and use bounded landscape crops. No source mock webpage capture becomes production photography.
6. Navigation: All alone is active; each module cell and article action resolves to the configured hierarchy.
7. Rhythm: two leads → register → footer. Mobile stacks all eight articles. Nonfunctional sample filters, fake archive totals and pagination are intentionally absent.

## Recipes

Reference: `candidate-001/recipes-desktop/screen.png`; evidence: `recipes-desktop-{viewport,full}.png`.

1. Layout: image-left/content-right feature spans its wrapper with a compact numbered masthead.
2. Palette: the incorrect blue feature was corrected to the reference forest #234438 with paper text and chartreuse action.
3. Crop: 1006px portrait stretch was removed; the desktop feature image is bounded to about 518px, with object-fit cover.
4. Typography: module H1 reduced to 64px maximum; long real recipe title wraps without overlap and its action is now in the 900px first viewport.
5. Spacing/rules: feature edges align with the container; the real secondary recipe follows after a 48px gap with a fine-rule register.
6. Navigation/order: Recipes is active; two approved recipe entries stay chronological. Recipe calculator, cost/temperature statistics and unsupported demo recipe fields remain excluded.

## Spaces

Reference: `candidate-001/spaces-desktop/screen.png`; evidence: `spaces-desktop-{viewport,full}.png`.

1. Layout: bounded image-left/forest-copy-right architectural feature, followed by the real secondary card and numbered spatial reading rail.
2. Palette: forest lead and ink/paper rules preserve the source's spatial page family; module index uses forest.
3. Crop: tall storage image now fills a bounded feature rectangle with its countertop and shelves visible, without stretching the entire page.
4. Typography: compact numbered masthead and serif story heading; the short real source excerpt stays readable beside the image.
5. Spacing: feature action is above the desktop fold; subsequent register and two-column rail keep distinct ruled transitions.
6. Navigation/content: Spaces alone active; no fabricated floorplans, dimensions, equipment ratings, diagnostic sliders or downloadable spec sheets. Two real stories determine the sparse register density.

## Equipment

Reference: `candidate-001/equipment-desktop/screen.png`; evidence: `equipment-desktop-{viewport,full}.png`.

1. Layout: corrected the former full-width generic feature into a narrower left feature and right reading register, aligning the register with the feature top.
2. Palette: mineral-blue feature and chartreuse action contrast with the corrected light register (#F3F4EE source surface-container-low), paper rows (#D7D8D2), ink text and dark rules. The prior ink register was an implementation mismatch and is removed, not retained as an intentional deviation.
3. Typography: compact numbered module title and serif real equipment story headings replace the oversized masthead.
4. Media: the local feature image is a 240px bounded landscape rectangle; its title/action is visible in the first viewport, rather than below a 1006px portrait.
5. Spacing: a 32px column gap separates feature and index. The real secondary story remains below the feature; the right register contains only the two real article links.
6. Intentional adaptation: the source's prices, tests, noise measurements, rankings and comparison tables have no authority and are absent. The right panel is a reading index, not a fabricated measured equipment comparison.

## Lifestyle

Reference: `candidate-001/lifestyle-desktop/screen.png`; evidence: `lifestyle-desktop-{viewport,full}.png`, `lifestyle-mobile-390-{viewport,full}.png`.

1. Layout: restored the source's narrower photo with full-width forest panel overlapping its lower region; prior side-by-side generic feature is gone.
2. Palette: forest lead → paper story → ink quotation → blue reading band → ink footer remains distinct from other modules.
3. Typography: serif headline and quotation retain editorial hierarchy; quotation is the actual lead excerpt, with no invented author attribution.
4. Media/crop: local morning image is bounded and the panel overlays only the visual area, with no clipping of text/actions.
5. Spacing: photo remains visible above and below the overlapping panel; the source excerpt and CTA fit in the first viewport. Ruled secondary register then quotation/band provide full-page rhythm.
6. Responsive/navigation: at 390px the panel follows the image without overlap; links form stacked touchable rows. Lifestyle alone active; invented book lists, people and story counts omitted.

## Article

Reference: `candidate-001/article-desktop/screen.png`; evidence: `article-desktop-{viewport,full}.png`, `article-mobile-390-{viewport,full}.png`.

1. Layout: breadcrumb → category → title/excerpt/date → wide lead image → left rail plus prose → closing figure → footer preserves the source reading hierarchy.
2. Crop: the previous intrinsic-height 1.62:1 lead now uses the approved approximately 2.18:1 landscape proportion; 48px separates lead and reading grid.
3. Typography: serif title/section hierarchy, neutral sans prose, uppercase date/category and fine rules remain readable; exact title length follows the canonical article.
4. Palette: paper/ink reading field, blue category/citation links and shared ink shell retain the source family without invented green factual callouts.
5. Images/content: both local Matcha figures decode; seven real body sections and citations are present. The closing figure now has a stable landscape crop and spacing.
6. Responsive/navigation: rail stacks before prose at 390px; every article and preformatted block remains inside all four tested mobile widths. Related/FAQ sections are absent because the validated arrays are empty, not replaced with placeholders.

## About

Reference: `candidate-001/about-desktop/screen.png`; evidence: `about-desktop-{viewport,full}.png`, `about-mobile-390-{viewport,full}.png`.

1. Layout: restored wide asymmetric title/intro and the approved apartment-photo plane, followed by numbered editorial bands and forest closing plane.
2. Typography: removed accidental uppercase, heavy, letter-spaced intro treatment; normal 400-weight reading copy now balances the serif H1.
3. Palette: exact paper/ink ground, blue numbering, forest closing plane and chartreuse action.
4. Imagery: exact approved Home/ About apartment photo, illustrative alt text only; no claim that this is an actual editorial office or test lab.
5. Spacing/rules: wide hero and two generous ruled text bands preserve the source's planar progression; mobile uses 16px gutters and stacked content.
6. Truthfulness: reference metrics, staff biographies, testing protocol/chart and sponsor claims are omitted. Two source-backed sections determine the shorter total page.

## Contact

Reference family: approved About/Legal editorial language; no dedicated Contact screenshot exists. Evidence: `contact-desktop-{viewport,full}.png`, `contact-mobile-390-{viewport,full}.png`.

1. Layout: asymmetric title/intro and a numbered ruled text band use the same trust-page family as About.
2. Typography: corrected intro to normal-case 400-weight reading text; serif title and section heading remain clear.
3. Palette: paper field, ink text/footer and blue section number use exact tokens.
4. Spacing: bounded desktop columns become one readable mobile stream with no clipping.
5. Content/imagery: the factual contact-channel-not-enabled statement is retained; no image, invented address, email, staff identity or form is supplied.
6. Navigation: shared utility footer links work; no primary item falsely claims Contact is a listed primary module.

## Legal family

Reference: `candidate-001/legal-desktop/screen.png`; evidence: `legal-desktop-{viewport,full}.png`, `legal-mobile-390-{viewport,full}.png`.

1. Layout: canonical title → four-document navigation → green source-derived summary → left clause rail/right legal text. Review round 1 corrects the actual DOM order as well as the visual order at desktop and mobile; the earlier summary-before-navigation order was not faithful.
2. Typography: corrected serif Legal headings to neutral sans headings, matching the approved Legal screenshot. Summary no longer inherits tiny uppercase metadata styling.
3. Palette: forest summary with paper copy, ink active registry cell, paper reading body and ink footer use exact tokens.
4. Spacing: readable heading/paragraph blocks with fine rules; long canonical policy drives total height. The entire clause rail and document stack cleanly on mobile.
5. Content: every canonical heading and paragraph is retained; no source legal jurisdiction, staff contact, download control, zero-telemetry claim or fabricated vendor table is copied.
6. Navigation: four Legal links and source-derived clause anchors work; full browser tests verify every Legal route's source text and safe inline links.

## Header, Footer and brand

Approved revised icon, approved `assets/brand/brand-preview.png`, the selected page references and the latest Home first/full screenshots were opened with `view_image` in this QA pass. The pour-over datum silhouette, chartreuse square, blue wordmark rule and approved paper-background lockup are present, with no superseded single-letter icon. Runtime asset bytes are checked against rejected signatures. Header remains ink with configured navigation/search; mobile uses accessible hamburger navigation and no account avatar. Footer remains ink with factual brand context and all six utility links. It excludes invented print/publication locations, newsletter forms and institutional claims.

## Outcome and limits

Round 2 reinspection: reopened the approved All reference and all four latest All desktop/mobile viewport/full PNGs plus the refreshed Task 7 All mobile supplement with `view_image` in this pass. Masthead/index placement, asymmetric lead proportions, 16:10 image crops, forest/blue copy panels, ruled six-card archive and stacked mobile rhythm remain unchanged at the captured widths. All four recaptured Task 11 PNGs and the Task 7 supplement are byte-identical to round 1; the other 30 capture records are retained unchanged. Ten new containment tests pass, with seven observed RED failures before the scoped CSS correction. Intermediate-width containment is limited to the explicit matrix above, not inferred from endpoint screenshots.

Eleven screenshot-derived browser regressions were observed failing before their production corrections and passing afterwards: seven original tests and four review-round-1 tests. The four review findings supersede the original overly broad fidelity conclusion; none is excused as a content deviation. All 34 Task 11 PNGs were freshly recaptured after the round-1 build and compared again with approved references. This is local engineering readiness for user visual confirmation, not user approval, publication readiness, complete pixel equivalence or a claim that source sample content was reproduced. Sparse registers reflect two canonical articles per module; no fillers were invented. Chromium is the only tested browser engine. Font fallbacks, unavailable exact source viewport metadata, content-safe omissions, the factual Contact state and the retained source heading Most Read (deterministic editorial ordering, no traffic measurement) remain explicit user-review considerations.
