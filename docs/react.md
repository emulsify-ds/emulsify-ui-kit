# React versions of Icon and CTA

Icon and CTA have experimental React 19 versions alongside Twig. Open either component’s Storybook Docs page to compare them. Twig comes first. Both stories use the same Container, skin and colorway.

**Icon → Twig** and **Icon → React** show the same table of installed SVGs. Select a filename to copy its Twig include or JSX. Adding an SVG with a valid [Icon name](../src/components/icon/icon.component.yml) to `assets/icons/` also adds it to **CTA Icon** in both CTA stories. Use a single path and set a `viewBox` or numeric `width` and `height`.

**CTA → Twig** and **CTA → React** start as links with the same Appearance, Content and Behavior controls. Choose **Disabled** under **CTA Style** to preview a link without a destination or a disabled button. Switch back to **Primary** to try the interactive controls.

Choose an icon to reveal **Icon Position**. Switch **CTA Element** to **Button** and turn on **Busy**. The loading indicator takes the icon’s place and hides the picker. Use **Icon Position** to move it even if you started with **None**. Turn off **Busy** to restore your selection. Press Enter or Space on the button to try a short request and hear the loading announcement.

## Add them to a Drupal or WordPress theme

From an [installed theme](existing-projects.md), choose the group and run its setup command.

```sh
emulsify extra add react
npm install react@19 react-dom@19
```

Restart Storybook. For just one component, use `emulsify extra add icon-react` or `emulsify extra add cta-react`. Each installs a JSX component, a story, generated prop types and the helpers it uses. CTA includes the Icon implementation so it can draw its own icons. Use the group for both stories. On first install, `--extras react` or `--extras all` also selects the group.

An ordinary install, even with `--all`, leaves out the JSX files. The CLI adds the Twig dependencies of an extra. It leaves React package installation to you. Run `emulsify extra remove react` to remove the group. The Twig components and any npm packages you installed stay in the project.

Core skips the JSX files when it builds Drupal and WordPress assets. To put React on a page, bundle a separate project entry that mounts into an empty element. Load the same built Base and component CSS as for Twig. On Drupal, attach the bundle as a library, mount once per element in your behavior and call `root.unmount()` on unload. Include `core/drupal` and `core/once`. On WordPress, enqueue the bundle on pages with the mount point. The hook supplies the behavior API when Drupal is absent.

## Use an existing React app

Use React 19 and React DOM 19 with a Vite build that supports JSX and `import.meta.glob`. Install the kit with the extras as above and keep its `src/` and `assets/icons/` together. Use the installed theme’s Emulsify Core 5 dependency for the shared class helper. Load the theme’s CSS in the app. For TypeScript, enable `allowJs` and install `@types/react@19` and `@types/react-dom@19` as development dependencies.

For a project entry at the theme root and an empty `<div id="event-action"></div>`, mount a link like this.

```jsx
import { createRoot } from 'react-dom/client';
import { CTA } from './src/components/cta/cta.component.jsx';

const root = createRoot(document.getElementById('event-action'));
root.render(
  <CTA url="/events" icon="arrow-right" openInNewTab>
    View event details
  </CTA>,
);
```

Import `{ Icon }` from `./src/components/icon/icon.component.jsx` to use it on its own. Give a meaningful icon a translated `title`. Use `decorative` when the surrounding text already says what it means.

## Pass props and content

Read the sibling `.component.yml` for the available values. Drop the prefix and use camel case. These rules also apply to future React versions.

| Schema | React |
| --- | --- |
| `cta__open_in_new_tab` | `openInNewTab` |
| `cta__additional_classes` | `className`, a string or array |
| Main slot, such as `cta__content` | `children` |
| A prop ending in `__style` | `variant` |

Strings are escaped. Pass React elements as children, or use `<CTA url="/events">{{ __html: trustedLabel }}</CTA>` for HTML you have already sanitized. Keep interactive content outside the label. Use a plain `attributes` object for DOM attributes and handlers.

For a button, pass `element="button"`, a translated `busyLabel` and `busy={saving}` from your app. For an event-driven button, omit `busy` and dispatch `emulsify:set-busy` with `detail: { busy: true }` or `false` on the button. The shared [behavior](javascript.md) blocks another activation and keeps focus on the button. `useBehavior()` loads the script in the browser, attaches after each render and detaches on unmount.

## Maintain the pair

Keep `<name>.component.jsx` and `<name>.stories.jsx` beside the Twig files. A bare `<name>.jsx` can overwrite the deployed script. Share the schema, docs, styles and behavior. Follow the [story rules](storybook-conventions.md) and [package policy](component-npm-packages.md). Run `npm run react:types` after schema changes, then `npm run test:contract` and the [render comparison](testing.md). Commit the generated `.types.d.ts` files. CI compares every existing case for each port with Twig. React 19 may print `hidden="until-found"` as `hidden=""` until the behavior attaches.

## Limits

Only Icon and CTA are available. Both are experimental even though their Twig versions are stable. The CLI installs them beside Twig. There is no React-only installer or React Container yet. The Icon renderer supports the kit’s single-path SVGs. Check custom artwork before using it. The project owns mounting, routing, translations and any server rendering or hydration.
