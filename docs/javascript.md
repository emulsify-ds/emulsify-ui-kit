# JavaScript documentation

Begin each JavaScript file with a JSDoc `@file` block. In behavior files, name the static `js-` hooks, the data attributes read, and how the behavior handles keyboard input, focus, and ARIA state. Describe its `Drupal.behaviors` registration, `once()` keys, and cleanup.

Register one `Drupal.behaviors.emulsify<Name>` per behavior file. Derive `<Name>` in PascalCase from the root `js-` block. For example, `js-main-nav` registers `emulsifyMainNav`. Use `emulsify-<block>` or `emulsify-<block>-<purpose>` keys in `once()` and its helper methods. Keep the root `js-` block and behavior name stable when a caller overrides `__base_class`.

## Component behavior contracts

Jump Menu resolves the caller’s content region and targets through `jump_menu__source` and `jump_menu__section_selector`. It locates its own landmark, list, and links through static `js-` hooks.

The existing `emulsifyMenu` behavior measures opt-in scrollers through `js-menu__scroller` and reports their available edges in `data-menu-scroll-state`. Dispatch a bubbling `emulsify:menu-reveal` event on a link in the row to bring it clear of the scroll buttons. Base moves the row and preserves the page's scroll position.

Name a component’s stylesheet and behavior after its SDC ID, or list the built file paths in `libraryOverrides` so Drupal attaches them. In SDC metadata for a component with behavior scripts, list `core/drupal` and `core/once` in `libraryOverrides.dependencies` so Drupal loads both before the script.

Use [Disclosure](../src/components/disclosure/disclosure.docs.js) for a single expandable section within body content or a form. Its native `details` and `summary` handle the interaction.

For a button-driven disclosure, include CTA by ID with `cta__element: 'button'` and the region ID in `cta__controls`. By default, render the region visible and let CTA show the button and apply `cta__expanded` and `cta__collapse` on attachment. To render the toggle from the first paint, pass `cta__attributes: { hidden: false }` and render the region in the state announced by the toggle. Accordion does this and uses CSS to keep the panels readable without JavaScript. Set `cta__close_on_escape` to dismiss on Escape and return focus.

The `emulsifyCta` behavior attaches to `.js-cta` with `emulsify-cta-toggle`. It emits bubbling `emulsify:toggle` on the button after initialization and each state change, with `detail: { expanded, region }`. Other behaviors request state changes by dispatching `emulsify:set-expanded` on the button with `detail: { expanded }` using a boolean, and use the notification to handle either attachment order. CTA owns the button’s `aria-expanded` and the region’s `hidden` state.

For a button that starts asynchronous work, dispatch `emulsify:set-busy` on the button with `detail: { busy: true }`. Dispatch it again with `false` when the request settles. The `emulsifyCta` behavior listens in capture with `emulsify-cta-requests` and enhances the target or a server-rendered `.js-cta__button` with `emulsify-cta-busy`. It keeps focus, blocks repeat activation, announces the localized label once and emits a bubbling `emulsify:busy` with the current boolean in `detail.busy`. Search leaves this to the project. See [CTA integration](../src/components/cta/cta.docs.js) for Drupal AJAX and WordPress examples.

Forms adds `js-forms__range` and `js-forms__file` through its input partial. `emulsifyForms` adds range feedback and highlights file drags. `emulsifyFormInput` enhances opted-in text inputs and selects through `js-form-input__combobox`. Use the Form Input library for the combobox enhancement and keep site-provided autocomplete behavior on its own fields.

Form Input can enhance native Date, Time, and Date and Time controls with a themed picker. Keep the native named input available for direct entry, constraint validation, and submission. The picker trigger appears only after the behavior attaches.

Use `form_input__show_password_toggle: true` to offer a visibility button on a password field. The same behavior shows the button after attachment. It toggles the type of the original named field and conceals the value on form reset or behavior unload.

Use [Error Summary](../src/components/forms/error-summary/error-summary.docs.js) after a failed form submission. Supply plain messages with control or group IDs, and keep the related inline errors with their fields. The component takes focus and its links move focus to the invalid control. The integration owns server validation and prefixes the document title with `Error: ` when it returns errors.

Code uses its local behavior for clipboard feedback and the optional height toggle. Pass `code__label` to name the preformatted region, and use `code__attributes` for attributes on the outer wrapper. Load the behavior on HTTPS or localhost to enable clipboard writes.

In WordPress and standalone Twig, load the [behavior shim](../README.md#load-component-behaviors-outside-drupal) before the site's component modules. In Storybook, the [installed preview](storybook-conventions.md#verify-installed-previews) loads the shim and attaches controls again after Storybook replaces their markup.

### Menu disclosures

Base Navigation’s `emulsifyMenu` behavior reads `data-menu-exclusive` on the `.js-menu` landmark. Main sets `inline` so the behavior applies only in `data-menu-mode="inline"`. Language sets `true` for its dropdown. Omit the attribute for independent disclosures, as Section does.

Opening a branch closes its siblings through CTA’s `emulsify:set-expanded` event. Escape closes the innermost open branch and returns focus to its button. Moving focus outside the navigation dismisses the menu. Header listens for `emulsify:toggle` to coordinate Main, Language and Search in that Header.

Open menus share a single document `pointerdown` listener in capture. An outside press closes them without canceling the event or moving focus. Closing the last menu, leaving inline mode or unloading the last open menu through Drupal releases the listener.

### WordPress asset directories

With the kit’s named roots, Core 5 writes shared styles and scripts to `dist/base/` and `dist/layout/`. The WordPress adapter keeps component styles in `dist/css/` and scripts in `dist/js/`. Register both pairs with the [Emulsify WordPress 2.1.0 asset loader](https://github.com/emulsify-ds/emulsify-wordpress/blob/2.1.0/docs/asset-loading.md). Leave `dist/storybook/` out of both searches.

The parent enqueues every built component on every page, about 200 KB compressed for a full install. The Core 5 WordPress starter limits these assets to the components each page uses. Keep the [behavior shim](wordpress.md#load-scripts-and-styles) ahead of component scripts and [layer the global styles](styling.md#platform-defaults).

Add this filter in the child theme’s `functions.php`. Omit the opening PHP tag when pasting into existing PHP.

```php
<?php
add_filter(
  'emulsify_theme_asset_directories',
  static function ( array $directories, string $directory ): array {
    $paths = match ( $directory ) {
      'dist/global' => array( '/dist/base', '/dist/layout' ),
      'dist/components' => array( '/dist/css', '/dist/js' ),
      default => array(),
    };

    foreach ( $paths as $path ) {
      $directories[] = array(
        'path' => get_stylesheet_directory() . $path,
        'uri' => get_stylesheet_directory_uri() . $path,
        'source' => 'child',
        'priority' => 0,
      );
    }

    return $directories;
  },
  10,
  2
);
```

## Document functions

Document every function in behavior and helper files, including inner callbacks and lifecycle methods. Describe its purpose, add a typed and described `@param` for each input, and add `@returns` for functions that produce a value. Use inline comments for reasons such as sharing a delegated listener or keeping a disclosure's focus target available. Stories, docs, and tests use a short file overview.

```js
/**
 * @file Resolves the panel named by a disclosure button.
 */

/**
 * Finds the panel associated with a disclosure control.
 *
 * @param {HTMLButtonElement} button - Control that names its panel.
 * @returns {HTMLElement|null} Panel in the same document, if present.
 */
function panelFor(button) {
  // Follow the ARIA relationship so multiple disclosures can share a wrapper.
  const id = button.getAttribute('aria-controls');
  return id ? button.ownerDocument.getElementById(id) : null;
}
```

Run `npm run lint` to check documentation. The [component scaffold](component-contract.md#refining-a-component) can create the file overview, lifecycle JSDoc, and static behavior hook.

## Build and attach

- Use `*.stories.js`, `*.docs.js`, `*.component.js`, `*.min.js`, or `*.test.js` for component files that stay out of the Vite JavaScript build. Treat other component `.js` files as Drupal assets. A leading underscore excludes SCSS partials only.
- For an optional [React version](react.md), use `<name>.component.jsx` and `<name>.stories.jsx`. Core skips both in the Drupal and WordPress builds. Use `useBehavior()` to load the existing behavior after a browser render and detach it on unmount.

Use `once()` for initialization on initial page loads and Drupal AJAX attachments. Before importing a package into a behavior or stylesheet, follow the [component npm package guide](component-npm-packages.md).

In Air and skins based on Air, Hero and Teaser load [pointer light](../src/util/pointer-light.js) with a dynamic import only for an opted-in primary action or stretched link. Their `once()` keys own separate abort signals. Aborting on unload also covers the time between starting the import and attaching the listeners. Structure only skips the rolling numerals script and uses immediate scrolling for fragment and navigation changes. Classic and Structure only omit Teaser’s script and keep Hero sizing. Keep both Air entries as ES modules and preserve the [shared chunk paths](component-npm-packages.md#build-limits-in-emulsify-core-5) at deployment.
