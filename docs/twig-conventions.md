# Twig conventions

- Use Twig 3 core filters, functions, and tags, plus `bem()` and `add_attributes()`. Keep CMS filters, functions, object methods, render-array keys, and CMS terminology out of component Twig, including comments.
- Pass plain maps, lists, and scalar values from the integration. [Wiring](#wiring) covers caller attributes and [the markup contract](prop-contracts.md#markup-props) covers rendered inputs. Pass links as URL strings and text. A navigation item with an empty URL can render unlinked text. An Action Menu item or a rich Tooltip action with text and no URL renders a button.
- Import `@base/_url.twig` to check each `href` or `src` the template sets. Pass the schemes that field accepts to `is_safe()`. The macro returns a marker. Keep the original URL when it passes, use `null` when it fails, and let `add_attributes()` escape it. Integrations supply safe values in caller-owned attribute maps and URL candidate lists.
- Give translatable UI strings `<block>__<thing>_label` props or `<block>__<thing>_text` for visible copy. Repeat the English default in the schema and in Twig's `default` filter. Forward labels into partials from their parent. Translate labels before passing them to the component.
- Prefix props with the block name in `snake_case`.
- A main template reads its declared props and slots, local variables, macro arguments, and Twig's special variables `loop`, `_self`, and `_context`. Map CMS variables to the declared inputs in the integrating template.
- Express variants with data attributes and keep the markup structure consistent across variants.
- Derive IDs from a stable prop. Avoid `random()`.
- Include a component's main template as `'emulsify-ui-kit:<name>'`. Take the name from the component's schema basename, for example `'emulsify-ui-kit:main'` for `navigation/main`. The [CLI](../README.md#use-the-emulsify-cli) (2.6.0 or later at release) rewrites quoted IDs to the installed project's machine name.
- Keep `@layout/…` paths for layout primitives, `@components/…` paths for partials, and their existing paths for Storybook-only templates. Keep `with_context: false` on include calls and `only` on include tags.
- Name slots `<block>__<thing>_content` and keep their names distinct from props. A component's main template defines blocks for its declared slots. Each slot block prints its own slot variable and can supply fallback markup. Capture child content with `set` and pass it to `include()` as a named slot variable. Integrators and Storybook templates can also override a slot block with `embed`.

## Wiring

In a Drupal template, convert the caller's Attribute to a plain map.

Pass Drupal fields as described in [the markup contract](prop-contracts.md#markup-props) so their formatters, text filters, and field access checks run. Map stored values to plain props when their types match the schema and the field is available to the viewer. When mapping stored values, render the fields once so their cache metadata and attachments bubble. Exclude any fields you pass directly for rendering.

```twig
{% set rendered = content|without('field_body')|render %}
{{ include('emulsify-ui-kit:offcanvas', {
  offcanvas__attributes: attributes.toArray(),
  offcanvas__heading: content.field_heading.0 is defined ? node.field_heading.value : null,
  offcanvas__content: content.field_body,
  offcanvas__close_label: 'Close'|t,
}, with_context: false) }}
```

The example shows a source ID. In a theme that the CLI has installed, use its component ID, such as `'my_theme:offcanvas'`. For a PHP component render array (`#type` set to `component`), pass a plain array in the prefixed prop under `#props`, using `$attributes->toArray()`. Empty maps pass SDC prop validation. Convert Drupal Url objects to strings at the integration boundary too, including inside nested data. When the component replaces an entity wrapper, keep the `title_suffix` contextual-links placeholder inside that component's `contextual-region`. Verify the actual attachment, contextual links, and Layout Builder markup in Drupal.

In WordPress, prepare plain data in PHP and pass it to Timber. For example, set `$context['close_label'] = __( 'Close', 'my-theme' );`. Use the installed project's machine name when wiring the source ID example in your theme.

```twig
{% include 'emulsify-ui-kit:offcanvas' with {
  offcanvas__attributes: { id: 'filters-drawer-wrapper' },
  offcanvas__heading: drawer_heading,
  offcanvas__close_label: close_label,
} only %}
```

## Composing Tabs and Accordion

Use one partial per item. Keep the parent ID stable and unique on the page. Give each item a stable ID unique in that set.

| Parent slot | Partial | Body block | Item fields |
| --- | --- | --- | --- |
| `tabs__panels_content` | [`@components/tabs/_tabs-panel.twig`](../src/components/tabs/_tabs-panel.twig) | `tabs__panel__body_content` | `tabs__panel__id`, `tabs__panel__label`, `tabs__panel__heading_level`, `tabs__panel__selected` |
| `accordion__items_content` | [`@components/accordion/_accordion-item.twig`](../src/components/accordion/_accordion-item.twig) | `accordion__item__body_content` | `accordion__item__id`, `accordion__item__heading`, `accordion__item__heading_level` |

Pass the same `tabs__id` or `accordion__id` to parent and partial. Forward the parent’s base class if you customize it. Each body block falls back to the partial’s unformatted content prop, `tabs__panel__content` or `accordion__item__content`.

For Tabs, keep the panels in `tabs__items` order. The schema requires `content` even when a block supplies the body. Select the item matching `tabs__active`, falling back to the first for an absent or unknown ID. Set the panel heading level one below the set heading (up to 6), or use the set’s level if it has no visible heading.

In PHP Twig, an integrating template can embed both levels directly.

```twig
{% set items = [
  { id: 'hours', label: 'Hours', content: '' },
  { id: 'access', label: 'Access', content: '' },
] %}
{% embed 'emulsify-ui-kit:tabs' with {
  tabs__id: 'library',
  tabs__label: 'Visiting the library',
  tabs__items: items,
  tabs__active: 'access',
} only %}
  {% block tabs__panels_content %}
    {% for item in tabs__items %}
      {% embed '@components/tabs/_tabs-panel.twig' with {
        tabs__id: tabs__id,
        tabs__panel__id: item.id,
        tabs__panel__label: item.label,
        tabs__panel__heading_level: 2,
        tabs__panel__selected: item.id == tabs__active,
      } only %}
        {% block tabs__panel__body_content %}
          {{ include('emulsify-ui-kit:text', {
            text__content: tabs__panel__id == 'hours' ? 'Open daily at 9.' : 'Use the north ramp.',
            text__width: 'full',
            text__spacing: 'none',
          }, with_context: false) }}
        {% endblock %}
      {% endembed %}
    {% endfor %}
  {% endblock %}
{% endembed %}
```

In Twig.js, capture the loop with `{% set panels %}` before rendering Tabs and pass it as `tabs__panels_content: panels`. This keeps block overrides at one level. See the [Tabs preview](../src/storybook/examples/components/_tabs-with-components.twig).

For Drupal Paragraphs, render the children in the parent slot with the parent ID. In the child template, embed the partial using the same item ID and print the formatted body field inside its body block. See the parent and child templates in [Tabs](../src/components/tabs/tabs.docs.js) and [Accordion](../src/components/accordion/accordion.docs.js).

## Root

Default the component's `<block>__attributes` prop to `[]`. Feed existing caller classes into `bem()` before merging. Default `<block>__base_class` to the component's stock block class. When `<block>__blockname` is set, keep the effective base class alongside the nested BEM name. Add a static `js-<block>` extra class when the root has a behavior.

<!-- root-pattern -->
```twig
{% set offcanvas__base_class = offcanvas__base_class|default('offcanvas') %}
{% set offcanvas__attributes = offcanvas__attributes|default([]) %}
{% set offcanvas__classes = offcanvas__attributes.class|default([]) %}
{% if offcanvas__classes is not iterable %}
  {% set offcanvas__classes = [offcanvas__classes] %}
{% endif %}
{% set offcanvas__classes = offcanvas__additional_classes|default([])|merge(offcanvas__classes)|merge(offcanvas__blockname ? [offcanvas__base_class] : [])|merge(['js-offcanvas']) %}
{% set offcanvas__attributes = offcanvas__attributes|merge({
  class: bem(offcanvas__base_class, offcanvas__modifiers, offcanvas__blockname, offcanvas__classes),
}) %}
<div {{ add_attributes(offcanvas__attributes) }}>
```

## Sections

Default `<block>__attributes` to `[]` and merge any section-level attributes before forwarding the map as `container__attributes`. The Container emits the caller's ID, classes, data, and contextual-link attributes on the section's outermost element. Keep the component's BEM classes and its behavior hook on an inner element.

Announcement places `js-announcement` on the outer section because its dismiss behavior hides the whole band. Its BEM block stays on the inner element.

<!-- section-pattern -->
```twig
{% set banner__base_class = banner__base_class|default('banner') %}
{% set banner__attributes = banner__attributes|default([]) %}
{% set banner_heading_id = banner__heading and banner__id is not empty ? 'banner-heading-' ~ banner__id : null %}
{% if banner_heading_id %}
  {% set banner__attributes = banner__attributes|merge({ 'aria-labelledby': banner_heading_id }) %}
{% endif %}
{% set banner_panel %}
  {% set banner__inner_attributes = {
    class: bem(banner__base_class, banner__modifiers, banner__blockname, banner__additional_classes|default([])|merge(banner__blockname ? [banner__base_class] : [])),
  } %}
  <div {{ add_attributes(banner__inner_attributes) }}>
    {# Render the section heading with banner_heading_id and add the content. #}
  </div>
{% endset %}
{{ include('@layout/container/container.twig', {
  container__element: 'section',
  container__attributes: banner__attributes,
  container__id: banner__id,
  container__content: banner_panel,
}, with_context: false) }}
```

## Elements

Define one map per element directly above its tag, including inside loops. Set `class` using `bem()` and use `<block>__base_class` as the block argument.

```twig
{% set offcanvas__dialog_attributes = {
  id: offcanvas__id,
  class: bem('dialog', [], offcanvas__base_class, ['js-offcanvas__dialog']),
  'aria-labelledby': offcanvas__heading_id,
  'data-offcanvas-type': offcanvas__type,
} %}
<dialog {{ add_attributes(offcanvas__dialog_attributes) }}>
```

- Pass a single named `<block>__attributes` or `<block>__<element>_attributes` map to `add_attributes()`. Component templates never reference the generic `attributes` variable, print `{{ bem() }}`, or write literal `class="…"`.
- Use `null` for absent attributes. Give partials their own prefixed attribute prop when a caller needs to pass attributes. For example, use `input__attributes` for `_input.twig`.
- Add `js-<block>` and `js-<block>__<element>` hooks through `bem()` extra classes. Name them after the default block and select only these classes in behaviors. Use data attributes for values, states, and variants.
- Follow [Offcanvas](../src/components/offcanvas/offcanvas.twig) for a root and [Banner](../src/components/banner/banner.twig) for a section. Follow the [new component checklist](component-contract.md#refining-a-component) to scaffold and capture snapshots.

## Renderer differences

- Drupal validates every nested include by SDC ID. Forward each required child prop with a valid type, including where the child could supply a Twig default. A theme that sets `enforce_prop_schemas: true` rejects any component template that defines a block its schema doesn't declare as a slot, including blocks inside an embed.
- The Twig `default` filter replaces `false`. For booleans that default to `true`, use `x is defined and x is not same as(null) ? x : true`.
- Storybook's Twig.js drops a block declared inside another template's block. Render the child into a variable first.
- The first `bem()` or `add_attributes()` call consumes any generic `attributes` in its context. When that call builds a `class: bem()` entry, only the classes survive. Generic classes can also leak into isolated Twig.js includes, as the original Header did. Pass CMS attributes through `<block>__attributes`.
- With SDC validation on, Drupal JSON-encodes props. A raw `Attribute` becomes a string and fails `type: object`. A class type rejects plain maps. Pass `attributes.toArray()` in Twig and `$attributes->toArray()` in PHP.
- The renderers omit `null` attributes. Drupal also omits `''` and `[]`, which Storybook prints.
- Twig.js writes `{% set %}` values into the render context. Give each test render a fresh context. Nested List previews can reuse the outer List context despite an isolated include. Set `list__attributes` and `list__blockname` to `null` and `list__additional_classes` to `[]` on the nested include. This keeps the outer List’s attributes, BEM classes and marker style off its children.
- Storybook and Jest replace characters outside `[A-Za-z0-9_-]` in class names with hyphens, trim edge hyphens, and prefix a leading digit with an underscore. Drupal keeps class names as supplied. Start component class names with a lowercase letter and use lowercase letters, digits, hyphens, and underscores. Verify caller classes such as Tailwind utilities in Drupal.
- Drupal validates props, applies component YAML defaults, and passes `NULL` for empty fields. Storybook skips validation and default application. Normalize empty props before passing them to strictly typed children.
