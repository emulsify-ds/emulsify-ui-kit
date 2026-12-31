# Standalone Twig

Standalone Twig support is experimental in 2.0. Initialize the project with `emulsify init` and `--platform none`, then run the same system install command from the new project's directory. A reference loader is planned for 2.1. For 2.0, your project supplies the following.

- Twig 3 and a loader with the `components`, `layout`, `base`, and `assets` namespaces pointing to `src/components`, `src/layout`, `src/base`, and `assets`, respectively.
- Resolution of `<machine-name>:<name>` to `<name>.twig` beside `<name>.component.yml`, including nested component directories. For example, `my_theme:main` resolves to `src/components/navigation/main/main.twig`.
- An Emulsify Core-compatible `bem()` that builds the base class or `block__element`, appends `--modifier` classes and caller-supplied extras, and returns attributes that can be passed as the `class` value to `add_attributes()`. Core normalizes and deduplicates the resulting class tokens. [Core's BEM helper](https://github.com/emulsify-ds/emulsify-core/blob/main/src/extensions/twig/functions/bem.js)
- An Emulsify Core-compatible `add_attributes()` that merges class values and serializes validated attribute names with escaped values. Core omits `null` attributes and empty class lists. For other attributes, `''` and `[]` serialize as empty quoted values. Return the resulting attribute markup as safe HTML so Twig does not escape it a second time. [Core's attribute helper](https://github.com/emulsify-ds/emulsify-core/blob/main/src/extensions/twig/functions/add-attributes.js) · [Attribute serialization](https://github.com/emulsify-ds/emulsify-core/blob/main/src/extensions/shared/attributes.js)
- The kit's behavior shim in the head before any built component or layout scripts. [Loading component behaviors](#on-a-standalone-page)

## On a standalone page

Interactive components register through `Drupal.behaviors` and `once()`. Ordinary deferred entries for Container and Form Input can overwrite each other’s bindings and prevent the controls from responding.

Load the shim first as a regular script in the head. Load the generated scripts as modules so their local names stay separate. This example loads Container, Forms and Form Input. Use the URLs from your build and include only the components on the page.

```html
<script src="/src/util/behaviors.js"></script>
<script type="module" src="/dist/layout/container/container.js"></script>
<script type="module" src="/dist/js/forms/forms.js"></script>
<script type="module" src="/dist/js/forms/form-input/form-input.js"></script>
```

See the [quick start](../README.md#get-started) or [add the kit to an existing project](existing-projects.md).
