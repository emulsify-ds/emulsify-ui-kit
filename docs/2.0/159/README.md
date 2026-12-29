# Structure only review

## What the starter gets

At `d4b2472d`, build the kit with `EMULSIFY_SKIN=none npm run build`. In a clean Drupal starter, use the [CI install](../../../.github/workflows/tests.yml) with `--all --skin none --colorways none`, rebuild the tokens and run `npm run build`. The comparison uses CLI `ec9540fa`, Core `70bfd97b` and Node 26.15.1. Both builds use the same kit revision for each measurement.

Bytes are raw with each file gzipped separately in parentheses. Source counts include `src/` and `assets/` after token generation. Runtime counts cover `components/` and `dist/` excluding `dist/storybook/` and mirror metadata. A page attaches only the components it uses.

| Files | Kit before | Starter before |
| --- | ---: | ---: |
| Source | 11,346,228 (8,109,462) | 8,531,379 (5,874,886) |
| Skin source | 342,662 (106,070) | 0 (0) |
| Colorway source | 40,212 (4,351) | 0 (0) |
| Base CSS | 24,657 (3,425) | 6,789 (1,807) |
| Layout CSS | 54,877 (2,990) | 54,877 (2,990) |
| Component CSS | 224,673 (47,464) | 224,673 (47,464) |
| All runtime CSS | 304,207 (53,879) | 286,339 (52,261) |
| All runtime JS | 176,530 (63,639) | 175,391 (62,877) |
| Fonts | 0 (0) | 0 (0) |
| Built assets including shared chunks | 215,907 (183,991) | 4,858,011 (4,631,643) |
| All runtime files | 1,426,387 (511,137) | 6,049,424 (4,956,147) |

The starter initially had 658 files under `src/` against 869 in the checkout. It had no skin or colorway sources. System alone saved 17,868 bytes in Base. All 51 component stylesheets and Layout matched byte for byte. Form Input was the only script with a different size (26,978 bytes installed against 28,117 here). Both builds included pointer light and its preload helper. The starter mirrored the assets root, including 23 example images (3,036,522 bytes) already available to Storybook in the source tree.

## Component review

The table counts each component’s own installed files, excluding shared chunks, Base and Layout. A dash means the component has no entry of that kind. Base in this table is Base Navigation. The review covers enhanced controls and their readable, native or expanded fallbacks without JavaScript.

| Component | CSS before | JS before | Structure retained | Review |
| --- | ---: | ---: | --- | --- |
| accordion | 2,025 | 4,407 | Trigger and icon targets, expanded content, anchors and all panels readable without scripts | Review Scrolling |
| action-menu | 7,239 | 3,814 | Popover bounds, placement, docking, action targets, separators and inline fallback | Review Motion origin |
| announcement | 2,074 | 2,093 | Banner layout, dismiss target and visible message before enhancement | Keep |
| aside | 1,500 | — | Responsive aside and main columns, placement and wrapping | Keep |
| audio-player | 12,128 | 67,136 | Native audio fallback, transport and slider geometry, focus and progress | Review Waveform paint |
| back-to-top | 2,456 | 2,259 | Fragment target, viewport clearance and visibility on scroll | Keep |
| banner | 3,413 | — | Media fit, content placement, wrap and opaque backing over media | Keep |
| base | 3,531 | 7,817 | Navigation list, disclosure, overflow buttons and current link scrolling | Review Scrolling |
| breadcrumbs | 765 | — | Trail wrapping, separators and current page | Keep |
| callout | 480 | — | Heading and body flow | Keep |
| code | 1,904 | 2,193 | Preformatted overflow, line limit, copy target and feedback | Keep |
| cta | 2,293 | 3,634 | Minimum target, icon and label fit, busy state and disabled actions | Keep |
| detail-list | 1,312 | — | Term and definition grids and narrow stacking | Keep |
| disclosure | 5,472 | — | Native summary, indicator, hit area and revealed content | Keep |
| embed | 844 | — | Responsive frame dimensions and aspect ratio | Keep |
| error-summary | 864 | 2,378 | Error links, heading flow and field focus | Keep |
| footer | 2,956 | — | Responsive columns, wrap and System backing | Keep |
| form-input | 19,567 | 26,978 | Label and hint placement, field affordances, selectable options, picker and reveal controls | Keep |
| forms | 33,949 | 2,565 | Control groups, target sizes, native states, field and validation visibility | Keep |
| gallery | 1,641 | — | Media dimensions, expand control and full-size view | Keep |
| header | 2,184 | 3,241 | Sticky positioning, trigger targets and compact drawer | Keep |
| heading | 407 | — | Long heading wrapping | Keep |
| hero | 18,335 | 1,368 | Media placement, full height, content width, spacing and action flow | Review Pointer light and spacing |
| icon | 481 | — | SVG sizing and inherited stroke or fill | Keep |
| image | 453 | — | Intrinsic fit and responsive size | Keep |
| jump-menu | 7,960 | 9,564 | Anchor list, sticky offsets, current destination and overflow | Keep |
| language | 8,085 | — | Language disclosure, trigger target and panel visibility | Keep |
| link-group | 742 | — | Link wrapping, targets and layout | Keep |
| list | 1,517 | — | Ordered and unordered markers, nesting and columns | Keep |
| loading | 1,520 | — | Visible name and measured progress for a known value | Review Ring sizing |
| logo | 860 | — | Linked image dimensions and fit | Keep |
| main | 4,901 | 5,470 | Inline and compact navigation, disclosures, flyout and mega panel | Keep |
| media-box | — | — | Delegates to the included media component | Keep |
| offcanvas | 7,651 | 3,047 | Dialog bounds, scrolling, close target and inline fallback | Keep |
| page-title | 1,209 | — | Heading, subheading and metadata flow | Keep |
| pager | 875 | — | Page links, targets and direction-aware indicators | Keep |
| process-list | 6,033 | — | Ordered steps, number lane, dates, subgrid and print layout | Keep |
| pull-quote | 1,537 | — | Quote and attribution wrapping and placement | Keep |
| search | 2,016 | 1,218 | Search field, submit target and disclosure placement | Keep |
| section | 2,239 | — | Nested hierarchy, expanded branches and current trail | Keep |
| slider | 5,848 | 6,861 | Slide track, sizing, controls and manual scrolling | Keep |
| social | 872 | — | Link targets and icon fit | Keep |
| stats-group | 568 | 2,171 | Responsive columns with real numbers in the markup | Review Rolling numerals |
| status | 978 | 1,043 | Message and dismiss button layout and focus recovery | Keep |
| tab-navigation | 1,298 | — | Independent scrolling rows and current link indication | Keep |
| table | 3,049 | 3,623 | Tabular alignment, overflow, sticky cells, sort direction and checkbox width | Keep |
| tabs | 2,146 | 4,456 | Tab targets, selection, overflow and panels readable without scripts | Review Scrolling |
| tags | 712 | 308 | Label wrap, list gaps and removal targets | Keep |
| teaser | 14,394 | 718 | Responsive media, collateral slots, stretched link and stacking | Review Pointer light |
| text | 7,314 | — | Prose flow, long strings, lists and scrolling tables | Keep |
| text-with-media | 9,725 | — | Media order, responsive columns, wrap and backing | Keep |
| video | 2,351 | 3,310 | Player fit, native controls and poster overlay targets | Keep |
