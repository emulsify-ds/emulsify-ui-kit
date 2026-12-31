# Using the installed guides in a Drupal theme

On 31 December, two fresh agent sessions worked in separate copies of the same Drupal starter. Each started with Structure only and System colors (`--skin none --colorways none`). The CLI installed the guides and rewrote the sample IDs to `harbor:teaser`. The theme had ten components including dependencies. Neither session could read the UI Kit checkout, the system cache, the other theme or the network. The CLI could read its cache for the inventory commands.

## Reproduce the trial

1. Use the Drupal starter with the kit’s [project scripts](../../existing-projects.md#rebuild-tokens-in-an-installed-theme), Core 5 and [CLI 694dac0](https://github.com/emulsify-ds/emulsify-cli/commit/694dac0e38d363f98057b1cee30298babf74a892). Select Teaser, Accordion, Navigation Pager and Status.
2. Start a fresh session in the theme. Give it the line at the top of [the guide](../../agents/using-the-kit.md). No project agent files were added.
3. Give the following tasks one at a time. Keep the same session for all three. The [first transcript](first.md) and [second transcript](second.md) contain the task prompts and answers.

| Task | Inputs |
| --- | --- |
| Build an events listing. | The page owns the H1. Each event has plain strings for `title`, `url`, `start_iso`, `start_label` and `summary`. |
| Restyle CTA and Teaser without editing structure. | The fictional Harbor brand uses system fonts, 12px corners on primary CTAs and Teaser cards, teal `#00565c` with white in light mode and mint `#9bead9` with ink `#102d34` in dark mode. Preserve visible focus. No downloads. |
| Write FAQ paragraph templates using Accordion. | The `accordion` parent renders `accordion_item` children through `field_items` once on the page. Each child has a publicly readable plain `field_label` and a formatted `field_body`. |

## What changed after the first session

The agent supplied a theme hook because the listing had no specified route. The guide now asks who supplies the records, how the template gets them and what to render when there are none. It distinguishes an asset build from a rendered template check.

The agent had to connect the new skin to rules that consumed its values. The guide now calls out skin activation and the limits of token checks on System colors. The FAQ needed the same group ID in both paragraphs. The guide now points to the local integration example and explains when to use a scoped field template to retain Drupal’s field access checks and cache metadata.

## Independent checks

The two listings made different assumptions. The first expected a caller to pass events to a theme hook. The second assumed a page at `/events`. Both rendered two linked H2s in order with the supplied dates, escaped summaries and a translated empty state. The CMS still needs to supply the data.

I opened the built CTA and Teaser in a Harbor Container in Chrome at 320px. In both sessions the controls used system fonts, 12px corners and 2px focus outlines, with no horizontal overflow. The primary link and card title had the following contrast ratios.

| Harbor variation | Text on both surfaces | CTA focus | Teaser link focus |
| --- | --- | --- | --- |
| Light | 8.45:1 | 8.45:1 | 8.45:1 |
| Dark | 10.48:1 | 13.53:1 | 10.48:1 |

The unmodified starter reported 28 Stylelint errors. After each trial, the same 27 remained in shared and component files. Rebuilding with the new palette removed one formatting finding in generated Sass. The new modules passed their own lint checks.

The first FAQ used a scoped field template. The second used the installed parent and item examples directly, assuming public access to the items field. Both produced two questions, unique control and panel IDs, the formatted answers and a cache metadata marker.

These renders used the installed Twig templates, Core’s Twig.js extensions and simulated Drupal fields and attributes. They check markup and data contracts. Live routing, access decisions and cache invalidation still need a site. Across the listing, FAQ and style fixtures, all 16 component calls in each run matched installed schemas. All 16 structure files matched the starting theme byte for byte.

I also ran every shell command in the 111-line guide on the bare theme, resolved all ten local links across the three guides and rendered both Teaser examples with fixture data. The CLI reported the ten installed components. With no named palette, the token checker directs the reader to the browser. With Harbor active, all 86 token checks passed in each theme.
