/**
 * @file Documents Teaser in Storybook.
 */

import { componentStyling } from '../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Use a teaser to preview a single destination. Use Grid to lay out a collection of these previews.

Use Link Group when you need a flat list of CTA links with an optional navigation landmark.
Use Media Box when a heading and introduction should sit above an image, video, or composed media.

### When to use

- Preview a linked event, article, or service with a heading and short summary.
- Repeat the same preview structure for a collection of related destinations.
- Add details such as a date or location when they help readers choose which destination to open.

### When not to use

- Use Link Group for several destinations that only need descriptive links.
- Use Media Box to present an image or video for people to view on the page.
- Use Text with Media for a section whose main content is formatted copy alongside media.

### Choose between Teaser, Media Box and Text with Media

| Need | Component |
| --- | --- |
| Preview a destination with a heading and short summary. | Teaser |
| Present media below an introduction in its own section. | [Media Box](./?path=/docs/components-media-box--docs) |
| Place formatted copy beside or around an image or video. | [Text with Media](./?path=/docs/components-text-with-media--docs) |

## Anatomy & composition

The teaser contains optional media, an overline, a heading, an event date, a subheading, a short summary, metadata, and optional actions. The actions group holds any CTA labels, download link, and contact links in that order. Compose the teaser inside a grid column or layout wrapper. Supply rendered, unlinked media and rendered summaries with their own formatting in the respective slots.

## Variants

Every style works with both layouts. Stacked puts media above the copy. Inline puts media beside the copy when the teaser has at least 40 rem of room. Below that width, it stacks to keep the copy readable. Teasers without media use a single column in either layout. Image shapes are landscape, portrait, square, and circle.

| Style | Treatment |
| --- | --- |
| Minimal | An editorial layout with a kicker rule before the overline. Inline previews and Result teasers have a divider below the copy. |
| Framed | A square gallery frame with an inset hairline. Landscape and square images reach the hairline. Portrait and circle images sit inside the mat. |
| Card | One raised tile with flush media and a divided action area at the bottom. A circle sits on a banner with an inverse surface and a glow. |
| Postcard | An inverse surface with a diagonal where a plain photo meets the copy. Circle and text-only teasers use a glow. |
| Spotlight | A raised copy panel with a top accent and a glow. It overlaps a plain photo, while a circle portrait rests over the panel's top edge. |

Use \`teaser__preset\` to set content and layout defaults. Choose any treatment with \`teaser__style\`.

Set \`teaser__pointer_light\` to \`true\` to let Air light the card under a fine pointer. The default is off. Teaser ignores this option unless Navigation stretches a valid heading link across the card. Try **Teaser Example → Navigation**, **Teaser Style → Card** and **Pointer Light**. Switch **Brand Gradient** between None and Option 1 to compare backgrounds.

In Storybook, find Event, News Post, Profile, Resource, Search Result, and On backgrounds under **Components → Teaser → Examples**. Use the colorway and variation controls to see each example in its own palette. [On backgrounds](./?path=/story/components-teaser-examples--on-backgrounds)

| Preset | When to use it |
| --- | --- |
| Event | Preview an event with a date below its heading. Supply \`teaser__date.datetime\` and a full \`teaser__date.label\`. Use metadata for the time and place. |
| Publication | Preview a report or book. The cover defaults to portrait. Use \`teaser__file\` for a separate download link. |
| Navigation | Link a short card to a single destination. Its heading gets an arrow and its entire surface follows the link. |
| Profile | Introduce a person with a circular portrait, their role in \`teaser__subheading\`, and contact actions in \`teaser__links\`. |
| Result | Show a search result with a heading, display address, excerpt, and type or date. Media stays hidden by default. |

## Accessibility

A linked heading adds one tab stop. Each independent download or contact link adds another stop after the heading, in source order. Use \`teaser__file\` and \`teaser__links\` for those actions. Keep other controls out of the media and summary slots. Choose a heading level that follows the page outline and wording that makes sense on its own. Give informative images meaningful alternative text and mark decorative images with empty alt text.

Navigation has only the heading link. Its clickable area fills the card and the focus ring surrounds the card. Navigation omits independent actions, uses the image props for media, and displays summary text as plain text. Visible CTA cues describe the heading’s destination and stay outside the tab order. Links work with Enter and without JavaScript.

Heading links use the heading's type and placement to identify the destination. Hover and focus use the link color, and keyboard focus keeps the kit's visible outline. Download and contact links keep their underlines.

The Event date is visible text in a \`<time>\` element and is read as shown. Metadata icons are decorative.

### Testing checklist

- Tab through a collection. Check for one stop at each linked heading and one more for each independent action.
- Tab to a Navigation card and verify the focus ring surrounds it. Click its padding or summary and confirm the heading destination opens.
- With a screen reader, check the full event date, the download name and file details, and contact links that include the person’s name.
- At 400% zoom, verify that the copy reflows and stays readable.
- Check text contrast across the glow and on Postcard's inverse surface in light and dark variations.
- With forced colors, check the outline around each raised surface. With reduced motion, hover over a Navigation teaser and verify that it stays in place.

## Content guidelines

Name the destination in the heading and use the summary to explain what someone will find there. Supply metadata as label and value pairs. Up to two optional CTA labels can reinforce the heading destination visually.

- Keep a Navigation summary short.
- For an Event, provide an ISO \`datetime\` and a full date \`label\` in the reader's locale and event time zone. If the label is omitted, the date displays the \`datetime\` value. Put time and place in metadata.
- Keep the subject of a Postcard image away from the diagonal cut. Leave room along the bottom of a stacked Spotlight image or its inner edge in the inline layout for the raised panel. Publication covers, captioned or credited figures, and media slots keep their full edges.
- For a Publication, give the report a descriptive heading and supply the file's type and formatted size. A download name can read “Download Annual report (PDF, 2.3 MB)”. Translate \`teaser__download_label\` when needed.
- For a Profile, use clear contact text such as “Email” or “Call”. Teaser appends the person’s name when computing the link name.
- For a Result, display the destination address as text with \`teaser__display_url\`. Use \`<mark>\` around matched terms in the summary slot.

## Integration

Pass slot variables by name when including this component (\`teaser__media_content\`, \`teaser__summary_content\`). Drupal themes with \`enforce_prop_schemas: true\` can use these slots.

### Drupal

In a Drupal template, pass the CMS attributes as \`teaser__attributes: attributes.toArray()\` and isolate the component's context.

Include \`'emulsify-ui-kit:teaser'\` with an isolated Twig context. Pass the heading and destination as \`teaser__heading\` and \`teaser__url\`. The first CTA item's URL can supply the destination when the prop is empty. Each label inherits that destination when its URL is omitted. Labels with a different URL are omitted. Rendered CTA labels are presentational and stay out of the tab order.

Set \`teaser__image.src\` and \`teaser__image.alt\` for an image, or pass a rendered, unlinked media field to \`teaser__media_content\`. Set \`teaser__id\` to a unique, stable value if the wrapper needs an anchor.

In a node teaser template, use the node title, the prepared URL, and the rendered Body field. Configure the teaser view mode to render a short summary without links or controls. Keep the title prefix and suffix inside the teaser so Drupal's contextual links attach to its outer element. Render the rest of \`content\` once so its cache metadata bubbles.

\`\`\`twig
{% set rendered = content|without('body')|render %}
{% set summary %}{{ title_prefix }}{{ title_suffix }}{{ content.body }}{% endset %}
{{ include('emulsify-ui-kit:teaser', {
  teaser__attributes: attributes.toArray(),
  teaser__heading: node.label(),
  teaser__url: url,
  teaser__summary_content: summary,
}, with_context: false) }}
\`\`\`

In preprocess, read the start date from a core datetime or daterange field, or a Smart Date field. Use the date formatter service to format one full label in the content language and event time zone. Pass the ISO value as \`teaser__date.datetime\` and the formatted string as \`teaser__date.label\`.

For a publication, resolve the file entity's public URL and cast \`ByteSizeMarkup::create($file->getSize(), $langcode)\` to a string for \`teaser__file.size\`. The older \`format_size()\` helper was removed in Drupal 11. Pass the translated download label as a string in \`teaser__download_label\`. [Drupal change record](https://www.drupal.org/node/2999981)

### WordPress

Map a queried post to its title, permalink, featured image, and processed summary.

\`\`\`twig
{{ include('emulsify-ui-kit:teaser', {
  teaser__heading: post.title,
  teaser__url: post.link,
  teaser__image: {
    src: post.thumbnail.src,
    alt: post.thumbnail.alt,
  },
  teaser__summary_content: post.excerpt|striptags,
}, with_context: false) }}
\`\`\`

Format an event timestamp in PHP with \`wp_date()\` in the event's time zone. Use an ISO format such as \`DATE_ATOM\` for \`teaser__date.datetime\` and the site's date format for one full \`teaser__date.label\`. Use \`size_format($bytes, 1)\` for a publication's file size. Translate the download label in PHP and pass it with the file URL, type, and size. [Date formatting](https://developer.wordpress.org/reference/functions/wp_date/) · [File size formatting](https://developer.wordpress.org/reference/functions/size_format/)

## Theming

Minimal inherits the containing surface. Framed paints the colorway's background inside the frame. Card raises the whole teaser one layer, and Spotlight raises the copy panel. Postcard uses the colorway's inverse roles while its outer focus ring uses the surrounding colorway's focus color.

Air and Classic ease the heading link’s color on hover and keyboard focus. With reduced motion the color changes immediately and the arrow stays still.

Without the skin, Teaser keeps its responsive media and copy layout, stretched links, minimum targets, and visible focus treatment. A \`0.5em\` gap separates each metadata label from its value on the same line.

Air draws Framed, Card, and Spotlight with regular glass and Postcard with inverse glass. A stretched Spotlight uses an opaque tint when CSS Anchor Positioning is unavailable. The Profile strip and text-only Postcard use the highlight role for their glow.

Set \`--teaser-glow\` to customize the decorative gradient or set it to \`none\` to remove it. Classic takes the glow color from the primary role. Check contrast across the gradient when changing it. Use \`--teaser-accent-color\` for Spotlight's accent above the copy. Customize surfaces and edges with \`--teaser-background\`, \`--teaser-border-color\`, and \`--teaser-radius\`. Use \`--teaser-color\` for text color and \`--teaser-box-shadow\` and \`--teaser-box-shadow-hover\` for the Card and Spotlight shadows. Teaser uses the \`--teaser-padding\` and \`--teaser-gap\` structure hooks to align and overlap media with copy.

${componentStyling('teaser')}

## Changes from 1.x

Replace the card component with a teaser using \`teaser__style: card\`. Move the heading, subheading, body, and image to the matching teaser fields. Use the former card link URL as \`teaser__url\` to link its heading.
`,
  },
};
