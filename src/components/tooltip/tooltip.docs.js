/**
 * @file Documents Tooltip in Storybook.
 */

import { componentStyling } from '../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Show an icon button’s name or offer a short explanation next to a control.

### When to use

- Name an icon or explain a control.

### When not to use

- Use field help for instructions.

Put errors and required instructions next to the field. People must be able to finish the task without opening a tooltip. Leave ordinary text and disabled controls alone. A disabled button may receive neither focus nor pointer events.

Use Disclosure for details that should stay on the page or Offcanvas for a form or longer task.

## Anatomy & composition

Give every popover a unique \`tooltip__id\`. Pass one rendered control in \`tooltip__trigger_content\`. A plain hint takes a button or link and a line of unformatted \`tooltip__text\`. Give the control its own name even when the hint repeats it.

For a rich explanation, omit the trigger to get a small info button. Name it with \`tooltip__label\`. An optional \`tooltip__heading\` names the group, which otherwise uses the button label. The \`tooltip__content\` slot accepts rendered content without adding formatting. Pass up to two actions in \`tooltip__actions\`, each with \`text\`, optional \`attributes\` and either a link \`url\` or a \`button_type\`. A button defaults to \`button\`. Supply its behavior in the page.

## Variants

- \`plain\` (default) is a solid, noninteractive hint. A button press dismisses it.
- \`rich\` puts the explanation and optional actions immediately after the button. Press to open or pin a hover preview. Press again or outside to close.

Set \`tooltip__placement\` to \`above\` (default), \`below\`, \`start\` or \`end\`. Start and end follow the writing direction. The panel can flip to fit the window.

## Accessibility

Keyboard focus shows a plain hint immediately. If it adds information, the behavior points \`aria-describedby\` to a \`role="tooltip"\` element. A repeated name stays out of the accessibility tree. Long-press a button to show its hint until 1.5 seconds after release. Links keep their native long-press menu.

Hover for half a second, then move onto the panel. Leaving both areas allows 200 ms to cross the gap. A nearby plain hint can open immediately within 300 ms. Hover waits for a press if opening would dismiss another popover. Escape dismisses the hint or explanation without closing the layer underneath.

Opening leaves focus in place. A rich trigger reports its expanded state. Tab reaches the actions and closing from inside returns focus to the trigger. Without JavaScript the plain hint stays hidden. Rich buttons still use native popover controls. For a custom rich trigger, pass a button with \`popovertarget\` equal to \`tooltip__id\` and match its accessible name to \`tooltip__label\`.

### Testing checklist

- Use the keyboard to check visible focus, Escape, action order and focus return.
- With a screen reader, check that the name is spoken once, extra text follows it and the info button reports its state.
- At 400% zoom, check reflow, reachability and the edges of a scrolling table.
- Check contrast in light and dark variations, including over photos. Move the pointer onto the explanation.

## Content guidelines

Use a few words for a plain hint. Give each info button a specific name such as “About opening hours”. Keep the explanation to one or two sentences and actions short.

## Integration

Pass rendered slots as variables or override their Twig blocks. Sanitize formatted content in the CMS. When repeating a control, include the row identifier in the ID.

### Drupal

Translate the button label in the theme and pass a rendered field for the explanation. Convert caller attributes to a plain map for strict schemas.

\`\`\`twig
{{ include('emulsify-ui-kit:tooltip', {
  tooltip__id: 'opening-hours-help',
  tooltip__type: 'rich',
  tooltip__label: 'About opening hours'|t,
  tooltip__heading: 'Holiday hours'|t,
  tooltip__content: content.field_holiday_hours,
  tooltip__attributes: attributes.toArray(),
}, with_context: false) }}
\`\`\`

For an SDC render array, pass \`$attributes->toArray()\` in \`#props['tooltip__attributes']\` and the rendered field in \`#slots\`.

### WordPress

In Timber, give the download link and its hint the same translated label. Pass an escaped URL from the theme.

\`\`\`twig
{% set name = __('Download schedule', 'textdomain') %}
{% set download %}
  {% include 'emulsify-ui-kit:cta' with {
    cta__element: 'a', cta__url: schedule_url,
    cta__icon: 'download', cta__attributes: {'aria-label': name},
  } only %}
{% endset %}
{% include 'emulsify-ui-kit:tooltip' with {
  tooltip__id: 'schedule-hint', tooltip__trigger_content: download,
  tooltip__text: name, tooltip__placement: 'start',
} only %}
\`\`\`

## Theming

Plain hints invert body and background colors. Rich explanations use Air’s dense floating glass or Classic’s bordered panel. Structure only uses system colors and a border.

${componentStyling('tooltip')}

## Changes from 1.x

Tooltip is new and experimental in 2.0.
`,
  },
};
