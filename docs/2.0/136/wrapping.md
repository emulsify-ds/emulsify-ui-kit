# Font wrapping in step 136

Chrome compared the 91 Storybook stories at 320, 390 and 1280 CSS pixels with the same text, skin and viewport before and after the font change. The tables list every changed line break within an unchanged text run, including breaks that move without adding a line. The last table covers changed specimen copy separately.

Each row names the story and text node’s parent by tag and first class. Numbers are one-based occurrences of nonempty rendered text runs under that selector in document order in the baseline story. A range includes both endpoints. The final column counts only the runs that also changed line count.

## Air

The two Page Title subheadings switch from Source Serif 4 to Mona Sans and still occupy three lines. All text that retained Mona Sans or Source Serif 4 measured the same width.

| Story | Width | Parent | Runs with different breaks | Line count changed |
| --- | ---: | --- | --- | ---: |
| `examples-documentation-page--documentation-page` | 390 | `p.page-title__subheading` | 1 | 0 |
| `examples-listing-page--listing-page` | 390 | `p.page-title__subheading` | 1 | 0 |

## Classic

Inter 4.001 replaces the nine static cuts of 3.019. Across 14,742 comparable text runs, combined width changed by -0.023%. Individual strings changed in both directions and 10,703 exceeded ±0.2%.

| Story | Width | Parent | Runs with different breaks | Line count changed |
| --- | ---: | --- | --- | ---: |
| `base-motion--motion` | 320 | `code` | 2 | 0 |
| `base-token-reference--token-reference` | 320 | `p` | 3, 28, 31–32, 35, 37, 41–43, 45–46, 48, 69, 80, 82, 86–87, 118, 176, 186, 248, 266, 296, 317, 393, 459, 513–514, 877, 893 | 3 |
| `base-token-reference--token-reference` | 390 | `p` | 17, 38, 44, 55, 57, 60, 70, 118, 126, 130, 152, 154, 158, 163, 259, 270, 415, 439, 443, 486, 506, 510, 905 | 7 |
| `base-token-reference--token-reference` | 1280 | `p` | 5, 11, 20, 26, 30, 34, 36, 68, 93, 114, 126, 230–234, 236–240, 406, 419, 559, 563 | 7 |
| `components-back-to-top--back-to-top` | 390 | `p` | 7 | 0 |
| `components-callout--callout` | 320 | `div.callout__text` | 1 | 0 |
| `components-forms-error-summary--error-summary` | 320 | `a.error-summary__link` | 2 | 1 |
| `components-link-group--link-group` | 320 | `div.container__text` | 1 | 1 |
| `components-navigation-jump-menu--jump-menu` | 320 | `p` | 26, 34 | 0 |
| `components-navigation-jump-menu--jump-menu` | 390 | `h2` | 7 | 1 |
| `components-navigation-jump-menu--jump-menu` | 390 | `p` | 5, 17–18, 21–22, 34 | 2 |
| `components-navigation-jump-menu--jump-menu` | 1280 | `p` | 16, 18, 36 | 0 |
| `examples-documentation-page--documentation-page` | 1280 | `p` | 3, 6 | 0 |
| `examples-home--home` | 320 | `div.container__text` | 2, 6 | 0 |
| `examples-home--home` | 320 | `h2.container__heading` | 3 | 0 |
| `examples-home--home` | 1280 | `div.container__text` | 2 | 0 |
| `examples-locations-page--locations-page` | 320 | `div.callout__text` | 1 | 1 |
| `examples-locations-page--locations-page` | 320 | `h2.text-with-media__heading` | 4 | 1 |
| `examples-locations-page--locations-page` | 320 | `p` | 2 | 0 |
| `examples-news-post--news-post` | 320 | `a` | 7 | 1 |
| `examples-news-post--news-post` | 320 | `h2` | 7 | 1 |
| `examples-news-post--news-post` | 320 | `li.list__item` | 3 | 1 |
| `examples-news-post--news-post` | 320 | `p` | 14, 38, 53, 58, 73, 108 | 2 |
| `examples-news-post--news-post` | 390 | `p` | 17, 39–41, 53 | 3 |
| `examples-news-post--news-post` | 1280 | `a` | 15, 21 | 2 |
| `examples-news-post--news-post` | 1280 | `p` | 74, 78, 96–97, 106, 115–116, 119, 121 | 3 |
| `examples-news-post--news-post` | 1280 | `td.table__cell` | 6 | 0 |
| `guides-colorway-builder--colorway-builder` | 320 | `p` | 4 | 1 |
| `guides-colorway-builder--colorway-builder` | 390 | `h2.heading` | 2 | 1 |
| `guides-icon-browser--icon-browser` | 390 | `code.sb-custom-property-name` | 80, 83, 85, 98 | 1 |
| `guides-skin-settings--skin-settings` | 390 | `h2.heading` | 2 | 1 |

## Updated token samples

Base’s Token Reference and Typography show the new fallback names. Results are identical in Air and Classic. The last three columns count the runs that gained or lost lines at each width. The added body-role samples have no baseline.

| Story | Parent | Runs with different breaks at all widths | 320 px | 390 px | 1280 px |
| --- | --- | --- | ---: | ---: | ---: |
| `base-token-reference--token-reference` | `code` | 95, 97–98, 101, 104, 377, 380, 383, 386, 389, 392, 395, 398, 401, 404, 407, 410, 413, 416, 419, 422, 425, 428, 431, 434, 437, 440, 443, 446, 449, 452, 455, 458, 461, 464, 467, 469–470, 472–473, 475–476, 478–479, 481–482, 484–485, 487–488, 490–491, 493–494, 496–497, 499–500, 502–503, 505–506, 508–509, 511–512, 514–515, 517–518, 520–521, 523–524, 526–527, 529–530, 532–533, 535–536, 538–539, 541–542, 544–545, 547–548, 550–551, 553–554, 556–557, 559–560, 563, 566, 569, 572, 575, 577–578, 580–581, 583–584, 586–587, 589–590, 593 | 114 | 78 | 86 |
| `base-typography--typography` | `code` | 2–3, 5, 7 | 4 | 4 | 1 |
