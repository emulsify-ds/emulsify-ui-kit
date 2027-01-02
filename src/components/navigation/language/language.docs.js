/**
 * @file Documents Language Navigation in Storybook.
 */

import { componentStyling } from '../../../util/component-docs.js';

export default {
  description: {
    component: `
## Overview

Language Navigation links to versions of the current page in other languages.

### When to use

- Offer available translations of the current page.
- Place language choices in Header or Footer so readers can find them consistently.

### When not to use

- Use Main Navigation for links to other pages.
- Leave out the switcher when the page has no translations to offer.

## Anatomy & composition

Base Navigation renders the named landmark and list. Supply each language as \`{ title, url, langcode, current }\` in \`language__items\`. Each item pairs its endonym with a badge from the primary language code. A circled check and a filled background mark the current language.

## Variants

- **List** shows all languages as wrapping pills and marks the current one. It is the default.
- **Toggle** links directly to the other language when exactly two entries are supplied and one is current. Other sets use List.
- **Dropdown** opens a panel directly below its disclosure button. The button shows a globe, the current language name, and a chevron that turns when the list opens. Supply \`language__toggle_label\` to change the text. If no language is current, the button uses the landmark name.

## Accessibility

Each translation link carries \`lang\` and \`hreflang\`. The current language is a span with \`lang\` and \`aria-current="true"\`. The endonym remains the accessible label. The decorative badges are hidden from assistive technology. Use \`language__label\` to name the landmark and a distinct, stable \`language__id\` for each dropdown on the page.

Tab reaches the disclosure button and the visible links. Open with Enter or Space. Escape closes the dropdown and returns focus to the button. An outside press or focus moving out of the landmark also closes it. In Header, opening the dropdown dismisses an open Main submenu or Search panel. Without JavaScript the language list stays visible in the page flow.

### Testing checklist

- Tab through each display. Use Enter or Space to open the dropdown and Escape to close it.
- With a screen reader, check the landmark name, each language name and the current language.
- Disable JavaScript and check that every available translation is still reachable.
- Check reflow, focus and contrast at 320 CSS pixels and 400% zoom in light, dark and forced colors.

## Content guidelines

Give each language its own name, such as Español or Tiếng Việt. Use a valid language tag such as \`es\` or \`vi\`. Include the region in the endonym when offering multiple regional versions of the same language. Link to the matching translation and omit languages without one.

## Integration

Pass a plain array of language items from the integration. Set \`current\` on the active language. Translate fixed labels in the template or caller.

To place the switcher in Header, pass both primary navigation and the language landmark through \`header__navigation_content\`. Header moves the composed content into its compact drawer.

\`\`\`twig
{% set header_navigation %}
  {{ include('emulsify-ui-kit:main', {
    main__id: 'header-primary',
    main__items: primary_items,
  }, with_context: false) }}
  {{ include('emulsify-ui-kit:language', {
    language__id: 'header-languages',
    language__items: language_items,
    language__display: 'dropdown',
    language__label: languages_label,
  }, with_context: false) }}
{% endset %}
{{ include('emulsify-ui-kit:header', {
  header__navigation_content: header_navigation,
}, with_context: false) }}
\`\`\`

For Footer, pass the switcher through \`footer__suffix_content\`. Set a distinct landmark name and ID if Header and Footer both include it.

\`\`\`twig
{% set footer_languages %}
  {{ include('emulsify-ui-kit:language', {
    language__id: 'footer-languages',
    language__items: language_items,
    language__label: footer_languages_label,
  }, with_context: false) }}
{% endset %}
{{ include('emulsify-ui-kit:footer', {
  footer__menus: footer_menus,
  footer__suffix_content: footer_languages,
}, with_context: false) }}
\`\`\`

### Drupal

Enable core’s Language module and place its Language switcher block. Map the block’s links in theme preprocess. Preserve query and language options during URL generation. Render the metadata carrier so the switcher’s attachments and cacheability, including cacheability from URL generation, bubble into the block. [Drupal Language switcher block](https://api.drupal.org/api/drupal/core!modules!language!src!Plugin!Block!LanguageBlock.php/function/LanguageBlock::build/11.x)

\`\`\`php
function my_theme_preprocess_block(array &$variables): void {
  $switcher = $variables['content'];
  if ($variables['base_plugin_id'] !== 'language_block' || empty($switcher['#links'])) {
    return;
  }

  $current = \\Drupal::languageManager()
    ->getCurrentLanguage($variables['derivative_plugin_id'])->getId();
  $cacheability = \\Drupal\\Core\\Render\\BubbleableMetadata::createFromRenderArray($switcher);
  $items = [];
  foreach ($switcher['#links'] as $code => $link) {
    if (!(($link['url'] ?? NULL) instanceof \\Drupal\\Core\\Url)) {
      continue;
    }
    $url = clone $link['url'];
    $langcode = isset($link['language']) ? $link['language']->getId() : (string) $code;
    $url->mergeOptions(array_intersect_key($link, array_flip(['language', 'query', 'fragment'])));
    $generated = $url->toString(TRUE);
    $cacheability = $cacheability->merge($generated);
    $items[] = [
      'title' => (string) $link['title'],
      'url' => $generated->getGeneratedUrl(),
      'langcode' => $langcode,
      'current' => $langcode === $current,
    ];
  }

  if ($items) {
    $variables['language_items'] = $items;
    $variables['language_label'] = (string) t('Languages');
    $variables['language_metadata'] = ['#markup' => ''];
    $cacheability->applyTo($variables['language_metadata']);
  }
}
\`\`\`

In \`block--language-block.html.twig\`, keep the block attributes, title, and contextual links together on the block wrapper. Give the nested navigation its own attributes so the block and the landmark have distinct IDs.

\`\`\`twig
<div{{ attributes }}>
  {{ title_prefix }}
  {% if label %}
    <h2{{ title_attributes }}>{{ label }}</h2>
  {% endif %}
  {{ title_suffix }}
  {% if language_items is defined %}
    {{ language_metadata }}
    {% with { attributes: create_attribute() } %}
      {{ include('my_theme:language', {
        language__attributes: attributes.toArray(),
        language__items: language_items,
        language__label: language_label,
      }, with_context: false) }}
    {% endwith %}
  {% else %}
    {{ content }}
  {% endif %}
</div>
\`\`\`

### WordPress

Build the list on the front end after WordPress resolves the current page. With Polylang, request raw output and skip languages without translations. Use the installed language’s name and locale. With WPML, use the corresponding alternate URL returned by the filter. [Polylang function reference](https://polylang.pro/documentation/support/developers/function-reference/#pll_the_languages) · [WPML active languages filter](https://wpml.org/wpml-hook/wpml_active_languages/)

\`\`\`php
$context['language_items'] = [];
if (function_exists('pll_the_languages')) {
  $languages = pll_the_languages(['raw' => true, 'hide_if_no_translation' => true]);
  foreach ($languages as $language) {
    $context['language_items'][] = [
      'title' => (string) $language['name'],
      'url' => (string) $language['url'],
      'langcode' => str_replace('_', '-', $language['locale']),
      'current' => (bool) ($language['is_current'] ?? $language['current_lang'] ?? false),
    ];
  }
} else {
  $languages = apply_filters('wpml_active_languages', null, ['skip_missing' => 1]) ?? [];
  foreach ($languages as $language) {
    $context['language_items'][] = [
      'title' => (string) $language['native_name'],
      'url' => (string) $language['url'],
      'langcode' => (string) $language['language_code'],
      'current' => (bool) $language['active'],
    ];
  }
}
$context['languages_label'] = __('Languages', 'textdomain');
\`\`\`

Render the data with the component include above. If using Dropdown, load the built Base Navigation and CTA behaviors after the behavior shim. [Load component behaviors in WordPress](https://github.com/emulsify-ds/emulsify-ui-kit#load-component-behaviors-outside-drupal)

## Theming

Language Navigation inherits the surrounding colorway. The dropdown panel matches the button’s width and uses the layer roles for its raised surface. Leave space under the trigger for the panel, and keep it clear of ancestors that clip overflow.

The dropdown fades in and out. Air scales it from the top edge and Classic slides it 4px. With reduced motion only the fade runs.

Structure keeps the link targets, the dropdown layout, and the check mark for the current language.

${componentStyling('language')}

## Changes from 1.x

New in 2.0.
`,
  },
};
