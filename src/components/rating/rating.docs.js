/** @file Documents Rating in Storybook. */
import { componentStyling } from '../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Show how people rated a book, course or service. A score such as “3.5 out of 5” tells readers what the filled stars mean.

### When to use

- Summarize an average and link the count to the reviews.
- Show the score a reviewer gave alongside their comment.

### When not to use

- To ask for a score, use [Form Input](?path=/docs/components-forms-form-inputs--docs) with \`form_input__type: 'radios'\` and \`form_input__style: 'stars'\`. [Try the star field](?path=/story/components-forms-form-inputs--radio&args=inputType:stars).
- Use [Loading](?path=/docs/components-loading--docs) for progress toward a goal.

## Anatomy & composition

Pass a number in \`rating__value\`. The scale starts at zero and ends at \`rating__max\`, a positive whole number that defaults to 5. Rating limits the value to that range and fills the exact share of the row. A score of 3.5 fills three stars and half of the fourth.

Pass a complete phrase such as “128 reviews” in \`rating__count\`. Set \`rating__url\` to make that phrase a link. Leave both out to show the score alone.

## Variants

Choose \`small\` for compact listings, \`default\` for an individual review or \`large\` for the summary above a set of reviews. The first star appears on the right in right-to-left text.

## Accessibility

The stars are decorative. The score stays in the page as text, even with \`rating__show_label: false\`. Keep the words visible unless space is tight. Structure only and print always show them. The review count is the only possible tab stop. No script is needed.

### Testing checklist

- With a screen reader, listen for the score once, then the count.
- Tab to a linked count, check visible focus and follow the link with Enter.
- Compare two and four stars in grayscale, light and dark themes and forced colors.
- At 400% zoom, check wrapping and the half star in both writing directions.

## Content guidelines

Round the score on the site before passing it. Translate \`@value out of @max\` or pass a finished \`rating__label\` such as “4,5 von 5”. Keep the words and the number in sync. When there are no reviews, say so instead of implying that someone gave a zero.

## Integration

The site collects votes, calculates averages and provides any structured data for search engines. Use the installed theme’s machine name in the include.

### Drupal

Given a numeric average and a positive review count, prepare the values in preprocess. This example uses a decimal comma for a German site.

\`\`\`php
$score = round($average, 1);
$variables['score'] = $score;
$variables['score_label'] = (string) t('@value out of @max', [
  '@value' => number_format($score, 1, ',', ''),
  '@max' => 5,
]);
$variables['review_count'] = (string) \\Drupal::translation()->formatPlural(
  $count, '1 review', '@count reviews'
);
\`\`\`

\`\`\`twig
{{ include('emulsify-ui-kit:rating', {
  rating__value: score,
  rating__label: score_label,
  rating__count: review_count,
  rating__url: '#reviews',
  rating__attributes: attributes.toArray(),
}, with_context: false) }}
\`\`\`

For an SDC render array, pass a plain map in \`#props['rating__attributes']\`. Rating supports themes with \`enforce_prop_schemas: true\`.

### WordPress

Prepare a numeric score and a localized count with \`_n()\` in PHP. For a translated decimal separator, pass a finished label using \`number_format_i18n()\`.

\`\`\`twig
{% include 'emulsify-ui-kit:rating' with {
  rating__value: score,
  rating__label: __('@value out of @max', 'textdomain'),
  rating__count: review_count,
  rating__url: '#reviews',
} only %}
\`\`\`

## Theming

Set \`--rating-inline-size-star\` to the width of one star. Filled stars use \`--rating-color-star\` (highlight) and outlines use \`--rating-color-star-empty\` (border). Keep each distinct from the background. Forced colors uses the system text color for both shapes.

${componentStyling('rating')}

## Changes from 1.x

Rating is new in 2.0.
`,
  },
};
