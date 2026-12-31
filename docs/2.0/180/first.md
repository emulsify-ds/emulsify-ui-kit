# First session

## Build a listing page for events from installed components.

Registered `harbor_event_listing` in `harbor.theme` and added `templates/harbor-event-listing.html.twig`. The responsive Grid renders event Teasers with linked h2 titles, dates, escaped summaries and a translated empty state. I assumed the page supplies `#events` to this theme hook because no route was specified.

Checked `emulsify component list --installed`, the indexes with `jq`, the schemas and examples, `php -l harbor.theme`, and `npm run tokens:build`, `tokens:check` and `build`. A Node Twig.js smoke test passed for two events and an empty list using a translation stub and positional include arguments. The sandbox had no running Drupal page for browser checks. No implementation corrections were needed.

## In a structure-only install, restyle CTA and Teaser to a given brand, without editing structure files.

Fictional Harbor brief — system fonts, 12px corners on primary CTAs and Teaser cards. Pair deep teal #00565c with white in light mode and pale mint #9bead9 with ink #102d34 in dark mode. Preserve visible focus. No downloads.

Activated Harbor and adjusted generated colorway roles to match both pairs. Primary CTAs use accent fills and Teaser cards use accent text. Both use system fonts and 12px corners. Structure files stayed unchanged.

`skin:check`, `tokens:build`, all 86 `tokens:check` checks, `build` and Harbor Stylelint passed. Calculated contrast was 8.45:1 light and 10.48:1 dark. Compiled CSS retains the 2px minimum focus ring. Full `lint-styles` found unrelated errors. Chrome could not create a socket in the sandbox, so keyboard focus remains visually unverified.

## Write the paragraph templates that show an FAQ with Accordion.

The parent `accordion` paragraph’s `field_items` renders `accordion_item` Paragraph children with publicly readable plain-text `field_label` and formatted `field_body`, once per page.

Added both Paragraph templates using `harbor:accordion` and its item partial. The installed example loops over children without explaining field-level access checks. I added a scoped field template so Drupal renders `field_items` and passes the parent ID to each child.

`tokens:build`, `tokens:check` and `build` passed. A Twig.js smoke test with Drupal and component stubs verified two questions, formatted answers and matching control and panel IDs. Live Drupal rendering remains unverified.
