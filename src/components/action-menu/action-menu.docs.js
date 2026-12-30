/**
 * @file Documents Action Menu in Storybook.
 */

import { componentStyling } from '../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Offer related actions in a card without crowding a page or a table row.

### When to use

- Group row actions or sharing options.

### When not to use

- Use Select for a value or Offcanvas for a form.

## Anatomy & composition

Give the card a unique \`action_menu__id\`. Name its button in context with \`action_menu__label\`, for example “Actions for Chess”. The default is “Actions”.

With Tooltip installed, an icon-only button shows its name on hover, keyboard focus or a long press. The plain hint prefers the inline start and stays hidden while the card is open. Without Tooltip the named button still opens the card.

The three header parts are independent. Pass a short title in \`action_menu__heading\`, a line of context in \`action_menu__description\` and quick controls such as a read-only link and Copy button in the \`action_menu__header_content\` slot. The slot accepts rendered content without formatting. The title is a paragraph and names the group. Without a title the button’s label names the group. Omit all three parts to start with the actions on larger screens.

\`\`\`twig
{% include 'emulsify-ui-kit:action-menu' with {
  action_menu__id: 'schedule-actions',
  action_menu__label: 'Schedule actions',
  action_menu__heading: 'Spring schedule',
  action_menu__description: 'Draft by Mia Chen',
  action_menu__header_content: share_controls,
  action_menu__items: [
    {text: 'Preview', url: preview_url, description: 'See the draft as a visitor'},
    {text: 'Publish', button_type: 'submit', highlight: true},
    {content: delete_link, tone: 'danger', highlight: true},
  ],
} only %}
\`\`\`

| Item key | What to pass |
| --- | --- |
| \`text\` | A short verb phrase. This is the accessible name. |
| \`description\` | Optional help read after the label. |
| \`url\` | A URL string for a link. Omit it for a button. |
| \`button_type\` | \`button\` by default, or \`submit\` or \`reset\` for a form. |
| \`icon\` | Optional decorative Icon name. |
| \`attributes\` | A plain map of link or button attributes. Use \`form\` for a form elsewhere on the page. |
| \`content\` | One trusted rendered link or button instead of the keys above. Its markup supplies its own name. |
| \`tone\` | Use \`danger\` to warn about a destructive action, including a rendered one. |
| \`highlight\` | Set to \`true\` for a separate band at the end, with either tone and either input form. |

The caller chooses which actions to highlight. Ordinary actions come first, then bands, preserving the order within each group. Danger alone changes the ink. A highlight alone uses link ink.

## Variants

- Choose \`secondary\` (default), \`primary\` or \`clean\` for \`action_menu__variant\`, and \`default\` or \`small\` for \`action_menu__size\`.
- Pass \`action_menu__icon\` before the visible label or use the default trailing chevron. With \`action_menu__show_label: false\` the icon stands alone and defaults to more. Opening swaps the icon for a cross and keeps the name.
- Choose \`action_menu__placement: below\` (default) or \`beside\`. With \`action_menu__alignment: left\` the card opens toward the inline end. Use \`right\` to open toward the inline start. Both mirror in right-to-left text.
- Below 30rem the card docks at the bottom. It always shows a title and a Close button. Translate \`action_menu__close_label\` to name that button. A long list scrolls below the header.

## Accessibility

The button opens a native popover. Tab and Shift+Tab move through ordinary links and buttons. The browser announces the expanded state, handles Escape and outside presses, and keeps the list above scroll regions. No menu roles or arrow keys are needed.

Without JavaScript the native trigger and docked Close still work. Without popover support the actions stay visible and the toggle disappears. The behavior closes the card when Tab leaves it. Choosing a list action restores focus to the trigger before a dialog opens. A header control keeps the card open and can announce feedback such as “Copied”.

### Testing checklist

- Open with Space and Enter, Tab to every action, and close with Escape. Check focus before and after a dialog.
- Check the button name, expanded state, group name, list length and label before each description with a screen reader.
- Check both writing directions at 400% zoom. Reach every action in a long list and in a scrolled Table.
- Verify focus and contrast in light, dark and forced colors.

## Content guidelines

Keep header content brief. Use two [CTAs](./?path=/docs/components-cta--docs) for two equally important actions. Use help text to explain a consequence or distinguish similar choices. Put a separate CTA beside the menu to keep a frequent action visible. Put destructive actions last and name the consequence in words. The page must ask for confirmation.

## Integration

The caller supplies destinations and handlers, including copying a link. CSS anchors place the card below its button or 8px beside it. A side card first grows upward, then tries the opposite side, then below or above. Where anchors are missing, the behavior measures the button on open, scroll and resize. Without either, the browser centers the popover.

### Drupal

Override \`dropbutton-wrapper.html.twig\` in your theme. Keep the AJAX container and omit \`dropbutton-wrapper\`, the class [core’s script](https://git.drupalcode.org/project/drupal/-/blob/12.0.1/core/misc/dropbutton/dropbutton.js) looks for.

\`\`\`twig
{% if children %}
  <div data-drupal-ajax-container>{{ children }}</div>
{% endif %}
\`\`\`

In \`links--dropbutton.html.twig\`, replace \`emulsify-ui-kit\` with your theme’s machine name in both the component and library IDs. Set \`#heading\` on the operations render array to the record’s plain-text name or supply \`row_label\` in preprocess. Link the record title to the edit form to keep editing one press away.

\`\`\`twig
{% set items = [] %}
{% for key, item in links %}
  {% set link = item.link ?? item.text %}
  {% set tone = key == 'delete' ? 'danger' : 'default' %}
  {% if loop.length == 1 and item.link is defined %}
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
    {% set items = items|merge([{
      content: link|render,
      tone: tone,
      highlight: key == 'delete',
    }]) %}
  {% endif %}
{% endfor %}
{% if items %}
  {% set row_label = row_label|default(heading.text|default('')) %}
  {{ include('emulsify-ui-kit:action-menu', {
    action_menu__attributes: attributes.toArray(),
    action_menu__id: 'row-actions'|clean_unique_id,
    action_menu__label: row_label ? 'Actions for @row'|t({'@row': row_label}) : 'Actions'|t,
    action_menu__heading: row_label,
    action_menu__items: items,
    action_menu__show_label: false,
    action_menu__variant: 'clean',
    action_menu__size: 'small',
    action_menu__placement: 'beside',
    action_menu__alignment: 'right',
  }, with_context: false) }}
{% endif %}
\`\`\`

Let Drupal render every link in its own order so [core builds the AJAX settings](https://git.drupalcode.org/project/drupal/-/blob/12.0.1/core/lib/Drupal/Core/Render/Element/Link.php) and keeps token placeholders, dialog attributes and attachments. The template marks the \`delete\` operation by key for the final band and styles a lone operation as a small CTA.

### WordPress

Check permissions and build the URLs in PHP. Pass the post title as plain text and supply a unique ID per instance. Point Delete at a confirmation page.

\`\`\`twig
{% include 'emulsify-ui-kit:action-menu' with {
  action_menu__id: instance_id,
  action_menu__label: __('Actions for %s', 'textdomain')|format(post.title),
  action_menu__heading: post.title,
  action_menu__show_label: false,
  action_menu__variant: 'clean',
  action_menu__size: 'small',
  action_menu__placement: 'beside',
  action_menu__alignment: 'right',
  action_menu__items: [
    {text: __('Edit', 'textdomain'), url: edit_url},
    {text: __('Delete', 'textdomain'), url: confirm_url, tone: 'danger', highlight: true},
  ],
} only %}
\`\`\`

## Theming

Air uses dense floating glass for small text. The glass opacity setting still applies. Classic uses a bordered layer. Both style direct links and buttons, including CMS markup. Structure only keeps the border and hairlines without a tint.

${componentStyling('action-menu')}

## Changes from 1.x

Action Menu is new and experimental in 2.0.
`,
  },
};
