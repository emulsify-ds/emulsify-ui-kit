# Second session

## Build a listing page for events from installed components.

I assumed the Drupal path is `/events`. The new `page--events.html.twig` extends the existing page through a small content block. It preserves the H1, renders `harbor:teaser` events in CMS order with linked H2s, dates and summaries, and shows a translated empty message.

I checked `emulsify component list --installed` and the contracts with `jq`. All three npm scripts passed (`tokens:build`, `tokens:check`, `build`). After registering the missing Base macros, `node .trial-cache/check-events.mjs` passed populated, escaping and empty checks in Twig.js. No named colorways were installed. I didn’t verify live Drupal routing or browser contrast.

## In a structure-only install, restyle CTA and Teaser to a given brand, without editing structure files.

Fictional Harbor brief — system fonts, 12px corners on primary CTAs and Teaser cards. Pair deep teal #00565c with white in light mode and pale mint #9bead9 with ink #102d34 in dark mode. Preserve visible focus. No downloads.

I activated the Harbor skin and added a Harbor colorway. Select `harbor` on a Container for the exact light and dark pairs. System remains at the root. Primary CTAs and Teaser cards use system fonts and 12px corners. I preserved the Base focus ring and left structure files untouched.

I corrected the generated role mappings to match the brief. `skin:list`, `skin:check`, `tokens:build`, all 86 `tokens:check` checks and `build` passed. Stylelint passed for the new modules after formatting. Theme-wide `lint-styles` flagged unrelated existing files. Browser verification is pending.

## Write the paragraph templates that show an FAQ with Accordion.

The parent `accordion` paragraph’s `field_items` renders `accordion_item` Paragraph children with publicly readable plain-text `field_label` and formatted `field_body`, once per page.

I added both templates in `templates/paragraph/`. They use stable paragraph IDs and render formatted answers through Drupal. I chose H2 questions and omitted empty groups.

The installed Accordion integration example covered this setup. It assumes public access to the items field. Both templates parsed in Twig.js after adapting named arguments for that check. Drupal rendering and browser checks are pending.
