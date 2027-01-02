/**
 * @file Documents Loading and the page's progress updates.
 */

import { componentStyling } from '../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Loading tells people which task is running. Place it next to the region being updated, such as a grid of workshop results.

### When to use

- Show an indicator after about a second so quick responses finish without a flash.
- Choose a bar when the application can measure progress. Use a ring or an indeterminate bar while the total is unknown.

### When not to use

- Use CTA’s busy state to prevent repeat submissions on a button.
- Use Status to announce a result or explain a failure.
- Avoid covering the whole page when people can still use other sections.

## Anatomy & composition

A ring has a name below it. A bar has a name and optional percentage above the track and a message below. Show Label makes the name visible in both skins. Show Teaser Grid places the indicator beside the busy region, so its updates remain available while the grid changes.

## Variants

- **Arc** turns a quarter circle once per second. **Orbit** moves a short arc around a faint ring. **Dash** stretches and contracts a stroke over a full track.
- **Bar** uses a percentage from 0 to 100, including zero. Omit \`loading__value\` for **Indeterminate Bar**. Only Bar accepts a percentage or message.
- Small, Medium and Large give rings diameters of 16, 32 and 48 pixels and bars thicknesses of 2, 4 and 8 pixels.

## Accessibility

The ring or track has \`role="progressbar"\`. Keep the label, percentage and message outside it because its descendants are presentational. The label names the task and the message describes it. Only a known value has a minimum, maximum and current value. The percentage is hidden from assistive technology to avoid repeating the value.

Put \`aria-busy="true"\` on the region that is changing. Set it to \`false\` when the content is ready or the operation fails. For announcements, the page can render an empty \`role="status"\` beside the busy region before work begins and update its text at meaningful milestones. A live region announces changes inside it. Keep focus where it was.

\`\`\`html
<section id="results" aria-label="Workshop results" aria-busy="true"></section>
<div id="update" role="status"></div>
\`\`\`

\`\`\`js
document.querySelector('#results').setAttribute('aria-busy', 'false');
document.querySelector('#update').textContent = '12 workshops found.';
\`\`\`

### Testing checklist

- Check the name, description and value with a screen reader. Confirm unknown progress has no percentage.
- Update the bar in place. Check that Tab skips it and that focus stays on the initiating control.
- Try both directions, forced colors and 400% zoom. Check that the message wraps.
- Enable reduced motion. The waiting shape pulses in place and known values update immediately.

## Content guidelines

Name the task in the label, for example “Importing contacts”. Translate it even when hidden. Keep the message specific, such as “Imported 40 of 120 records”.

## Integration

Give each bar a unique \`loading__attributes.id\`, especially if several use the same label. Otherwise the label supplies the ID stem. Text changes to the label and message update the accessible name and description through their IDs.

For a known value, set \`aria-valuenow\` on the track and the percentage including its unit in \`--loading-value\` on the fill. The fill, percentage, message and label remain divs for in-place updates. An inline width on the fill wins. Use one sizing method throughout. The custom property holds the current progress on this instance, so update it on the fill itself.

\`\`\`js
const bar = document.getElementById('import');
const track = bar.querySelector('.loading__track');
track.setAttribute('aria-valuemin', '0');
track.setAttribute('aria-valuemax', '100');
track.setAttribute('aria-valuenow', '50');
bar.querySelector('.loading__fill').style.setProperty('--loading-value', '50%');
bar.querySelector('.loading__percentage').textContent = '50%';
bar.querySelector('.loading__message').textContent = 'Imported 60 of 120 records';
bar.querySelector('.loading__label').textContent = 'Importing contacts';
\`\`\`

### Drupal

Use this in \`progress-bar.html.twig\` for batch pages. Replace the component prefix with your theme’s machine name. Pass plain text for the label and message.

\`\`\`twig
{% set attributes = attributes|default(create_attribute()) %}
{% set attributes = attributes.setAttribute('data-drupal-progress', 'true') %}
{{ include('emulsify-ui-kit:loading', {
  loading__attributes: attributes.toArray(),
  loading__style: 'bar',
  loading__show_label: true,
  loading__label: label|default('Loading'|t)|striptags,
  loading__value: percent is defined and percent is not null ? percent + 0 : null,
  loading__show_value: true,
  loading__message: message|default('')|striptags,
}, with_context: false) }}
\`\`\`

For Ajax progress, attach the component’s stylesheet and load \`js/progress.js\` once after \`core/drupal.progress\`. Keep core’s class names so its script can set the inline width and replace the three text fields. The override keeps the track’s ARIA value in sync.

When the theme replaces all progress bars, set \`misc/components/progress.module.css\` to \`false\` under \`libraries-override → core/drupal.progress → css → component\` in the theme’s info file. That stylesheet gives even a 0% fill a minimum width of 3%.

\`\`\`js
/** @file Show Drupal Ajax progress with Loading. */
(function (Drupal) {
  Drupal.theme.progressBar = function (id) {
    const key = Drupal.checkPlain(id);
    const label = Drupal.checkPlain(Drupal.t('Loading'));
    return \`
      <div id="\${key}" class="loading progress" data-loading-style="bar"
           data-loading-size="medium" data-loading-show-label="true" aria-live="polite">
        <div id="\${key}-label" class="loading__label progress__label">\${label}</div>
        <div class="loading__percentage progress__percentage" aria-hidden="true"></div>
        <div class="loading__track progress__track" role="progressbar"
             aria-labelledby="\${key}-label" aria-describedby="\${key}-message">
          <div class="loading__fill progress__bar"></div>
        </div>
        <div id="\${key}-message" class="loading__message progress__description"></div>
      </div>\`;
  };

  const update = Drupal.ProgressBar.prototype.setProgress;
  Drupal.ProgressBar.prototype.setProgress = function (
    percent,
    message,
    label,
  ) {
    const track = (this.element[0] || this.element).querySelector(
      '.loading__track',
    );
    if (track && percent >= 0 && percent <= 100) {
      track.setAttribute('aria-valuemin', '0');
      track.setAttribute('aria-valuemax', '100');
      track.setAttribute('aria-valuenow', String(percent));
    }
    return update.call(this, percent, message, label || Drupal.t('Loading'));
  };
})(Drupal);
\`\`\`

### WordPress

Render the component where a query refreshes its results. Pass a localized label such as \`__('Loading workshops', 'textdomain')\` from the theme. Enqueue the stylesheet only on pages using the indicator.

## Theming

Set \`--loading-value\` on the fill as a percentage. Both skins take ink from the link role. Forced colors use CanvasText for strokes and Highlight for progress. Structure only displays the label and a plain bar for a known value. Loading requires no script to render or animate.

${componentStyling('loading')}

## Changes from 1.x

Loading is new and experimental in 2.0. Existing busy buttons keep their own announcements.
`,
  },
};
