# UI code audit decision — Skill 03

## Decision

**APPROVE AS A CONTROLLED VISUAL REFERENCE; DO NOT PORT THE EXPORT VERBATIM.** The audited authority is the project-local archive `visual-sources/stitch/diy-cafe-space-approved-visual-source-skill02-20260904-000001.zip` (SHA-256 `A1E5ECC01EBE6D6E208DAC40E79165B4C387799464019E44DF5A29EAD2996BCA`). Its 49 non-directory files match the Skill 02 expected count. No Downloads path was read or used.

All 8 Skill 02 outputs are present, non-empty, and match their manifest hashes. All 10 selected page-code entries and all 11 approved screenshot entries match their declared SHA-256 values. The two superseded Candidate 001 signatures are in the archive as historical residue but are not selected by any production authority.

## Archive inventory

| Kind | Count | Audit disposition |
| --- | ---: | --- |
| `code.html` | 13: 10 selected page authorities, 2 superseded Candidate 001 variants (mobile Home and icon), and 1 Candidate 002 icon reference | Controlled visual reference; rewrite page authorities into Astro components/routes and never select superseded variants |
| `DESIGN.md` | 12: 10 Candidate 001 page notes plus Candidate 002 mobile Home and icon notes | Reference-only design context |
| `screen.png` | 13: 11 Candidate 001 screens (including superseded mobile Home and icon) plus 2 Candidate 002 screens | Screenshot authority/reference; do not ship as page UI |
| `screen-preview.jpg` | 1: Candidate 002 mobile Home preview | Reference-only preview |
| Brand assets | 10 local SVG/PNG/ICO-style brand files | Portable local brand asset candidates, subject to downstream localization/copy review |

These exact file categories total 49 non-directory archive entries. The archive contains the 10 selected HTML authorities: Candidate 001 desktop Home, All, Recipes, Spaces, Equipment, Lifestyle, Article, About, and Legal; plus Candidate 002 mobile Home. Candidate 002's icon is the selected brand-mark screenshot reference. Candidate 001 mobile Home and icon remain historical, superseded residue.

## Classification ledger

| Finding | Classification | Controlled downstream action |
| --- | --- | --- |
| Sharp rectangular editorial composition, asymmetric grids, section order, fine rules, color relationships, card/list hierarchy, and display/body type hierarchy | Portable visual structure | Recreate with local Astro CSS and reusable layout/components; preserve the approved visual intent rather than export markup. |
| Approved screenshot pixels and `DESIGN.md` descriptions | Reference-only | Use only for visual comparison and implementation decisions. They are not production DOM or editorial content. |
| Per-page static HTML, duplicated headers/footers, Tailwind utility markup, Tailwind config scripts, native scripts, filter/sort widgets, ratio calculator, clearance diagnostic, legal tabs, and reading-tracking micro-interaction | Astro rewrite | Implement only supported requirements with semantic Astro components, local styles, keyboard handling, and local content/data. Do not retain the embedded scripts. |
| Article titles, names, author roles, dates, prices, costs per serving, product facts, quantitative results, test/lab/engineering assertions, city coordinates, printed/digital archive claims, copyright dates, newsletter/EEA/GDPR sample statements, and affiliate wording | Sample content removal | Replace only from Skill 01 and later approved content packages. Canonical legal text comes from `docs/planning/legal-pages-draft-v1.md`. |
| `https://cdn.tailwindcss.com`, Google Fonts, Material Symbols, and `lh3.googleusercontent.com` image URLs | Prohibited production material | Remove all remote runtime dependencies; use local CSS, local fonts/icons, and approved local media. |
| Account/profile/avatar controls present in exports | Prohibited production material | Omit. The approved implementation boundary forbids profile/login control. |
| Candidate 001 mobile Home and Candidate 001 icon signatures | Rejected residue | Preserve upstream archive untouched, but never select them. Use Candidate 002 mobile Home and Candidate 002 icon only. |

## Remote/runtime and unsupported-feature inventory

Every non-icon HTML export references the Tailwind CDN, Google Fonts/Material Symbols, and Googleusercontent-hosted images. A remote image reference below means an archived HTML `<img src="https://…">` or CSS `background-image: url(https://…)`; it does not count the Tailwind script. The exact selected-export counts are:

| Selected export | Remote image references |
| --- | ---: |
| Home desktop | 10 |
| Home mobile (Candidate 002) | 10 |
| All | 12 |
| Recipes | 8 |
| Spaces | 9 |
| Equipment | 7 |
| Lifestyle | 7 |
| Article | 6 |
| About/Contact visual source | 3 |
| Legal | 2 |

They also have one external Tailwind script and one or two inline scripts; all must be removed from production.

The export contains visual samples of interactive behavior that is not automatically authorized: All has filtering/sorting; Equipment has client-side filtering; Recipes has a ratio calculator; Spaces has a clearance diagnostic; Legal switches in-document tabs; Home has reading-tracking micro-interaction. The required local content search may be built separately, but no account, newsletter, CMS, checkout, comments, external API, database, or runtime remote dependency is authorized.

## Screenshot-to-code paired comparison ledger

Method: each named screenshot was extracted directly from the approved ZIP to a temporary inspection path and visually inspected. Its paired `code.html` was read from that same ZIP for DOM landmarks, image/card counts, Tailwind configuration, and page-specific scripts. “Match” below is therefore a real screenshot-to-source correspondence finding; the hash checks separately establish source identity. “Delta” identifies the intentional, documented port difference.

| Required final surface | Screenshot observation | DOM/CSS/source evidence | Match / delta / port action |
| --- | --- | --- | --- |
| `/` desktop | Black masthead; hero image/blue feature block; long asymmetric story sequence, green and blue bands, then dark footer. | `home-desktop/code.html` has one `header`, `nav`, `main`, and `footer`; 7 `article` elements, 10 images, and all five palette tokens in its Tailwind/config/style source. | **Match.** Rebuild hero-first asymmetric sequence and bands locally. **Delta:** replace 10 remote images and all sample copy. |
| `/` mobile | Compact black masthead; single-column image-led card stream; colored guide/search bands and a bottom utility strip. | Candidate 002 `home-mobile/code.html` has the same H1, one header/nav/main/footer, 6 articles, 10 images, and mobile spacing/style tokens. | **Match.** Preserve the single-column hierarchy. **Delta:** replace the account-like control with the required accessible hamburger drawer. |
| `/all/` | Archive title and filter row lead into split green/blue highlights and a three-column archival card grid. | `all-desktop/code.html` has one header/nav/main/footer, 9 articles, 12 images, and a filter/sort inline script. | **Match.** Preserve title/filter visual treatment, split highlights, and grid. **Delta:** no unapproved filter/sort behavior or demo metadata. |
| `/recipes/` | Two-column featured recipe, metric strip, six recipe cards, and dark calculator band. | `recipes-desktop/code.html` has one header/nav/main/footer, 6 articles, 8 images, an input, and the ratio-calculator script. | **Match.** Preserve featured/card/metric-band composition. **Delta:** remove calculator, costs, and recipe claims unless later authorized. |
| `/spaces/` | Large image/green feature pair, four-stat rail, studies, dark diagnostic band, and blue CTA. | `spaces-desktop/code.html` has one nav/main/footer, 7 articles, 9 images, and the clearance-diagnostic script. | **Match.** Preserve spatial-feature geometry and alternating bands. **Delta:** omit unsupported diagnostic and its measurements/results. |
| `/equipment/` | Blue benchmark panel beside comparison rows, equipment-card grid, price bands, and dark disclosure/footer. | `equipment-desktop/code.html` has one header/nav/main/footer, 6 articles, 7 images, and client-side equipment-filter code. | **Match.** Preserve the comparison-panel/card hierarchy. **Delta:** remove price/test evidence and unapproved filtering. |
| `/lifestyle/` | Image-backed green lead story, split chronicle entries, black quotation band, four dossier cards, and blue reading band. | `lifestyle-desktop/code.html` has one header/nav/main/footer, 4 article elements, 7 remote-image references (six image elements plus a CSS background), and palette tokens. | **Match.** Preserve lead/quote/dossier/reading rhythm. **Delta:** replace all narrative and attribution samples. |
| `/articles/[slug]/` | Breadcrumb/title/meta, wide hero figure, inset spec panel, long-form sections, FAQ/disclosure, related cards, dark footer. | `article-desktop/code.html` has two headers, two navs, one main/footer, one article, 6 images, and the article figure/FAQ/disclosure structure. | **Match.** Rebuild ArticleLayout with these regions. **Delta:** validated content/disclosures replace every sample fact. |
| `/about/` and `/contact/` | About pairs a title/data band with a large photograph, dark principles panels, people cards, green guarantee, and blue CTA. | `about-desktop/code.html` has one header/nav/main/footer, 3 images, and the shared palette tokens; there is no Contact export in the archive. | **Match for About.** **Delta:** Contact reuses this visual language, but needs a new truthful contact layout/content rather than invented screenshot parity. |
| Legal routes | Long pale legal document with dark header, document tabs, green notice, tables/callouts, and dark footer. | `legal-desktop/code.html` has one header, three navs, main/footer, two images, and an inline legal-tab script. | **Match.** Preserve readable legal hierarchy/navigation treatment. **Delta:** render four separate canonical Skill 01 documents; remove tabs and fictitious legal/telemetry text. |

### Critical shared-element comparison

| Shared element | Screenshot observation | DOM/CSS/source evidence | Match / delta / port action |
| --- | --- | --- | --- |
| Header/navigation | All inspected screens show a dark, fine-rule masthead with wordmark, module links, and search affordance; mobile is compact. | Every selected export has at least one `header` and `nav`; page sources carry the shared Tailwind palette/config. | **Match.** Make one semantic SiteHeader. **Delta:** no profile/avatar; mobile gets an accessible drawer. |
| Footer | Every inspected desktop page and the mobile Home end in the dark multi-column brand/utility footer. | Every selected export has exactly one `footer`. | **Match.** Make one SiteFooter. **Delta:** replace archive/newsletter/unsupported company assertions with approved links/context; no subscription form. |
| Logo/brand mark | Candidate 002 icon screen visibly shows the coffee-ink square, gray datum corners, geometric pour-over, drop, and chartreuse square. | Candidate 002 icon SVG draws those exact rectangle/path/circle shapes; local `diy-cafe-space-mark.svg` and lockup repeat the mark and add the wordmark. | **Match.** Use approved local SVG/PNG brand assets. **Delta:** Candidate 001 single-letter icon is superseded and prohibited. |
| Homepage hero | Desktop Home begins with the apartment coffee visual and blue feature treatment; mobile leads with the same image-first priority. | Paired Home HTML contains 10 remote image references and the hero/feature DOM; the approved source lock identifies `assets/images/site/home-hero-v1.png` as the hero authority. | **Match.** Localize and retain the approved hero without an unapproved color wash. **Delta:** remote URL is never shipped. |
| Story/cards | Screens show asymmetric feature cards plus repeatable editorial grids/lists with image, restrained metadata, title, and action. | Selected HTML contains 4–9 article elements where applicable (About uses non-article people cards), 3–12 remote image references, and repeated card markup. | **Match.** Implement reusable StoryCard/StoryList/RankedList/ModuleIndex. **Delta:** cards bind validated site data, never Stitch titles, prices, dates, or claims. |

The paired review covers 10 required final surfaces and 5 critical shared elements: 15/15 visual/DOM/CSS comparisons pass as controlled-reference evidence. It does not claim a future Astro render has already passed visual review.

## Audit decision for implementation

Proceed only with the controlled Astro port described in `controlled-astro-port-report-v1.md` and `source-to-final-slug-map-skill03-20260904-000001.json`. The source is visually authoritative within the stated hierarchy; all data and copy remain under Skill 01/later content authority.
