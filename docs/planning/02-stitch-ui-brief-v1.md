---
site_id: diy-cafe-space
run_id: skill02-20260904-000001
file_role: stitch-ui-brief
version: v1
status: awaiting_first_prompt_confirmation
---

# DIY Cafe Space UI Brief

## Source lock

This brief inherits the approved site identity, hierarchy, SEO/GEO intent, Legal content, time policy, homepage planning wireframe, and visual direction. The planning HTML and PNG are structural and directional references only; they are not production authority.

## Audience and experience goal

DIY Cafe Space serves U.S. apartment residents and renters who want café-quality home coffee without excessive counter space or spending. The experience should feel like a contemporary independent American lifestyle publication with field-guide clarity: editorial, confident, practical, attainable, warm through photography, and distinctive without looking luxurious or precious.

## Content architecture

- Home `/`
- All `/all/` — Level 1 cross-module editorial discovery page
- Recipes `/recipes/` — Level 2 module
- Spaces `/spaces/` — Level 2 module
- Equipment `/equipment/` — Level 2 module
- Lifestyle `/lifestyle/` — Level 2 module
- Article `/{module}/{article-slug}/` — Level 3 detail
- About `/about/`
- Contact `/contact/`
- Privacy Policy `/privacy-policy/`
- Terms `/terms/`
- User Agreement `/user-agreement/`
- Affiliate Disclosure `/affiliate-disclosure/`

## Visual identity

- Main background: cool recycled-paper gray `#D7D8D2`
- Primary text and footer: near-black espresso `#211D1A`
- Editorial accent: mineral blue `#356A82`
- Secondary band: dark forest green `#234438`
- Restrained highlight: acidic chartreuse `#C7D63B`
- Warm brown belongs in photography, not as a beige page wash.
- UI typography: contemporary grotesk sans; feature titles: elegant editorial serif; metadata and numbering: restrained mono.
- Geometry: sharp or nearly sharp rectangular media; thin rules; disciplined grid; no generalized rounded cards.
- Logo: a compact horizontal `DIY Cafe Space` wordmark with a small original spatial/counter motif. It must work at 24–32px header height and must not be a single-letter tile, coffee bean, generic cup badge, or copied brand symbol.

## Rejected signatures

No cream/beige base, generic boho styling, rounded SaaS cards, bento layout, pill buttons, gradients, giant poster headline, vertical issue sidebar, split-screen hero, luxury kitchen, rustic farmhouse, café storefront, decorative coffee beans, script fonts, or email signup.

## Mobile-first system

- Base viewport: 390px wide. Desktop adaptation at approximately 768px and 1100px.
- Header: wordmark left; search and 44px menu controls right. Menu opens a simple full-width panel with the seven primary links.
- Body minimum: 16px; metadata minimum: 12px; touch targets at least 44×44px.
- No horizontal page overflow or swipe-only content discovery.
- Editorial modules stack in reading order; image crops remain purposeful rather than uniformly card-like.
- Limit motion to short navigation, hover, and reveal transitions; respect reduced motion.
- Use responsive local images with explicit dimensions, lazy-load below the fold, and avoid heavy background video.

## Page specifications

### Home

Header navigation: Home, All, Recipes, Spaces, Equipment, Lifestyle, About, Search.

Hero uses an attainable compact apartment coffee scene. On mobile the image appears before a full-width title block; on desktop the title block overlaps only the lower image edge. Exact hero copy:

- `Better Coffee for the Space You Have.`
- `Practical recipes, compact setups, and thoughtful routines for apartment living.`
- `EXPLORE ALL STORIES`

Sequence: hero; asymmetrical Featured Stories; numbered four-module index; Latest Stories with Most Read; Small-Space Coffee Guide band; non-form content continuation CTA; footer. The homepage must not contain email capture.

### All

A useful cross-module landing page, not a generic archive. Start with a concise introduction and a strong visual. Provide four module entry blocks, editor-selected stories, latest stories, and cross-module task filters such as small spaces, under-budget choices, drinks, renter-friendly setups, and beginner equipment. Filters can update visible content but cannot replace real module pages.

### Modules

Each module has a unique intro, one lead feature, useful subtopic groupings, and a readable article list. Preserve the module’s SEO intent and show a visible route back to All. Recipes may emphasize method and drink type; Spaces may use layout/footprint groupings; Equipment may expose evaluation criteria; Lifestyle may emphasize routines and occasions. Do not force all four pages into an identical card template.

### Article

Support breadcrumb `All / Module / Article`, long titles, dek, category, author/editorial byline if supplied, reading time, and date states. Show `Published: [date]`; show `Updated: [date]` only when later. Use an editorial reading width, clear H2/H3 hierarchy, lists, links, inline images, captions, callouts, comparison/checklist patterns, optional FAQ, related stories, affiliate disclosure when needed, and a path back to the parent module. Mobile paragraphs and headings must not overflow.

### Legal and trust pages

Use the supplied full copy; do not replace it with sample text. Provide a restrained title block, optional effective-date line, readable long-form width, heading navigation when useful, links, shared header, and full footer. About may use a more editorial opening but must retain all substantive sections. Privacy, Terms, User Agreement, and Affiliate Disclosure must prioritize readability over decoration.

## Image system

- Natural daylight, real apartment scale, rental kitchens, stainless steel, walnut, dark stone, ceramics, compact espresso and pour-over tools.
- Avoid luxury kitchens and overly staged beige interiors.
- Home hero approximately 16:9 desktop and 4:3 mobile with art direction.
- Lead stories approximately 4:3; list thumbnails approximately 4:3 or 3:2; article hero 16:9 or 3:2; inline images preserve native ratio.
- No low-resolution placeholders or remote-only production dependencies.

## Dates and content states

Any dates, rankings, product names, prices, article titles, author names, and popularity values shown in design mockups are illustrative only. The export must keep these as replaceable HTML text, not rasterized facts. Updated is hidden when equal to Published.

## Deliverables and authority

Provide complete mobile and desktop designs for Home, All, at least one representative module, Article, and Legal; include sufficient patterns to implement all modules. Export local HTML/CSS, assets, screenshots, and a DESIGN.md. Supply a transparent horizontal logo SVG, transparent PNG, favicon SVG, and alpha PNG favicon. Exactly one final authority must be identifiable for each page type; alternates must be clearly separated.
