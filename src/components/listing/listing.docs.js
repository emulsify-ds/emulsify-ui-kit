/**
 * @file Documents Listing in Storybook.
 */

import { componentStyling } from '../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Listing brings together a collection’s controls, applied filters, results and pagination. The integration runs the query and supplies the content for each area.

### When to use

- Present results from a search, with the option to refine or sort them.
- Let readers narrow a collection of articles, events or resources.

### When not to use

- Use Search when you need a standalone input that leads to results on another page.
- Use Resource List for a curated group of links or downloads that readers can browse without filtering.
- Use Grid when you only need to arrange a set of Teasers.
- Use Tags alone for topic labels or Pager alone to add pagination to an existing results layout.

## Anatomy & composition

- **Heading and toolbar.** Pass a heading with a level that fits the page and a localized count such as “42 results.” Pass a separate sort form as \`listing__sort_content\` when the integration provides one.
- **Filters.** Pass a complete form through \`listing__filters_content\`. Include sort in this form when both controls share an Apply button. Supply a page-unique \`listing__id\` or \`listing__attributes.id\` for the disclosure to name its panel.
- **Applied filters.** Pass \`listing__chips\` as \`{ title, url }\` pairs. Each link points to the collection with that filter removed. Pass \`listing__clear_url\` to offer a single link that clears the group.
- **Results and pager.** Supply rendered rows with \`listing__results_content\`, such as a Grid of Teasers, and pagination with \`listing__pager_content\`.
- **Empty state.** Leave the results slot empty to show \`listing__empty_heading\`, \`listing__empty_text\` and up to two \`listing__empty_ctas\`. Pass \`listing__empty_content\` to use a composed empty state.

## Variants

| Filters position | Wide containers | Narrow containers |
| --- | --- | --- |
| Top | Filters sit above the results. | A Filters button opens the form above the results. |
| Side | Filters sit beside the results. | A Filters button opens the form above the results. |

The side layout begins at a container width of 48rem. The filters are visible on first render and stay available without JavaScript. The disclosure starts collapsed when JavaScript attaches in a narrow container. In a wide container the form is always open.

## Accessibility

Use a visible heading to identify the results. Label each form control and group related fields with a fieldset and legend. Keep an explicit Apply button for filters and sort. Changing a select should leave the current page and results in place until the form is submitted. [WCAG 3.2.2 On Input](https://www.w3.org/WAI/WCAG22/Understanding/on-input.html)

The Filters button exposes its expanded or collapsed state. Applied filters have a group name, and each removal link announces an action with its visible filter name, such as “Remove filter: Health.” Translate \`listing__filters_label\`, \`listing__chips_label\`, \`listing__remove_label\`, and \`listing__clear_label\` in the integration.

The visible count is static text. After an AJAX update, the integration announces the new count so readers can learn the result without moving focus to the count. [WCAG 4.1.3 Status Messages](https://www.w3.org/WAI/WCAG22/Understanding/status-messages.html)

### Testing checklist

- Tab through sort, the Filters button and its form, the removal and Clear all links, the results, and the pager. Check visible focus and native activation.
- With a screen reader, check the Filters button name and expanded state, each removal link’s action and filter name, and the count announcement after an AJAX refresh.
- Resize while the filter disclosure is open and while it is closed. Check that the wide form stays visible and the narrow button matches its panel.
- Disable JavaScript and confirm that forms and removal links work and pagination remains available.
- Check reflow at 320 CSS pixels and 400% zoom. Check contrast and focus in light, dark, and forced colors.

## Content guidelines

- Give the listing a specific heading, such as “Health resources” or “Search results for wetlands.”
- Match each applied filter’s title to the label of its selected option. Include the field name if multiple fields offer the same option text.
- Say what happened and what readers can try next. For example, use “No events match these filters” as the heading and “Try widening your date range or clearing the location filter.” as the text. Offer an action such as “Browse all events” when it helps people recover.

## Integration

Pass rendered forms, results, pagination and empty content through their named slots. Translate the text props in the theme. The source component IDs below use \`emulsify-ui-kit\`. In an installed theme, use its machine name as the prefix.

### Drupal

In \`views-view--resources.html.twig\`, render the component inside the existing Views wrapper. Keep its \`js-view-dom-id-…\` class so Views can find and replace the display on AJAX requests. Keep any contextual links or display attachments in the wrapper. Pass the rendered exposed form as one slot so the exposed sort uses the same Apply button. [Views template](https://api.drupal.org/api/drupal/core%21modules%21views%21templates%21views-view.html.twig/11.x) · [Views AJAX controller](https://api.drupal.org/api/drupal/core%21modules%21views%21src%21Controller%21ViewAjaxController.php/function/ViewAjaxController%3A%3AajaxView/11.x)

\`\`\`twig
{{ include('emulsify-ui-kit:listing', {
  listing__id: 'resources-' ~ dom_id,
  listing__heading: 'Resources'|t,
  listing__count_text: listing_count,
  listing__filters_content: exposed,
  listing__filters_label: 'Filters'|t,
  listing__chips: listing_chips,
  listing__chips_label: 'Applied filters'|t,
  listing__remove_label: 'Remove filter:'|t,
  listing__clear_url: listing_clear_url,
  listing__clear_label: 'Clear all'|t,
  listing__results_content: rows,
  listing__pager_content: pager,
  listing__empty_content: empty,
  listing__empty_heading: 'No results'|t,
  listing__empty_text: 'Try changing your search or clearing a filter.'|t,
}, with_context: false) }}
\`\`\`

In the display’s preprocess, build \`listing_count\` from \`$view->total_rows\` and its pager. Use the pager range for text such as “Showing 11–20 of 42.” If the pager does not request a total, give the number of rows on this page or omit the count. Format the number and plural in the display language. [Views total rows](https://api.drupal.org/api/drupal/core%21modules%21views%21src%21ViewExecutable.php/property/ViewExecutable%3A%3Atotal_rows/main)

Use \`$view->getExposedInput()\` to identify the selected values. For a display with a path, start from \`$view->getUrl()\` and set its \`query\` option to the validated search, sort and filter parameters that should remain. For each chip, remove the displayed value and reset the display’s page so the new result set starts at the beginning. Use the option’s display label as the title. For Clear all, remove the applied filters together and reset the page. [Views exposed input](https://api.drupal.org/api/drupal/core%21modules%21views%21src%21ViewExecutable.php/function/ViewExecutable%3A%3AgetExposedInput/main)

For AJAX Views, load \`core/drupal.announce\` and call \`Drupal.announce(newCount)\` after Views inserts the replacement. Announce the count once for the interaction. The routine that handles replacement belongs to the integration. [Drupal accessibility coding standards](https://www.drupal.org/docs/getting-started/accessibility/accessibility-coding-standards)

### WordPress

In \`search.php\` or an archive template, render the main query’s posts into a result slot. Use a GET form with labelled fields and an Apply button. Preserve the search term in a named \`s\` field on search pages. Use \`pre_get_posts\` to apply allowlisted filter and sort values to the front-end main query. Read \`$wp_query->found_posts\` and localize the count with \`_n()\` and \`number_format_i18n()\`. [Main query](https://developer.wordpress.org/reference/classes/wp_query/) · [pre_get_posts](https://developer.wordpress.org/reference/hooks/pre_get_posts/)

Build \`chips\` from active query vars and use their display labels. For example, if the first-page URL is \`/resources/?topic=health&format=guide\`, the “Health” chip points to \`/resources/?format=guide\`, and Clear all points to \`/resources/\`. Use \`get_pagenum_link(1, false)\` for the first-page URL and remove only the selected filter from each link. Sanitize the final URLs before passing them to Twig. [get_pagenum_link](https://developer.wordpress.org/reference/functions/get_pagenum_link/) · [remove_query_arg](https://developer.wordpress.org/reference/functions/remove_query_arg/)

Use \`paginate_links(['type' => 'array'])\` and retain the active query vars. The function returns HTML fragments for each item. Extract the previous and next URLs into \`pager_items.previous\` and \`pager_items.next\`, each with an \`href\`. Map the numbers around the current page to \`pager_items.pages\`, keyed by page number with an \`href\` for each destination. Give the current page an empty item and pass its number in \`current_page\`. Set \`pager_ellipses.previous\` or \`pager_ellipses.next\` when the numbered range has omitted pages. Use \`pager_items.first\` and \`pager_items.last\` if you want links to the endpoints outside that range. Pass these plain values to Pager so it renders the accessible names and current-page state. [paginate_links](https://developer.wordpress.org/reference/functions/paginate_links/)

\`\`\`twig
{% set listing_pager = '' %}
{% if pager_items %}
  {% set listing_pager = include('emulsify-ui-kit:pager', {
    pager__items: pager_items,
    pager__current: current_page,
    pager__ellipses: pager_ellipses,
  }, with_context: false) %}
{% endif %}

{{ include('emulsify-ui-kit:listing', {
  listing__id: 'resources-search',
  listing__heading: __('Resources', 'my-theme'),
  listing__count_text: count_text,
  listing__filters_content: filter_form,
  listing__filters_label: __('Filters', 'my-theme'),
  listing__chips: chips,
  listing__chips_label: __('Applied filters', 'my-theme'),
  listing__remove_label: __('Remove filter:', 'my-theme'),
  listing__clear_url: clear_url,
  listing__clear_label: __('Clear all', 'my-theme'),
  listing__results_content: result_rows,
  listing__pager_content: listing_pager,
  listing__empty_heading: __('No results', 'my-theme'),
  listing__empty_text: __('Try changing your search or clearing a filter.', 'my-theme'),
}, with_context: false) }}
\`\`\`

If the theme fetches results with JavaScript, update an existing \`role="status"\` region outside the replacement after the new results render. Use the new localized count as its text.

## Theming

The section uses the shared Container width, theme and spacing props. The filter and empty state surfaces follow the active theme’s layer roles. Composed forms, result rows and pagination keep their own styling.

${componentStyling('listing')}

## Changes from 1.x

New in 2.0.
`,
  },
};
