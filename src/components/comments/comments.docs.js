/**
 * @file Documents Comments in Storybook.
 */

import { componentStyling } from '../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Use Comments below an article when readers can respond to it or to each other. The site decides who can read, post, reply or moderate. The component displays the discussion and makes room for the site’s form.

### When to use

- Show a thread with reply links, publication dates and a count.
- Keep a moderated discussion readable after it closes.

### When not to use

- For the author and date alone, use [Byline](?path=/docs/components-byline--docs).
- For a private message to the site owner, use [Forms](?path=/docs/components-forms-kitchen-sink-form--docs).

## Anatomy & composition

Set \`comments__heading\` and its level (2–6). Pass \`comments__count\` as a complete translated phrase, including replies. The site knows the total across pages.

Pass \`comments__items\` as an array of plain objects in reading order. Use the same keys at every depth.

| Key | What to supply |
| --- | --- |
| \`id\` | A stable, page-unique anchor such as \`comment-12\`, without the hash. |
| \`author\` | A [Byline](?path=/docs/components-byline--docs) author with a plain \`name\` and optional \`url\` and \`image\`. Use a site-provided picture with \`src\`, \`width\` and \`height\`. |
| \`date\` | A Byline date with \`datetime\`, a formatted \`label\` and an optional permalink in \`url\`. |
| \`content\` | Rich text, formatted like Text. Pass a render array or sanitized markup marked safe. Plain strings are escaped. |
| \`reply_url\` and \`reply_attributes\` | The permitted reply destination and a plain map of trusted attributes. Omit the URL to omit the link. |
| \`badge\` and \`notice\` | Optional plain text identifying a role or explaining the moderation state. |
| \`items\` | Replies to this comment. Nest them under their parent even when the thread is deep. |

For an already rendered thread, use \`comments__items_content\` in place of the data. Pass page navigation in \`comments__pager_content\` and the complete form in \`comments__form_content\`. These slots are not formatted. Style the fields through the site’s Forms templates.

## Variants

- With no entries, \`comments__empty\` invites a first comment.
- A message in \`comments__closed\` replaces the form and suppresses reply links in the data. For rendered threads the site controls the available actions.
- Use \`notice\` to tell the author what happens next while their comment awaits approval.
- Set \`comments__form_heading\` to an empty string when the form has its own heading.

## Accessibility

Each comment is an article named for its author. Translate \`comments__by_label\`, \`comments__comment_label\`, \`comments__reply_label\` and \`comments__reply_to_label\`. Keep \`@name\` in both name patterns. Include the visible Reply text in the accessible name. Provide a translated name for anonymous authors too.

A permalink marks the linked article. The discussion works without JavaScript. A site may enhance Reply to move the form, focus its first field and restore it on cancellation.

### Testing checklist

- Listen for the author, date, comment and named reply link. Follow the next reply back to its parent.
- Tab to a permalink and press Enter. Check that the marked comment clears the sticky header.
- At 320px and 400% zoom, follow a five-level thread and type into the form without scrolling sideways.
- Check focus indicators, moderation notices and the marked article in light, dark and forced colors.
- Submit a reply with and without JavaScript. Check validation and permissions while signed out.

## Content guidelines

Use short role badges such as “Organizer”. Explain when a comment will become public. Only send unpublished text to people who can read it.

## Integration

Use the installed theme’s machine name in component IDs. Keep moderation, spam protection, validation, threading and permissions in the CMS. For Drupal SDC render arrays, put a plain attribute map in \`#props['comments__attributes']\`. The examples support \`enforce_prop_schemas: true\`.

### Drupal

In \`field--comment.html.twig\`, pass the rendered thread, pager and complete Form API form to their slots. Status 1 means the field is closed. Keep the form intact so Drupal can validate it, and use [Forms](?path=/docs/components-forms-kitchen-sink-form--docs) in your form templates.

\`\`\`twig
{{ include('emulsify-ui-kit:comments', {
  comments__attributes: attributes.toArray(),
  comments__heading: label_hidden ? 'Comments'|t : label,
  comments__empty: 'No comments yet.'|t,
  comments__closed: element['#items'].status == 1 ? 'Comments are closed.'|t : null,
  comments__form_heading: 'Leave a comment'|t,
  comments__items_content: comments|without('pager')|render,
  comments__pager_content: comments.pager|default([])|render,
  comments__form_content: comment_form|render,
}, with_context: false) }}
\`\`\`

In \`comment.html.twig\`, include the item partial. Attach the Comments library here because Drupal also shows the parent comment on its own reply page. Use your theme’s machine name in the library ID. Drupal supplies the comment ID, the new-comment timestamp and the parent context. Core groups replies in an \`indented\` div after their parent. Configure the Compact user display for an unlinked decorative picture. An empty picture wrapper leaves no gap.

\`\`\`twig
{{ attach_library('core/components.emulsify-ui-kit--comments') }}
{% set picture = user_picture|default([])|render %}
{% set mark %}
  <mark class="hidden" data-comment-timestamp="{{ new_indicator_timestamp }}"></mark>
{% endset %}
{% set body %}
  <div{{ content_attributes }}>
    {{ title_prefix }}
    {% if title %}<h3{{ title_attributes }}>{{ title }}</h3>{% endif %}
    {{ title_suffix }}
    {{ content|without('links') }}
  </div>
{% endset %}
{% set links %}{{ permalink }}{{ content.links }}{% endset %}
{{ include('@components/comments/_comment.twig', {
  comments__item: {
    id: attributes.id,
    author: { name: comment.getAuthorName() },
    content: body,
    notice: status == 'unpublished' ? 'Awaiting moderation'|t : null,
  },
  comments__item__attributes: attributes.addClass('js-comment').toArray(),
  comments__item__pictures_content: picture|striptags('<img>') matches '/<img[[:space:]>]/i' ? picture : null,
  comments__item__authors_content: author,
  comments__item__date_content: created,
  comments__item__parent_content: parent|striptags,
  comments__item__mark_content: mark,
  comments__item__links_content: links,
  comments__by_label: 'By'|t,
  comments__comment_label: 'Comment by @name'|t,
}, with_context: false) }}
\`\`\`

Drupal builds action links separately according to permissions. In \`my_theme.theme\`, name the Reply link for the author when Drupal provides one. Replace \`my_theme\` with your theme’s machine name.

\`\`\`php
function my_theme_preprocess_links__comment(array &$variables): void {
  $url = $variables['links']['comment-reply']['link']['#url'] ?? NULL;
  if (!$url?->isRouted() || $url->getRouteName() !== 'comment.reply') {
    return;
  }
  $pid = $url->getRouteParameters()['pid'] ?? NULL;
  if ($pid && ($comment = \\Drupal\\comment\\Entity\\Comment::load($pid))) {
    $variables['links']['comment-reply']['link']['#options']['attributes']['aria-label'] =
      t('Reply to @name', ['@name' => $comment->getAuthorName()]);
  }
}
\`\`\`

### WordPress

Enable threaded comments in Settings → Discussion. In the child theme’s \`single-post.php\`, add this after \`$context = Timber\\Timber::context();\` and before rendering the post with Timber 2. Keep the parent’s password check. This example displays the whole thread without pagination.

\`\`\`php
function theme_comment_items( iterable $thread ): array {
    $items = [];
    foreach ( $thread as $comment ) {
        $id = $comment->ID;
        $item = [
            'id' => 'comment-' . $id,
            'author' => [ 'name' => get_comment_author( $id ) ],
            'date' => [
                'datetime' => get_comment_date( DATE_W3C, $id ),
                'label' => get_comment_date( '', $id ),
                'url' => get_comment_link( $id ),
            ],
            'content' => new \\Twig\\Markup( wp_kses_post( $comment->content() ), 'UTF-8' ),
            'items' => theme_comment_items( $comment->children() ),
        ];
        if ( ! $comment->approved() ) {
            $item['notice'] = __( 'Awaiting moderation', 'textdomain' );
        } elseif ( get_option( 'thread_comments' ) ) {
            $link = get_comment_reply_link( [
                'depth' => 1 + $comment->depth(),
                'max_depth' => get_option( 'thread_comments_depth' ),
            ], $id );
            $tag = new WP_HTML_Tag_Processor( (string) $link );
            if ( $tag->next_tag( [ 'tag_name' => 'A', 'class_name' => 'comment-reply-link' ] ) ) {
                $item['reply_url'] = $tag->get_attribute( 'href' );
                $attrs = [ 'class' => iterator_to_array( $tag->class_list() ) ];
                foreach ( [ 'rel', ...$tag->get_attribute_names_with_prefix( 'data-' ) ] as $key ) {
                    $attrs[ $key ] = $tag->get_attribute( $key );
                }
                $item['reply_attributes'] = $attrs;
            }
        }
        $items[] = $item;
    }
    return $items;
}

$article = $context['post'];
if ( ! post_password_required( $article->ID ) ) {
    $open = comments_open( $article->ID );
    if ( $open && get_option( 'thread_comments' ) ) {
        wp_enqueue_script( 'comment-reply' );
    }
    $context['discussion'] = [
        'comments__items' => theme_comment_items( $article->comments() ),
        'comments__heading' => __( 'Comments', 'textdomain' ),
        'comments__empty' => __( 'No comments yet.', 'textdomain' ),
        'comments__closed' => $open ? null : __( 'Comments are closed.', 'textdomain' ),
        'comments__form_heading' => '',
        'comments__by_label' => __( 'By', 'textdomain' ),
        'comments__reply_label' => __( 'Reply', 'textdomain' ),
        'comments__reply_to_label' => __( 'Reply to @name', 'textdomain' ),
        'comments__comment_label' => __( 'Comment by @name', 'textdomain' ),
    ];
}
\`\`\`

In \`templates/single-post.twig\`, after the article, capture the complete form. Keep WordPress’s heading and Cancel reply link. Give the heading the kit’s class so it stays readable in dark mode.

\`\`\`twig
{% if discussion is defined %}
  {% set form %}
    {{ function('comment_form', {
      title_reply_before: '<h3 id="reply-title" class="comment-reply-title heading" data-heading-style="h4">',
      cancel_reply_before: '<small> ',
    }) }}
  {% endset %}
  {{ include('emulsify-ui-kit:comments', discussion|merge({
    comments__form_content: form,
  }), with_context: false) }}
{% endif %}
\`\`\`

Core’s \`comment-reply\` moves \`#respond\` after the article named by \`data-belowelement\`. Keep \`comment-<id>\`, the \`comment-reply-link\` class, the URL and the \`data-*\` attributes returned by \`get_comment_reply_link()\`. Only mark the filtered, sanitized comment body as safe.

With Structure only, the WordPress 2.1 parent can leave black headings on a dark canvas. In the child theme, set the page and heading colors together after the global styles in \`emulsify.platform\`.

\`\`\`css
body { background-color: Canvas; color: CanvasText; }
h1, h2, h3, h4, h5, h6 { color: CanvasText; }
\`\`\`

## Theming

Replies indent by the smaller of 32px and 6% of the container width. Further replies keep their place in the thread after three indents. Air and Classic add a line alongside replies. Structure only keeps the offset, link targets and room for native form fields. Set \`--comments-scroll-margin-block-start\` to clear your sticky header. The default is 8rem.

${componentStyling('comments')}

## Changes from 1.x

Comments is new and experimental in 2.0.
`,
  },
};
