/**
 * @file Documents Action Menu in Storybook.
 */

import { componentStyling } from '../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Group related actions behind one button.

### When to use

- Offer several actions for one record.

### When not to use

- Use Select for a form value.

## Anatomy & composition

Give each list a unique \`action_menu__id\`. Its button targets that ID. Set \`action_menu__label\` to name the actions in context, such as “More actions for Spring concert”. The default is “Actions”.

Pass a list of \`action_menu__items\`. Each item describes one action.

| Key | What to pass |
| --- | --- |
| \`text\` | Plain text, such as “Duplicate”. |
| \`url\` | A URL string for a link. Omit it for a button. |
| \`button_type\` | \`button\` by default, or \`submit\` or \`reset\` for a form. |
| \`icon\` | Optional decorative Icon name. |
| \`attributes\` | A plain map of link or button attributes. Put a form ID in \`form\` to submit a form elsewhere on the page. |
| \`content\` | One trusted, rendered link or button in place of the fields above. Preserve the CMS's attributes and behavior. |
| \`tone\` | Set to \`danger\` for a destructive action, including one supplied as \`content\`. |

## Variants

Choose \`secondary\` (default), \`primary\` or \`clean\` for \`action_menu__variant\` and \`default\` or \`small\` for \`action_menu__size\`. Both apply to the two CTAs in a split button.

- Show the label and a chevron, or set \`action_menu__show_label: false\` to show only the more icon.
- Pass \`action_menu__main_action\` with \`text\` and optional \`url\`, \`icon\` and \`attributes\` to keep the most common action visible. Its neighbor shows a chevron and keeps the accessible label.
- Align the list with the button’s inline start (\`action_menu__alignment: left\`, the default) or end (\`right\`). The sides reverse in right-to-left text.

## Accessibility

The button opens a native popover. Tab and Shift+Tab move through ordinary links and buttons. The browser announces the expanded state, handles Escape and outside presses, and keeps the list above scroll regions. No menu roles or arrow keys are needed.

Without JavaScript, the button still opens its list. Without popover support the actions stay visible and the toggle disappears. The behavior closes an open list when you Tab out. It restores focus to the trigger before a choice opens a dialog so the dialog can return focus there.

### Testing checklist

- Open with Space and Enter, Tab to every action, and close with Escape. Check focus before and after a dialog.
- Check the button name, expanded state and list length with a screen reader.
- Check both writing directions at 400% zoom. Reach every action in a long list and in a scrolled Table.
- Verify focus and contrast in light, dark and forced colors.

## Content guidelines

Use short verb phrases. Keep two equally important actions visible as separate CTAs. Use an Action Menu when one record has several less frequent actions. A Select chooses a value. Put destructive actions last and name the consequence in words. The page must ask for confirmation.

## Integration

The caller supplies destinations and handlers, including copying a link. CSS anchors place the list below its button and flip it at an edge. Where anchors are missing, the behavior measures the button on open, scroll and resize. Without either, the browser centers the popover.

### Drupal

Override \`dropbutton-wrapper.html.twig\` in your theme. Keep the AJAX container and omit \`dropbutton-wrapper\`, the class [core’s script](https://git.drupalcode.org/project/drupal/-/blob/12.0.1/core/misc/dropbutton/dropbutton.js) looks for.

\`\`\`twig
{% if children %}
  <div data-drupal-ajax-container>{{ children }}</div>
{% endif %}
\`\`\`

Use this \`links--dropbutton.html.twig\` for operation links. Replace \`emulsify-ui-kit\` with your theme’s machine name. Keep the delete operation last so it gets the danger tone. Supply \`row_label\` in preprocess to name each row’s actions.

\`\`\`twig
{% set main = null %}
{% set items = [] %}
{% for key, item in links %}
  {% set link = item.link|default({}) %}
  {% set url = link['#url']|default(null) %}
  {% set attrs = url ? url.getOption('attributes')|default({}) : {} %}
  {% set options = link['#options'].attributes|default({}) %}
  {% set classes = attrs.class|default([])|merge(options.class|default([])) %}
  {% set attrs = attrs|merge(options)|merge({class: classes}) %}
  {% set ajax = (link['#ajax'] ?? null) is not null or 'use-ajax' in classes %}
  {% set tone = key == 'delete' ? 'danger' : 'default' %}

  {% if loop.length == 1 and url %}
    {% if ajax %}
      {{ attach_library('core/components.emulsify-ui-kit--cta') }}
      {% set original = link['#attributes']|default({}) %}
      {% set button = original|merge({
        class: original.class|default([])|merge(['cta', 'cta--secondary']),
        'data-cta-variant': 'secondary',
        'data-cta-size': 'small',
        'data-cta-tone': tone,
      }) %}
      {{ link|merge({'#attributes': button})|render }}
    {% else %}
      {{ include('emulsify-ui-kit:cta', {
        cta__text: item.text ~ '',
        cta__url: url.toString(),
        cta__attributes: attrs,
        cta__modifiers: ['secondary'],
        cta__tone: tone,
        cta__size: 'small',
      }, with_context: false) }}
    {% endif %}
  {% elseif loop.first and url and not ajax %}
    {% set main = {text: item.text ~ '', url: url.toString(), attributes: attrs} %}
  {% else %}
    {% set items = items|merge([{content: (item.link ?? item.text)|render, tone: tone}]) %}
  {% endif %}
{% endfor %}
{% if items %}
  {{ include('emulsify-ui-kit:action-menu', {
    action_menu__attributes: attributes.toArray(),
    action_menu__id: 'row-actions'|clean_unique_id,
    action_menu__label: row_label|default('')
      ? 'More actions for @row'|t({'@row': row_label}) : 'Actions'|t,
    action_menu__main_action: main,
    action_menu__items: items,
    action_menu__size: 'small',
    action_menu__alignment: 'right',
  }, with_context: false) }}
{% endif %}
\`\`\`

Call \`url.toString()\` in the template so [Drupal can attach the token placeholder](https://git.drupalcode.org/project/drupal/-/blob/12.0.1/core/lib/Drupal/Core/Render/MetadataBubblingUrlGenerator.php) while rendering. Keep AJAX links as Drupal render arrays so [core builds their settings](https://git.drupalcode.org/project/drupal/-/blob/12.0.1/core/lib/Drupal/Core/Render/Element/Link.php). A lone AJAX link uses the small CTA classes directly. The other menu choices pass through \`|render\` to keep the original link attributes, dialog options and attachments. Use the operation key \`delete\` for the danger tone, regardless of the translated label.

### WordPress

Translate button and action names. Use the ID of the post and a unique instance suffix when the same post appears twice. Supply URLs from the theme and check access before adding each action.

\`\`\`twig
{% include 'emulsify-ui-kit:action-menu' with {
  action_menu__id: 'article-' ~ post.id ~ '-share',
  action_menu__label: __('Share article', 'textdomain'),
  action_menu__items: [
    { text: __('Email', 'textdomain'), url: 'mailto:?body=' ~ post.link|url_encode, icon: 'mail' },
    { text: __('Download', 'textdomain'), url: download_url, icon: 'download' },
  ],
} only %}
\`\`\`

## Theming

Air uses floating glass and a light hover tile. Classic uses a bordered layer. Both style direct links and buttons, including CMS markup. Structure only uses a plain bordered popover.

${componentStyling('action-menu')}

## Changes from 1.x

Action Menu is new and experimental in 2.0.
`,
  },
};
