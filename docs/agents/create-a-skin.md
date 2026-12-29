# Create a skin

A skin gives Structure only its typography, surfaces and interaction cues. A [colorway](create-a-colorway.md) supplies colors independently. Start with one working page and finish by checking every installed component against the [component map](component-map.md). All paths start at the theme or kit root.

## 1. Agree on the brief

Ask for reference designs, brand fonts, weights, licenses for self-hosting and fallback fonts. Agree on priority components, content examples, light and dark appearances and any motion restrictions. Ask which skins must keep working. Use system fonts until files and rights are available. Record the scope so an unstyled component is a deliberate decision.

## 2. Verify the project

Start in a clean checkout. In the **kit**, run these commands.

```sh
nvm use
npm ci
```

In an **installed theme**, start with the [Structure only install](../../README.md#start-with-structure-only), a working Core build and the [Storybook preview setup](../../README.md#preview-colorways-in-storybook) including the main landmark and behavior setup. Check for Node 26.13 or later on the 26 line, a lockfile and the scripts in `package.json`.

```sh
nvm use 26
npm pkg get scripts
```

Add missing entries and replace a legacy starter `tokens:build` that calls `tokens:transform` and `style-dictionary:build`. Preserve equivalent project wrappers. The two token commands are shared with the colorway guide.

```sh
npm install -D 'style-dictionary@^5.8.0'
npm pkg set 'scripts.skin:list=node ./scripts/emulsify-skin.mjs list'
npm pkg set 'scripts.skin:new=node ./scripts/emulsify-skin.mjs new'
npm pkg set 'scripts.skin:use=node ./scripts/emulsify-skin.mjs use'
npm pkg set 'scripts.skin:check=node ./scripts/emulsify-skin.mjs check'
npm pkg set 'scripts.skin:override=node ./scripts/emulsify-skin.mjs override'
npm pkg set 'scripts.skin:clear=node ./scripts/emulsify-skin.mjs clear'
npm pkg set 'scripts.skin:remove=node ./scripts/emulsify-skin.mjs remove'
npm pkg set 'scripts.tokens:build=node ./src/tokens/build-tokens.mjs'
npm pkg set 'scripts.tokens:check=node ./src/tokens/check-tokens.mjs'
```

In either project, check the starting point.

```sh
npm run tokens:build
npm run skin:list
npm run skin:check
npm run build
```

Rebuilding first removes stale generated colorway choices. Look for `Active skin: none` on a bare install, a count of checked packages and slots, and a successful build. Check which components are present in `src/components/components.summary.json` and on disk. Use the map to find their exact slot names, hooks, selectors and stories. A partial install can have fewer modules than the kit.

## 3. Choose a starting point

Replace `orchard` and `Orchard` throughout with a unique lowercase slug and a human label. For a distinct design or a bare install, create a fresh skin. This creates `src/skins/orchard/skin.json` and an empty tokens directory, then rebuilds the token modules.

```sh
npm run skin:new -- orchard --label Orchard
npm run skin:use -- orchard
npm run skin:list
```

Expect `Active skin: orchard`. Unset a conflicting `EMULSIFY_SKIN` first. Restart watchers and Storybook after switching. To create empty modules, inspect the dry run, then run the second line **only for new files**. Remove uninstalled components from both lines. Clear replaces existing work. `--base` selects shared Base and `base` selects Navigation Base.

```sh
npm run skin:clear -- --base cta heading teaser header forms form-input --skin orchard --dry-run
npm run skin:clear -- --base cta heading teaser header forms form-input --skin orchard
```

Alternatively, when an installed skin already matches most of the brief, inherit it. Use Air for glass and depth or Classic for traditional solid surfaces. For a new child of Classic, use this sequence. For Air replace `classic` with `air`. Keep that parent installed. Use `orchard-child` as the directory name in the following steps.

```sh
npm run skin:new -- orchard-child --label Orchard --extends classic
npm run skin:override -- cta --skin orchard-child
npm run skin:use -- orchard-child
```

Override copies the inherited module for editing. A local module replaces the whole parent module for its slot. Missing modules fall through to the parent, empty modules suppress it. Check relative imports after copying. [Resolution, ownership and removal](../styling.md#skins)

## 4. Set tokens before painting

Start with the [neutral contract](../../src/tokens/skin.tokens.json). Keep its nested keys and types. Add only changed leaves to `src/skins/orchard/tokens/shape.tokens.json`. This complete file comes from the [Orchard fixture](../../tests/fixtures/orchard).

```json
{
  "radius": {
    "md": {
      "$value": "1rem",
      "$type": "dimension"
    }
  }
}
```

| Token | Type | What changes when consumed |
| --- | --- | --- |
| `font-family.primary` | fontFamily | Default body and heading family |
| `font-family.secondary` | fontFamily | Body role styles |
| `font-size.h2` | dimension | Level two display size |
| `radius.md` | dimension | Corners using `--r-md` |
| `border.sm` | dimension | Thin borders using `--bw-sm` |
| `motion.duration-feedback` | duration | Hover and focus timing |
| `elevation.raised` | shadow | Resting depth for raised surfaces |

Use CSS values such as `1.75rem`, `160ms` and `none`. Keep project color choices in colorways. Run the token build after each change. Inspect the generated values and keep edits in the token source. A token has a visible effect only when a rule consumes it. [Skin tokens](../styling.md#skin-tokens) · [Type roles](../styling.md#type-roles)

```sh
npm run tokens:build
```

## 5. Paint a working page

1. Shared Base sets the page font, ink, background, native color scheme and default links. Keep body links recognizable and maintain the focus ring. Use `@include skin(base)` here.
2. CTA sets the button variants. Try link ink on background or background ink on link and check the actual pairs. Preserve busy, disabled and icon-only affordances.
3. Heading establishes the hierarchy. Apply heading tokens to the size selectors, respecting semantic levels.
4. Teaser combines typography, links and surfaces. Test image, card and inverse cases. Keep content and overlay links usable.
5. Header brings navigation into the page. Check open menus, keyboard focus and sticky states.
6. Forms covers shared field styling. Check Form Input separately, including validation messages and disabled fields.
7. Walk the remaining installed slots in the map. Track each as styled, inherited or intentionally structural. Include layouts and nested components.

For example, start `src/base/skins/orchard/_base-skin.scss` with the fixture’s page defaults.

```scss
@use '../../../base' as *;

@include skin(base) {
  body {
    font-family: font-family('body');
    color: var(--clr-body);
    color-scheme: var(--clr-scheme);
    background-color: var(--clr-background);
  }
}
```

## 6. Follow one slot from source to output

Keep the slot `src/components/heading/_heading-skin.scss` intact.

```scss
// The active skin styles Heading.
@forward 'emulsify-skin:components/heading/heading-skin';
```

Put the skin module beside it at `src/components/heading/skins/orchard/_heading-skin.scss`. Use the local hook first, then a role.

```scss
@use '../../../../base' as *;

@include skin {
  :where(.heading) {
    color: var(--heading-color, var(--clr-heading));
  }
}
```

The layered Sass build includes this block before minification.

```css
@media all {
  @layer emulsify.components.skin {
    :where(.heading) {
      color: var(--heading-color, var(--clr-heading));
    }
  }
}
```

Import Base relative to each module. Add one more parent directory for a nested component. Keep selectors low in specificity. Put paint, type, decoration and optional motion in the skin. Keep layout, visibility, scrolling, focus protection, minimum targets and no-script access in structure. Preserve hook names and use the documented state attributes. Avoid dependencies on another skin’s private helpers. [Splitting a component](../styling.md#splitting-a-component) · [Base API](../styling.md#base-api)

## 7. Exercise states

Use each component’s story and a composed page in light and dark. At 320 and 1280 CSS pixels, try keyboard, pointer and touch, with and without scripts.

- Check hover only on hover-capable devices. Tab and Shift+Tab through visible focus rings. Check press and release without resizing.
- Check selected, current, expanded, busy, disabled, read-only and error states where applicable. Keep a non-color cue for selection and errors. Verify names, state announcements and focus return.
- With reduced motion remove spatial movement and keep feedback fades. With forced colors use system edges and ink. Increase contrast and verify edges hold up without shadows.
- Check normal text at 4.5:1 and large text, control boundaries and focus at 3:1. Check 400% zoom and long labels. [Interaction states](../styling.md#interaction-states) · [Paired motion](../styling.md#paired-motion)

## 8. Diagnose surprises

| Symptom | Fix |
| --- | --- |
| The toolbar still says Structure only | Confirm the active source, restart Storybook and reset saved Skin globals. |
| A component still looks like its parent | Check the exact slot basename, folder depth and selected slug. |
| A parent style disappeared | Replace an accidental empty override with the intended module or restore inheritance. |
| Token validation rejects a key | Match the contract path, type and CSS units, then rebuild. |
| The page is still monochrome | Add a colorway, select it and consume its role variables. |

## 9. Prove completion

Set `PUPPETEER_EXECUTABLE_PATH` to the Chrome executable. Run from the project root with the new skin selected.

```sh
npm run skin:list
npm run skin:check
npm run tokens:build
npm run tokens:check
npm run build
npm run a11y
```

- [ ] The expected slug is active and `Checked … skin package(s) against … slot(s).` appears.
- [ ] Tokens build cleanly. Check the colorway guide for the expected contrast result.
- [ ] The build exits zero and the active styles appear in the browser. Check at least one computed token, hook and state per priority component.
- [ ] Accessibility reports a nonzero number of stories, all clean, no findings or execution failures. Check for blank previews. Audit the actual project page too.
- [ ] Record the tested scopes, any inherited defaults and any remaining manual checks. Review the diff for unrelated changes before handing off.
