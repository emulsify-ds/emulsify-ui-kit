# Local webfonts

## Mona Sans

[GitHub's v2.0.27 variable webfonts](https://github.com/github/mona-sans/tree/v2.0.27/fonts/webfonts/variable) cover Latin and extended Latin. Both files use [SIL OFL 1.1](mona-sans/OFL.txt) with the reserved name Mona. The table names the local files in `mona-sans/`. Each source link is the original WOFF2.

| File | Source | Version | Axes | Bytes | SHA-256 |
| --- | --- | --- | --- | ---: | --- |
| `MonaSans-2.027-Roman.woff2` | [Roman](https://raw.githubusercontent.com/github/mona-sans/v2.0.27/fonts/webfonts/variable/MonaSansVF%5Bopsz%2Cwght%5D.woff2) | 2.027 | opsz 0–100, wght 200–900 | 137252 | `62e40f6e14e5bbb97132b4513a4d97319ab6aaa46996cf46c7a9f357edadb662` |
| `MonaSans-2.027-Italic.woff2` | [Italic](https://raw.githubusercontent.com/github/mona-sans/v2.0.27/fonts/webfonts/variable/MonaSansVF-Italic%5Bwdth%2Copsz%2Cwght%5D.woff2) | 2.027 | wdth 75–125, opsz 0–100, wght 200–900 | 281436 | `ec496d04d5eb562acae2a5d60c3168719bb08d7d42b8228d56a28c2f486e3ee8` |

Air declares normal width for both faces. The narrower Roman build retains optical sizing. The upstream Italic without `wdth` pins optical size at zero and sets text wider. Keep the full Italic until an upstream width-free build preserves optical sizes and matches the current advances. Run `npm run fonts:sync` to verify both hashes.

## Inter

Classic uses the normal wght build of Inter 4.001 (wght 100–900, optical size fixed at 14). The Latin face covers all the kit’s Inter weights.

All files in `inter/` come from Google Fonts via [@fontsource-variable/inter 5.3.2](https://www.npmjs.com/package/@fontsource-variable/inter/v/5.3.2), under [SIL OFL 1.1](inter/OFL.txt). Each row gives the script key used in the package’s `unicode.json`.

| File | Script | Bytes | SHA-256 |
| --- | --- | ---: | --- |
| `inter-cyrillic-ext-wght-normal.woff2` | cyrillic-ext | 25988 | `3dbdfc81234bd786067d769931f1d0906c68d28680f642b5a3f2de7b46abb0fe` |
| `inter-cyrillic-wght-normal.woff2` | cyrillic | 18780 | `1edcfd00add24ab7d3d5615c581ebcfcb05f18490679092d25ed39551dba086c` |
| `inter-greek-ext-wght-normal.woff2` | greek-ext | 11332 | `9f4d457df581f97116a801ebbb317f42fd18c15362ac63622dcd783d757de798` |
| `inter-greek-wght-normal.woff2` | greek | 18908 | `3200c2fa36ae1ea9bf3090889e9c3fb97cab4422df551400eb46c2dca3c93ae3` |
| `inter-latin-ext-wght-normal.woff2` | latin-ext | 85164 | `8bfb02595f5ea5b0869793008207c2b3cd9f8bebb4760c53f761c23c5d80b110` |
| `inter-latin-wght-normal.woff2` | latin | 48368 | `7607354f1c7c3affaa83d5efbc70b35528d5f4a9d2976f5537c21a5ffc9caa90` |
| `inter-vietnamese-wght-normal.woff2` | vietnamese | 10300 | `b3d4ae8f6a279afbc6693def1554dfdd725aa35e3fef0ded09e227c644a858be` |

## Source Serif 4

Air and Classic use the normal standard build of Source Serif 4 4.004 (wght 200–900, opsz 8–60). The wght-only build changes optical sizing and line breaks. Keep the license here with Adobe’s copyright and the reserved name Source.

All files in `source-serif-4/` come from Google Fonts via [@fontsource-variable/source-serif-4 5.3.2](https://www.npmjs.com/package/@fontsource-variable/source-serif-4/v/5.3.2), under [SIL OFL 1.1](source-serif-4/OFL.txt). Each row gives the script key used in the package’s `unicode.json`.

| File | Script | Bytes | SHA-256 |
| --- | --- | ---: | --- |
| `source-serif-4-cyrillic-ext-standard-normal.woff2` | cyrillic-ext | 45220 | `c4fbd9994039466f864b5f025fdb214f0f58a8c2f888d99c1885efcd516baf2d` |
| `source-serif-4-cyrillic-standard-normal.woff2` | cyrillic | 93440 | `e553fa829fd9ae0900931584f73c6b894539558b598d5ee7c4907140a1f29f05` |
| `source-serif-4-greek-standard-normal.woff2` | greek | 49336 | `d69b8909cbccf5948675c7de331858d40f48b1ef3e4a9fc5ddfaa8c097fb434b` |
| `source-serif-4-latin-ext-standard-normal.woff2` | latin-ext | 100872 | `155f6e701097cc269cf8d5d7ac86795f263f1afbeb47c14d1d747108c9335389` |
| `source-serif-4-latin-standard-normal.woff2` | latin | 122360 | `f2ea9c12d2fe9bd3a9589b02ad2c0909da88f30938c91adc838c4f4098f9f9e0` |
| `source-serif-4-vietnamese-standard-normal.woff2` | vietnamese | 29500 | `eb9684d1e58cfe4985d3365dde645b0092e31450f79c94bb037cbf4484442168` |

## Updating the fonts

1. Use the kit's Node version and run `npm ci`. To update Inter or Source Serif 4, pin the exact new Fontsource versions in the development dependencies and lockfile. Check the axes, font versions, script keys and license notices before updating this inventory.
2. For Mona Sans, download the published files linked above from a tagged release. Use fresh versioned filenames in Air’s `_fonts.scss`, the sync script and this table. Check the downloaded bytes against the upstream release and record their SHA-256 hashes. Leave the font data and family names intact for all three families.
3. Run `npm run fonts:sync`. It verifies both Mona Sans hashes, copies the other WOFF2s unmodified and writes `src/base/typography/_webfonts.scss` from the package ranges. Remove retired files from the family folders. Check the Classic Latin preload if its filename changes. Use `wc -c` and `shasum -a 256` on each file to refresh the tables.
4. Repeat the sync and check for no further changes. Commit the assets, licenses, inventory, generated Sass and package changes together. Installed themes use the checked-in files and need no Fontsource packages.
5. Build Storybook and run [the layout checks](../../docs/styling.md#local-fonts) in Air, Classic and with the Serif preset. Compare line breaks, script requests and cold font swaps before accepting new bytes.

## Matching local fallbacks

For each target weight, measure the two Event Page body paragraphs joined by a space on one unwrapped line in the webfont and in the local face. Set `size-adjust` to the ratio of target width to local width. Divide each absolute vertical metric by units per em and then by that ratio to obtain its override as a percentage. Inter uses 1984 ascent, 494 descent and 0 line gap per 2048 units. Source Serif 4 uses 1036, 335 and 0 per 1000.

| Target and sample | Local face | Size adjust | Ascent | Descent | Line gap |
| --- | --- | ---: | ---: | ---: | ---: |
| Inter 400 at 18px | Arial or Liberation Sans | 106.83% | 90.68% | 22.58% | 0% |
| Inter 500 at 18px | Arial or Liberation Sans | 107.85% | 89.83% | 22.37% | 0% |
| Inter 700 at 18px | Arial Bold or Liberation Sans Bold | 101.87% | 95.10% | 23.68% | 0% |
| Source Serif 4 400 at 24px | Georgia | 100.09% | 103.51% | 33.47% | 0% |
| Source Serif 4 700 at 32px | Georgia Bold | 86.92% | 119.18% | 38.54% | 0% |

These values match the sample's line metrics. Individual glyphs and other optical sizes can still change wrapping. Mona Sans retains its existing Arial and Liberation Sans adjustments.
