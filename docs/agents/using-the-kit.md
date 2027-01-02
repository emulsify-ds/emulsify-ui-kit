Add this line to your theme’s `AGENTS.md` or `CLAUDE.md` — `Before changing templates or styles, read docs/emulsify-ui-kit.md.`

# Use Emulsify UI Kit in a theme

Work from the directory containing `project.emulsify.json`. Use Node 26.13 or later, Emulsify CLI 2.6 or later and `jq`.

## Find an installed component

Both indexes describe the **whole kit**. Check the project first.

```sh
emulsify component list --installed
emulsify component list --json | jq -r '.installed[]'
jq -r '.project.machineName' project.emulsify.json
```

CLI names include directories. For example, `navigation/pager` has the short name `pager`.
Match the path on disk. A component copied inside its parent may share the parent’s lock entry.
Compare the summary’s `whenToUse` and `whenNotToUse`, then open just the chosen contract.

```sh
jq '.components[] | select(.name == "teaser")' src/components/components.summary.json
jq '.components[] | select(.name == "teaser")' src/components/components.json
```

Use the entry’s `path` to open `<path>/<name>.component.yml` for nested keys and constraints.
The `docs` file beside it has integration examples. If the component is absent, choose an installed alternative or ask before adding it.

## Pass the right data

Use `<project.machineName>:<name>` for a component. The installer rewrites the quoted IDs below.
For a listing, agree on the page template, field names and empty state. The CMS supplies the records, order and pagination.
For a layout, look under `.layouts` and use its path, such as `@layout/grid/grid.twig`.
Isolate includes with `with_context: false` or `only`.

- Pass plain maps, lists and scalars. Convert URL objects to strings before passing them.
- Check `required` and `enum`. Accordion, Action Menu, Tabs and Tooltip need a stable, page-unique
  `__id` prop, such as `accordion__id`. Accordion and Tabs also need an `id` on each item.
  Include a placement identifier if the same record can appear twice.
- Only props marked `contentMediaType: text/html` in the schema accept markup. Slots accept rendered content.
  Pass Drupal render arrays or sanitized, trusted markup. Keep plain strings escaped. Never use `|raw` on user input.
- For behaviors, keep the component’s markup and its built assets together. In WordPress load
  `src/util/behaviors.js` before the component modules.

### Drupal

For Paragraphs, look for the parent and child templates together under **Integration** in the component’s `.docs.js`.
For example, Accordion can take a list of plain items or rendered child paragraphs in `accordion__items_content`.
Pass the same group ID to the children and keep each child’s formatted field as a render array.
Preserve field access checks and cache metadata. If access varies, render the field through Drupal
and pass the group ID to each item in a field template scoped to that bundle.

In `node--event--teaser.html.twig`, configure Body to show a summary without links or controls.
Render the remaining fields for cache metadata. Keep the formatter, access checks and contextual links.

```twig
{% set rest = content|without('body')|render %}
{% set summary %}{{ title_prefix }}{{ title_suffix }}{{ content.body }}{% endset %}
{{ include('emulsify-ui-kit:teaser', {
  teaser__attributes: attributes.toArray(),
  teaser__heading: node.label(),
  teaser__url: url,
  teaser__summary_content: summary,
}, with_context: false) }}
```

### WordPress

In a Timber template with a `post` in context, use the title, permalink and plain excerpt.

```twig
{% include 'emulsify-ui-kit:teaser' with {
  teaser__heading: post.title,
  teaser__url: post.link,
  teaser__content: post.excerpt|striptags,
} only %}
```

## Restyle without changing structure

With Structure only, create and activate a skin first. A token or hook only affects a component when a rule reads it.

1. Start with shared design tokens. [Create a colorway](create-a-colorway.md) for colors or
   [create a skin](create-a-skin.md) for type, corners, shadows and motion.
2. For a local change, choose a documented hook under `styling.customProperties`.
   Check that the active skin uses it. Scope the override to the section that needs it.
3. For new rules, edit the active skin’s module beside its component, such as
   `src/components/cta/skins/harbor/_cta-skin.scss` for the Harbor skin.
   Leave the forwarding slot intact. Never edit `_<name>-structure.scss` or generated CSS.

## Check the result

Check the scripts in `package.json`. For older themes the [skin guide](create-a-skin.md#2-verify-the-project) lists the entries to add.

```sh
npm run tokens:build
npm run tokens:check
npm run build
```

With only System colors, `tokens:check` has no named colorways to test. Verify contrast on the rendered surface.
The asset build does not exercise a CMS template. Render real and empty data. Check the page at 320px and desktop width in light and dark.
Use Tab and Shift+Tab to check focus order and visibility. Try Enter, Space and Escape where applicable.
Check names and states with a screen reader. Reload without JavaScript and verify content stays available.

## Update safely

Keep `emulsify.lock.json` beside `project.emulsify.json` and commit both.
The lock records installed owners and file hashes. Reinstalling keeps component selections, updates unchanged files,
restores missing files and reports local edits for review. Compare those edits with the cached copies before merging.
Rebuild and repeat the checks after an update.
