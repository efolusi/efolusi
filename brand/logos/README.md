# Logo system

The spec and the ten product marks (komando, trady, toolips, cuwan, kongkow, meridian, glamor, design-tokens, cops, zoyya), each in five files: the one-colour mark and four coloured forms (section "Forms and colours"). The SVG files in this folder are the source of truth. `public/<file>.svg` is a byte-for-byte copy of each one; `test/product-logos.test.js` checks that, that every file passes `check.mjs`, and that the forms carry the approved colours.

Run `node check.mjs` here to check the fifty files against this spec (it reads `forms.json` and the Meridian tokens of the installed package, so run `pnpm install` first). `build.py` and `curvefit.py` rebuild the files from the construction numbers below; the trady mark is fitted from its traced original, which is kept in the brainOS notes, not in this repo, so a full `python3 build.py` runs only where that original is. `python3 build.py cops zoyya` rebuilds only the marks named, and `python3 build.py forms` writes the coloured forms alone from the one-colour marks and `forms.json`. Colour is `#2C1709` in the one-colour files; the site reads the path data of each file into an inline SVG (`Mark` in `app/components/SiteParts.jsx`) filled with the text colour, so the colour never shows.

## Artboard and grid

| Item | Value |
|---|---|
| Artboard | 64 by 64, `viewBox="0 0 64 64"`, every mark centred on 32, 32 |
| Live area | 2 to 62 (a 2 unit margin) |
| Optical boxes | each box has its own target, so the marks read the same size, and the class of each mark is fixed in the table below (`KIND` in `build.py` and `check.mjs`): wide 60 by 40, the full live width. Square 52 by 52. Tall 50 by 58, the full live height. Round 56 across |
| Fit rule | scale the old drawing to fill its box on the limiting side; the mark's own bounding box is centred, not its parts |
| Grid | construction points (corners, centres, edges) are whole or half units. Points derived from a circle (arc ends) are rounded to two decimals |
| Corner radius scale | 1, 2, 3, 4, 6 (a pill is half its height) |
| Minimum gap | 3 units (0.9 px at 20 px) |
| Minimum feature | 4 units for a solid part (1.2 px at 20 px). A round-capped line detail (the otter's whiskers) is at least 3 units (0.9 px at 20 px); below about 16 px it blurs into the face, and a wider whisker would merge with the muzzle |
| Curves | a round part is a true circle or a fitted cubic curve, never a polygon; straight parts are lines. No segment is shorter than 0.5 |
| Node ceiling | per mark, in `check.mjs` (komando 38, trady 115, toolips 42, cuwan 63, kongkow 32, meridian 27, glamor 27, design-tokens 30, cops 41, zoyya 25), about 25% over what each mark needs |
| Lean | one slope for the whole family: 0.5 (Meridian's bars); used by Glamor and Design Tokens |

Every file is the same square, so the site sizes every mark the same way (`size` by `size`); there is no per-mark ratio or trim.

## File format

- Root: exactly `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">`, then `<title>`, then one `<path>` (two in a box form: the box, then the mark).
- Path attributes in this order: `fill`, optional `fill-rule="evenodd"`, `d`.
- The one-colour mark is filled `#2C1709` (the site fills the paths with its own text colour, so the colour never shows). A coloured form takes its colours from `forms.json`.
- No transforms, ids, styles, classes, strokes, groups, defs, masks, comments or editor metadata.
- Absolute commands only: M L H V Q C Z. Numbers have at most two decimals. No segment shorter than 0.5, and no more segments than the mark's ceiling. A coloured form is checked against its one-colour mark instead: the same path, or that path scaled about the centre.
- Name: `<product><form>.svg`, lowercase, hyphens, with the form one of none, `-light`, `-dark`, `-box-light`, `-box-dark` (section "Forms and colours").

## Forms and colours

Each product has its own colour (owner, 2026-12-23), in two forms: the mark alone, and the mark on a box. The colours are in `forms.json`; a colour that is a Meridian token is written there as the token (`{brand.800}`) and read from the installed package.

| File | Form | Use it for |
|---|---|---|
| `<product>.svg` | one colour, `#2C1709` | the site's inline marks, filled with the text colour; one-colour print |
| `<product>-light.svg`, `<product>-dark.svg` | without box, coloured, for a light or a dark page | inside text and docs, footer, README, menus and lists inside an app, illustrations |
| `<product>-box-light.svg`, `<product>-box-dark.svg` | with box, for a light or a dark page | app icons, browser tab icon, site header, product cards, share pictures, store and GitHub pictures |

| Product | Mark, light | Mark, dark | Box and ink, light | Box and ink, dark |
|---|---|---|---|---|
| komando | `#A8623A` | `#E7B496` | `#CD8F69`, `#1E1A14` (`sand.950`) | `#CD8F69`, `#1E1A14` (`sand.950`) |
| cops | `#1F5FA8` | `#6FA8E6` | `#1F5FA8`, `#FCFBF9` (`sand.25`) | `#6FA8E6`, `#14202C` |
| zoyya | `#545A2A` | `#C3C88A` | the mark is the box: `#545A2A` | the mark is the box: `#C3C88A` |
| toolips | `#0A7686` | `#4FD1E0` | `#0A7686`, `#FCFBF9` (`sand.25`) | `#4FD1E0`, `#1C1814` |
| kongkow | `#237A42` | `#5FD27F` | `#14120D`, `#5FD27F` | `#5FD27F`, `#14120D` |
| trady | `#8A6100` | `#FFD400` | `#FFD400`, `#1E1A14` (`sand.950`) | `#FFD400`, `#1E1A14` (`sand.950`) |
| cuwan | `#2D753D` | `#8FCB9A` | `#CFE6D2`, `#1F5A2D` | `#A9D6B2`, `#173D20` |
| meridian, glamor, design-tokens | `#5C3A1F` (`brand.800`) | `#DFB585` (`brand.300`) | `#5C3A1F` (`brand.800`), `#F4E9D2` (`brand.100`) | `#DFB585` (`brand.300`), `#2C1709` (`brand.950`) |

komando and trady use the same box in both themes; their two box files are the same picture.

| Box rule | Value |
|---|---|
| Box | the whole artboard, 64 by 64, corners of radius 15.36 (24% of the side), each a true quarter circle |
| Mark on the box | the one-colour path scaled 0.7 about 32, 32 (cops 0.78); the holes of an `evenodd` mark show the box |
| zoyya | its mark is a tile already, so the box form is the mark scaled 64 / 52 to fill the artboard, with no second tile; its corners are its own, radius 16 (25%) |

Contrast, measured on the Meridian page colours (`surface.page`: `#FAF9F6` light, `#191512` dark). Logos are exempt from the WCAG text contrast minimum (1.4.3); these are the numbers, and the test holds the first four columns at 4.5:1 or more.

| Product | Mark on light page | Mark on dark page | Ink on box, light | Ink on box, dark | Box on light page | Box on dark page |
|---|---|---|---|---|---|---|
| komando | 4.5 | 9.8 | 6.4 | 6.4 | 2.6 | 6.7 |
| cops | 6.1 | 7.3 | 6.2 | 6.6 | 6.1 | 7.3 |
| zoyya | 6.9 | 10.3 | (Z shows the page: 6.9) | (10.3) | 6.9 | 10.3 |
| toolips | 5.1 | 10.0 | 5.1 | 9.7 | 5.1 | 10.0 |
| kongkow | 5.1 | 9.5 | 9.8 | 9.8 | 17.8 | 9.5 |
| trady | 5.3 | 12.7 | 12.1 | 12.1 | 1.4 | 12.7 |
| cuwan | 5.4 | 9.7 | 6.2 | 7.5 | 1.3 | 11.2 |
| meridian, glamor, design-tokens | 9.6 | 9.6 | 8.4 | 9.0 | 9.6 | 9.6 |

The light boxes of komando (2.6), trady (1.4) and cuwan (1.3) are pale on a light page: the box edge is soft there, and the mark inside it carries the logo. That is the approved look; a place that needs a hard edge uses the box on a darker ground or the form without box.

## The ten marks

| Mark | Box | What changed | What was left on purpose |
|---|---|---|---|
| komando | wide | Rebuilt from centre lines on the grid: stroke 9, pitch 17, run 17, rise 15 each side (was 78, 165, 165, 150 in a 768 box); stroke turned into one filled path; truly symmetric top to bottom | three round-capped chevrons, their slope and weight |
| trady | wide | The only fitted mark: the head, muzzle and whiskers are fitted curves (error 0.12); the eyes, their highlights and the ear holes are true circles; built as a left half and mirrored about x = 32; the four whiskers are round-capped strokes of width 3 | the otter, whisker count and curve |
| toolips | square | Constructed, not fitted (see Construction below): a regular hexagon from six computed points, one corner radius, a wrench from a circle, a straight parallel-walled slot and one capsule-shaped jaw | the hexagon with the wrench cut-out and the leaning jaw |
| cuwan | square | Constructed, not fitted: rounded rectangles for head, face plate and ears, a straight stem and a true circle for the antenna, two identical half-circle eyes; mirrored about x = 32 | robot head, antenna, ears, smiling eyes |
| kongkow | square | Constructed, not fitted: a trapezoid bell with straight edges, a stadium for the mouth bar, a grip and a parallel-sided handle | megaphone and its bar; not symmetric by design |
| meridian | wide | Three bars now identical (height 28, lean 14, thickness 11, pitch 18, corner cut 2); the old path had its own rounding per corner | the leaning bars, slope 0.5 |
| glamor | tall | Restored to the picked drawing's own proportions (base 24 by 22, collar 20 by 7, bullet 16 wide, tip slope 0.5), sheared at slope 0.5, one scale into the tall box | the owner's drawing |
| design-tokens | square | Four cells of 24 with a gap of 4 (was a gap of 2, too tight at 20 px); circle d24, square r4, pill 24 by 12, bar at slope 0.5; stroke turned into fill | circle, square, pill and leaning bar |
| cops | square | New drawing picked by the owner on 2026-12-23: the police cap with a star replaces the `>_` in the shield. The apex moved from 5.5 to 6, so the shield is 52.15 high and fits the square box; the cleaned star numbers (`32.00` to `32`) are the same values | the owner's drawing, number for number; see section "cops" |
| zoyya | square | zoyya's own mark, brought into this folder: the four corner arcs (arc commands) became cubic curves | the tile with the Z cut out, its corner radius 13 |

## Construction (numbers)

`build.py` produces every file from these numbers. Coordinates are in the 64 artboard, y down. Straight edges are exact lines; every round part is a true circular arc.

| Mark | Construction |
|---|---|
| komando | three chevrons; centre line P0 = (6.5 + 17 i, 17), P1 = (23.5 + 17 i, 32), P2 = P0 + (0, 30); stroke 9, round caps and joins (outline built exactly) |
| meridian | three identical bars i = 0, 1, 2 at x0 = 2 + 18 i: parallelogram (x0 + 14, 18), (x0 + 25, 18), (x0 + 11, 46), (x0, 46); corner cut 2 |
| design-tokens | circle centre (18, 18) radius 12; square (34, 6) 24 by 24, radius 4; pill (34, 46) 24 by 12, radius 6; bar parallelogram (18, 34), (30, 34), (18, 58), (6, 58), corner cut 3 |
| toolips | regular hexagon, point up, centre (32, cy), circumradius R, corners radius 5, values printed in the file note (R and cy are solved so the mark fills 52 high and centres); head circle centre (32, 31) radius 13; slot x 27.5 to 36.5, walls vertical to the bottom edge; jaw: capsule radius 4.9, end centre (32.3, 27.5), axis leaning 17.7 degrees from vertical, its two straight edges run to the head circle |
| cuwan | head rectangle x 12 to 52, y 21.5 to 54.5, top corners radius 15, bottom corners radius 11; face plate hole x 16 to 48, y 30 to 49, corners radius 8; stem x 30.5 to 33.5, y 17 to 23; ball centre (32, 14) radius 4.5; ears x 6 to 11.5 and 52.5 to 58, y 32.5 to 46.5, outer corners radius 3.5, inner 1; eyes: half-circle arcs radius 3.5, stroke 2.5, centre (25, 40.5) and (39, 40.5), round caps |
| kongkow | mouth bar x 51.5 to 57.5, y 6 to 54, radius 3; bell: left edge x 24, y 21.5 to 38.5, right edge x 49.5, y 11 to 49, corner radii 1.5 left and 1 right; grip x 6 to 21, y 21.5 to 38.5, left corners radius 6, right corners square; handle top y 41.5, bottom y 58, 8.5 wide at the top from x 14.5, sides parallel at slope 0.3, bottom corners radius 3.5 |
| glamor | parts in their own units: base (4, 34) to (28, 56), collar (6, 24) to (26, 31), bullet (9, 20), (9, 8.2), (25, 0.1), (25, 20); corner cuts 3, 2, 2.8; shear x' = x - 0.5 y; one uniform scale into the 50 by 58 box; vertices snapped to half units |
| cops | shield `M32 6L51.5 12.2Q53 12.7 53 14.3V30.5C53 43.5 44.7 53 33.2 57.9Q32 58.4 30.8 57.9C19.3 53 11 43.5 11 30.5V14.3Q11 12.7 12.5 12.2Z` with the crown and the visor cut out (`evenodd`); star centre (32, 25.4), outer radius 5.6, inner 2.52, point up, ten points rounded to two decimals; the crown and the visor as drawn (`COPS_CROWN`, `COPS_VISOR` in `build.py`) |
| zoyya | tile x and y 6 to 58, corners radius 13; the Z: top bar y 17 to 23.5, bottom bar y 40.5 to 47, x 17 to 47, joined by a diagonal cut in two with a gap |
| trady | the only fitted mark: scaled 0.0759, centred, fitted, mirrored; the ear holes and eyes are circles whose centres and radii are snapped to the half and quarter unit (values are in `trady.svg`); whiskers: centre line = a parabola fitted through each band, stroke 3 |

Two gaps are below the minimum of 3 on purpose, as in the originals: cuwan's ears to head (0.5) and none other; at 20 px the ears join the head.

## cops

The drawing keeps its look where it and the rules disagree. These are the exceptions:

| Rule | The drawing | Why it stays |
|---|---|---|
| Grid: construction points on whole or half units | most points of the shield corners, the crown and the visor have one decimal (12.2, 46.4, 33.2) | snapping them moves points by up to 0.35 and, at the crown corners, closes the crown to visor gap below 3; the owner picked these numbers |
| Minimum feature 4 | the star's arms are 2.96 wide at their base; the band of shield between the crown and the visor is 3.01 | a thicker star or band is a different drawing; at 20 px the star reads as a dot, as in the owner's sheet |
| Box: mark at 70% | the mark is 78% of the box | the shield is narrow (42 of 52); at 70% it looks smaller than its neighbours; 78% is the size the owner picked |

The gaps meet the rule: shield edge to crown 4.91, crown to star 4.27, crown to visor 3.01, shield edge to visor 7.10.

## Optical weight

Ink coverage printed by `check.mjs`: komando 34.1%, trady 30.4%, toolips 35.4%, cuwan 21.8%, kongkow 33.0%, meridian 22.4%, glamor 24.8%, design-tokens 38.1%, cops 28.9%, zoyya 49.3% (a tile, so most of it is ink). Equal boxes give equal reach, not equal ink: thin marks (the bars, the lipstick, the robot) always carry less. In the row of the eight family marks at 20 px they read as the same height; meridian, the lipstick and cuwan still look a little lighter than toolips, kongkow and design-tokens, and a person would call the set "nearly the same size". Making the light ones heavier would change their drawings, which is the owner's call.

## Honest limits

- At 20 px the otter loses its whiskers and eye detail and reads as a dark face with ears; the robot's smile is a speck. That is the size of the mark, not the drawing.
- The new boxes make wide marks about 7% larger than the first draft and the lipstick about 16% larger; against the site today komando, trady and meridian are still a little smaller.
- The 20 px check is by eye in the preview; the script checks format, fit, segment length and node count.
