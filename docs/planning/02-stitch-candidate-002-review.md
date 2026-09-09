# Stitch Candidate 002 Review

## Inputs

- `Home-Mobile (2).zip` — SHA256 `A43162E05A95EBB23A0325DDA33F6A22C7ADCFD0D878870BBE9E57784EDE24B7`
- `icon (2).zip` — SHA256 `8DD382356077D73EAAF0E56103A1C89AF17C867D3946F929C75230F3339E8013`

## Decision

- **Icon concept: approved.** The new mark combines a pour-over vessel, shelf/counter line, compact-space framing corners, and the chartreuse brand accent. It is distinctive enough to replace the former single-letter tile.
- **Home mobile visual layout: approved with implementation corrections.** The bottom navigation has been removed and the long-page hierarchy is consistent with the desktop direction.

## Implementation corrections

1. The mobile header currently hides desktop navigation but provides no functional hamburger/menu control. Add an accessible menu button and drawer containing Home, All, Recipes, Spaces, Equipment, Lifestyle, and About.
2. Remove the circular profile/avatar control because the site has no account or login feature.
3. Treat all current editorial claims and story metadata as layout placeholders; replace them during content integration.
4. Localize remote image and font dependencies during implementation.

## Brand asset follow-up

The ZIP contains the compact mark as inline SVG inside `code.html`, plus a screenshot. Before final brand lock, derive/export:

- compact mark SVG and transparent PNG;
- favicon SVG plus 32×32, 48×48, and 180×180 PNG;
- horizontal `DIY Cafe Space` wordmark/lockup in SVG and transparent PNG;
- header-size preview on dark and light backgrounds.

