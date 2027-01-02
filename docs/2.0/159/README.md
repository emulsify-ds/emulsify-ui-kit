# Structure only review

## What the starter gets

The baseline was `d4b2472d`. Build the kit with `EMULSIFY_SKIN=none npm run build`. In a clean Drupal starter, use the [CI install](../../../.github/workflows/tests.yml) with `--all --skin none --colorways none`, rebuild the tokens and run `npm run build`. The comparison uses CLI `ec9540fa`, Core `70bfd97b` and Node 26.15.1. The after measurements used `5ae69878`. Rebuilding with `74c04b28` changed only Core’s two build records. Repeated builds from Structure only to Air, Classic and back to Structure only restored the applicable Drupal dependencies each time.

Bytes are raw with each file gzipped separately in parentheses. Source counts include `src/` and `assets/` after token generation. Runtime counts cover `components/` and `dist/` excluding `dist/storybook/`. A page attaches only the components it uses.

| Files | Kit before | Starter before | Kit after | Starter after |
| --- | ---: | ---: | ---: | ---: |
| Source | 11,346,228 (8,109,462) | 8,531,379 (5,874,886) | 11,349,663 (8,111,046) | 8,533,622 (5,876,217) |
| Skin source | 342,662 (106,070) | 0 (0) | 343,878 (106,322) | 0 (0) |
| Colorway source | 40,212 (4,351) | 0 (0) | 40,212 (4,351) | 0 (0) |
| Base CSS | 24,657 (3,425) | 6,789 (1,807) | 24,657 (3,425) | 6,789 (1,807) |
| Layout CSS | 54,877 (2,990) | 54,877 (2,990) | 28,038 (2,197) | 28,038 (2,197) |
| Component CSS | 224,673 (47,464) | 224,673 (47,464) | 207,648 (45,392) | 207,648 (45,392) |
| All runtime CSS | 304,207 (53,879) | 286,339 (52,261) | 260,343 (51,014) | 242,475 (49,396) |
| All runtime JS | 176,530 (63,639) | 175,391 (62,877) | 168,966 (59,916) | 168,966 (59,916) |
| Fonts | 0 (0) | 0 (0) | 0 (0) | 0 (0) |
| Built assets including shared chunks | 215,907 (183,991) | 4,858,011 (4,631,643) | 25,777 (4,313) | 70,852 (25,779) |

The starter initially had 658 files under `src/` against 869 in the checkout. It had no skin or colorway sources. System alone saved 17,868 bytes in Base. All 51 component stylesheets and Layout matched byte for byte. Form Input was the only script with a different size (26,978 bytes installed against 28,117 here). Both builds included pointer light and its preload helper. The starter mirrored the assets root, including 23 example images (3,036,522 bytes) already available to Storybook in the source tree.

## What changed

- The Drupal install saves 43,864 CSS bytes (15.3%). Layout saves 26,839 by sharing the final Grid row calculation across alignments. Hero saves 8,513 by grouping spacing selectors with the same result. Keep explicit focus tracks and gaps so incomplete rows, hidden items and nested layouts work.
- The waveform package now paints only in the skins. Structure keeps playback, seek, a System highlight for progress and native audio. The player script still accounts for 67,136 bytes on a page that uses Audio Player.
- Skins now own the Action Menu motion origin, Disclosure fold, radio scale, range fill direction, ring diameter and Teaser glow direction. Keep the arrow direction, busy state, measured progress, sticky cells and Canvas backings needed to read text over media.
- Structure skips smooth scrolling and rolling numbers. Only Air and skins based on it bundle pointer light. Hero still measures its height. Container’s visibility classes, Slider’s manual controls and optional playback remain functional. The starter now preserves the same Form Input license as the checkout.
- Preview images, sample recordings and the flower video stay available in source. The deployable assets omit them. Follow the [deployment exclusions](../../migration-2.0.md#deploy-the-drupal-build) when packaging the source assets directory.
- Keep public spacing hooks and installed palette steps available to projects. The bare starter installs neither a shared palette nor named mappings. It retains System roles for focus, selected controls and legibility in both schemes.

## Browser checks

Chrome 159 loaded 67 component previews and the Home and Event pages at 320 and 1280 CSS pixels, each in light and dark. For the script-free run, capture the initial Twig markup before behavior attachment, load it with the starter’s 53 runtime stylesheets and disable scripting in Chrome. Check that the document fits, Tab reaches visible controls, focused elements take pointer hits and Chrome exposes names for interactive roles. All 552 cases passed. Chrome exposed 3,524 named controls. The 2,902 keyboard samples had no hidden or obstructed stops. This checks browser semantics. Screen reader speech and a physical 400% zoom session remain manual checks.

The [state checks](../../../scripts/test-states.mjs) exercise playback, keyboard seeking and transcript access in both schemes alongside navigation, Action Menu and Table. The accessibility scan waits for the enhanced seek control. The native fallback must remain usable when the enhancement never starts.

The Air and Classic comparisons each matched all 298 cases, including custom properties. The inventory matched all 165 entries and 237 sidebar items. Separate Chrome comparisons covered 1,984 Grid combinations and 528 spacing cases per skin.

The Structure only comparison recorded 9,192 changes to computed values, including inherited and pseudo-element values.

| Component | Differences | Reason |
| --- | ---: | --- |
| Audio Player | 8,746 | Removing the vendor styles restores native type, sizing and control defaults. The kit supplies the transport layout, waveform, range and targets. |
| Teaser | 348 | Explicit writing directions on fields in Action Menu and the two Kitchen Sink Form stories no longer set two unused glow properties. The arrow still follows the writing direction. |
| Loading | 48 | The ring diameter is only used by skins. Structure shows the label and known progress. |
| Forms | 42 | The radio indicator uses native state without a scale on its pseudo-element. |
| Header | 8 | A focused skip link needs a Canvas backing over the logo in Header and the seven Examples. The 66 extra CSS bytes preserve legibility. |

## Component review

The table counts each component’s own installed files, excluding shared chunks, Base and Layout. A dash means the component has no entry of that kind. Base in this table is Base Navigation. The review covers enhanced controls and their readable, native or expanded fallbacks without JavaScript.

| Component | CSS before | JS before | CSS after | JS after | Structure retained | Review |
| --- | ---: | ---: | ---: | ---: | --- | --- |
| accordion | 2,025 | 4,407 | 2,025 | 4,334 | Trigger and icon targets, expanded content, anchors and all panels readable without scripts | Fixed · Smooth scrolling |
| action-menu | 7,239 | 3,814 | 6,766 | 3,814 | Popover bounds, placement, docking, action targets, separators and inline fallback | Fixed · Motion origin |
| announcement | 2,074 | 2,093 | 2,074 | 2,093 | Banner layout, dismiss target and visible message before enhancement | Works |
| aside | 1,500 | — | 1,500 | — | Responsive aside and main columns, placement and wrapping | Works |
| audio-player | 12,128 | 67,136 | 4,836 | 67,136 | Native audio fallback, transport and slider geometry, focus and progress | Fixed · Waveform paint |
| back-to-top | 2,456 | 2,259 | 2,456 | 1,629 | Fragment target, viewport clearance and visibility on scroll | Fixed · Smooth scrolling |
| banner | 3,413 | — | 3,413 | — | Media fit, content placement, wrap and opaque backing over media | Works |
| base | 3,531 | 7,817 | 3,531 | 7,743 | Navigation list, disclosure, overflow buttons and current link scrolling | Fixed · Smooth scrolling |
| breadcrumbs | 765 | — | 765 | — | Trail wrapping, separators and current page | Works |
| callout | 480 | — | 480 | — | Heading and body flow | Works |
| code | 1,904 | 2,193 | 1,904 | 2,193 | Preformatted overflow, line limit, copy target and feedback | Works |
| cta | 2,293 | 3,634 | 2,293 | 3,634 | Minimum target, icon and label fit, busy state and disabled actions | Works |
| detail-list | 1,312 | — | 1,312 | — | Term and definition grids and narrow stacking | Works |
| disclosure | 5,472 | — | 5,175 | — | Native summary, indicator, hit area and revealed content | Fixed · Fold |
| embed | 844 | — | 844 | — | Responsive frame dimensions and aspect ratio | Works |
| error-summary | 864 | 2,378 | 864 | 2,378 | Error links, heading flow and field focus | Works |
| footer | 2,956 | — | 2,956 | — | Responsive columns, wrap and System backing | Works |
| form-input | 19,567 | 26,978 | 19,567 | 28,117 | Label and hint placement, field affordances, selectable options, picker and reveal controls | Works |
| forms | 33,949 | 2,565 | 33,653 | 2,565 | Control groups, target sizes, native states, field and validation visibility | Fixed · Range direction and radio scale |
| gallery | 1,641 | — | 1,641 | — | Media dimensions, expand control and full-size view | Works |
| header | 2,184 | 3,241 | 2,250 | 3,241 | Sticky positioning, trigger targets and compact drawer | Fixed · Backing for the focused skip link |
| heading | 407 | — | 407 | — | Long heading wrapping | Works |
| hero | 18,335 | 1,368 | 9,822 | 760 | Media placement, full height, content width, spacing and action flow | Fixed · Pointer light and spacing |
| icon | 481 | — | 481 | — | SVG sizing and inherited stroke or fill | Works |
| image | 453 | — | 453 | — | Intrinsic fit and responsive size | Works |
| jump-menu | 7,960 | 9,564 | 7,960 | 9,564 | Anchor list, sticky offsets, current destination and overflow | Works |
| language | 8,085 | — | 8,085 | — | Language disclosure, trigger target and panel visibility | Works |
| link-group | 742 | — | 742 | — | Link wrapping, targets and layout | Works |
| list | 1,517 | — | 1,517 | — | Ordered and unordered markers, nesting and columns | Works |
| loading | 1,520 | — | 1,430 | — | Visible name and measured progress for a known value | Fixed · Ring sizing |
| logo | 860 | — | 860 | — | Linked image dimensions and fit | Works |
| main | 4,901 | 5,470 | 4,901 | 5,470 | Inline and compact navigation, disclosures, flyout and mega panel | Works |
| media-box | — | — | — | — | Delegates to the included media component | Works |
| offcanvas | 7,651 | 3,047 | 7,651 | 3,047 | Dialog bounds, scrolling, close target and inline fallback | Works |
| page-title | 1,209 | — | 1,209 | — | Heading, subheading and metadata flow | Works |
| pager | 875 | — | 875 | — | Page links, targets and direction-aware indicators | Works |
| process-list | 6,033 | — | 6,033 | — | Ordered steps, number lane, dates, subgrid and print layout | Works |
| pull-quote | 1,537 | — | 1,537 | — | Quote and attribution wrapping and placement | Works |
| search | 2,016 | 1,218 | 2,016 | 1,218 | Search field, submit target and disclosure placement | Works |
| section | 2,239 | — | 2,239 | — | Nested hierarchy, expanded branches and current trail | Works |
| slider | 5,848 | 6,861 | 5,848 | 6,861 | Slide track, sizing, controls and manual scrolling | Works |
| social | 872 | — | 872 | — | Link targets and icon fit | Works |
| stats-group | 568 | 2,171 | 568 | — | Responsive columns with real numbers in the markup | Fixed · Rolling numerals |
| status | 978 | 1,043 | 978 | 1,043 | Message and dismiss button layout and focus recovery | Works |
| tab-navigation | 1,298 | — | 1,298 | — | Independent scrolling rows and current link indication | Works |
| table | 3,049 | 3,623 | 3,049 | 3,623 | Tabular alignment, overflow, sticky cells, sort direction and checkbox width | Works |
| tabs | 2,146 | 4,456 | 2,146 | 4,378 | Tab targets, selection, overflow and panels readable without scripts | Fixed · Smooth scrolling |
| tags | 712 | 308 | 712 | 308 | Label wrap, list gaps and removal targets | Works |
| teaser | 14,394 | 718 | 14,264 | — | Responsive media, content slots, stretched link and stacking | Fixed · Glow and pointer light |
| text | 7,314 | — | 7,314 | — | Prose flow, long strings, lists and scrolling tables | Works |
| text-with-media | 9,725 | — | 9,725 | — | Media order, responsive columns, wrap and backing | Works |
| video | 2,351 | 3,310 | 2,351 | 3,310 | Player fit, native controls and poster overlay targets | Works |
