/** @file Documents Byline in Storybook. */
import { componentStyling } from '../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Credit the people who wrote an article, teaser or comment and show when it appeared.

### When to use

- Put a Byline below an article title in Page Title’s \`page_title__description_content\`.
- Use a compact credit with a permalink to identify a comment.

### When not to use

- For a portrait, biography and social links, use [Teaser’s profile preset](?path=/docs/components-teaser--docs).
- For a list of facts about a record, use Detail List.

## Anatomy & composition

Pass \`byline__authors\` in reading order. Each author needs a plain \`name\` and can have a \`url\` and an \`image\` with \`src\` and optional intrinsic \`width\` and \`height\`. Pictures precede the names.

Give \`byline__date\` and \`byline__updated\` a machine-readable \`datetime\` and a formatted \`label\`. The publication date can also have a \`url\`. A date or credit can stand alone. Without either, nothing renders.

## Variants

Use the default size for an article or set \`byline__size\` to \`small\` for a comment or teaser.

## Accessibility

Names identify the authors, so pictures have empty alternatives and no links. The dots between details are decorative. Links work without JavaScript.

### Testing checklist

- Tab through names and the publication date. Follow each link with Enter and check visible focus.
- With a screen reader, listen for each name once, then the dates and details. Pictures and dots stay silent.
- At 400% zoom and 320px wide, check wrapping with long names and a full date.
- Check text, links and focus contrast in light and dark variations.

## Content guidelines

Format both dates in the reader’s language. Calculate reading time on the site and pass short strings such as “8 min read” in \`byline__details\`. Translate \`byline__by_label\`, \`byline__updated_label\`, \`byline__separator_label\` and \`byline__and_label\`. For German, use “Von”, “Aktualisiert”, “,” and “und”.

## Integration

Use plain text in data props. For rendered fields, pass unlinked decorative images in \`byline__pictures_content\`, names and separators without “By” in \`byline__authors_content\`, and the publication date in \`byline__date_content\`. Each slot replaces only its own part. Supply trusted markup or override the corresponding block. Replace \`emulsify-ui-kit\` with your theme’s machine name.

### Drupal

Replace the submitted information in the article node template. Enable author and date display on the content type and user pictures on posts in the theme. In the Compact user view mode, show only the unlinked picture with an empty alternative and no field label. Check for an image before passing the slot because even an empty user can render an article wrapper.

\`\`\`twig
{% if display_submitted %}
  {% set picture = author_picture|default([])|render %}
  {% with { attributes: author_attributes } %}
    {{ include('emulsify-ui-kit:byline', {
      byline__attributes: attributes.toArray(),
      byline__pictures_content: picture|striptags('<img>') matches '/<img[[:space:]>]/i' ? picture : null,
      byline__authors_content: author_name|render,
      byline__date_content: date|render,
      byline__by_label: 'By'|t,
    }, with_context: false) }}
  {% endwith %}
{% endif %}
\`\`\`

For comments, use \`user_picture\` with the same image check, \`author\` for the names and \`created\` for the date. Keep attribute maps plain for \`enforce_prop_schemas: true\`.

### WordPress

In the post loop, prepare a Timber context with the site’s date format and translated prefix.

\`\`\`php
$author_id = (int) get_the_author_meta( 'ID' );
$context['credits'] = [
    'byline__by_label' => __( 'By', 'textdomain' ),
    'byline__authors'  => [ [
        'name' => get_the_author(),
        'url'  => get_author_posts_url( $author_id ),
    ] ],
    'byline__date' => [
        'datetime' => get_the_date( DATE_W3C ),
        'label'    => get_the_date(),
        'url'      => get_permalink(),
    ],
];
\`\`\`

\`\`\`twig
{{ include('emulsify-ui-kit:byline', credits, with_context: false) }}
\`\`\`

## Theming

Air and Classic overlap the pictures. Structure only places them side by side. Dates inherit the surrounding text color.

${componentStyling('byline')}

## Changes from 1.x

Byline is new in 2.0. Replace hand-written credits with plain data or rendered fields.
`,
  },
};
