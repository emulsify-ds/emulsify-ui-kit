[![Emulsify Design System](https://user-images.githubusercontent.com/409903/170579210-327abcdd-2c98-4922-87bb-36446a4cc013.svg)](https://www.emulsify.info/)

# Emulsify UI Kit 2.0

Build Drupal themes with Single Directory Components, a shared token system, and Storybook. The same Twig templates work in WordPress with Timber and in standalone Twig projects. The kit includes layout primitives, light and dark themes, and accessible components for content, navigation, and forms.

- [Storybook](https://emulsify-ds.github.io/emulsify-ui-kit/)
- [Figma UI Kit](https://www.figma.com/community/file/1141071510618977331)
- [Contributing and component contract](AGENTS.md)
- [Design decisions](docs/design-decisions.md)
- [Migrating from 1.x](docs/migration-2.0.md)
- [Component npm package guide](docs/component-npm-packages.md)

## Requirements

- Node.js 24.13.0 or later. The repository selects Node 24 LTS in `.nvmrc`.
- Emulsify CLI 2.5.1 or later to install this system and rewrite component IDs.

## Get started

### Use the Emulsify CLI

Run these commands from the directory where you want to create a starter project. For Drupal:

```sh
npm install -g @emulsify/cli@2.5.1
emulsify init "Emulsify Drupal Starter" . --platform drupal --yes
cd emulsify_drupal_starter
emulsify system install \
  --repository https://github.com/emulsify-ds/emulsify-ui-kit.git \
  --checkout release-2.x --all --yes
```

Replace `release-2.x` with the tag or branch you want to install.

For WordPress, install the Emulsify parent theme and initialize a child theme under `wp-content/themes/`. [Emulsify WordPress](https://github.com/emulsify-ds/emulsify-wordpress)

```sh
npm install -g @emulsify/cli@2.5.1
emulsify init "Emulsify WordPress Starter" . --platform wordpress --yes
cd emulsify-wordpress-starter
emulsify system install \
  --repository https://github.com/emulsify-ds/emulsify-ui-kit.git \
  --checkout release-2.x --all --yes
npm run build
```

Activate the generated child theme. The system manifest supplies the Twig namespaces for components, layout, Base, and assets such as inline SVG icons.

With the Emulsify WordPress 2.0.0 parent theme, register the Navigation directory as a component root in the child theme's `functions.php`. Its loader resolves short IDs such as `my_theme:main` against the registered roots.

```php
add_filter('emulsify_theme_project_component_roots', static function (array $roots): array {
    $roots[] = get_stylesheet_directory() . '/src/components/navigation';
    return $roots;
});
```

For a standalone project, initialize with `--platform none` and run the same system install command in that project. Point your Twig loader's `components`, `layout`, `base`, and `assets` namespaces to `src/components`, `src/layout`, `src/base`, and `assets`. Resolve `<project-machine-name>:<component>` to the main template in the directory containing that component's schema. Register Emulsify-compatible `bem()` and `add_attributes()` helpers.

The installer rewrites a source ID such as `'emulsify-ui-kit:cta'` to the project's machine name, such as `'my_theme:cta'`. Use the installed ID in your own templates.

```twig
{{ include('my_theme:cta', {
  cta__text: 'View events',
  cta__url: '/events',
}, with_context: false) }}
```

In an installed theme, read `src/components/components.json` to find components and their props, slots, and docs. The index lists the full kit. Check the theme's source to see which components it has installed. [Published component index](https://emulsify-ds.github.io/emulsify-ui-kit/components.json)

Emulsify CLI installs the npm packages a component declares. The 2.0 kit installs without component package declarations. [Component npm package guide](docs/component-npm-packages.md)

### Load component behaviors outside Drupal

Interactive components register through `Drupal.behaviors` and `once()`. In WordPress and standalone Twig projects, load the kit's `src/util/behaviors.js` script before loading the component scripts.

#### WordPress

Enqueue the shim in the head from the child theme's `functions.php`. Emulsify WordPress loads the built component scripts from `dist/components`.

```php
add_action( 'wp_enqueue_scripts', static function (): void {
  wp_enqueue_script(
    'emulsify-ui-kit-behaviors',
    get_stylesheet_directory_uri() . '/src/util/behaviors.js',
    array(),
    null,
    array( 'in_footer' => false )
  );
}, 5 );
```

Emulsify Core's WordPress build can write assets to `dist/css` and `dist/js`. If your starter uses those directories, add this filter in the same file so the parent theme loads the built styles and scripts. [Emulsify WordPress asset loading](https://github.com/emulsify-ds/emulsify-wordpress/blob/2.0.0/docs/asset-loading.md)

```php
add_filter(
  'emulsify_theme_asset_directories',
  static function ( array $directories, string $directory ): array {
    if ( 'dist/components' !== $directory ) {
      return $directories;
    }

    foreach ( array( '/dist/css', '/dist/js' ) as $path ) {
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

With the Emulsify WordPress 2.0.0 parent and Timber 2.x, add this filter so Timber reads the helpers' Twig options. This preserves Twig autoescaping and lets the helpers emit their already escaped attribute markup. [Parent theme's Twig registration](https://github.com/emulsify-ds/emulsify-wordpress/blob/2.0.0/includes/Runtime/Twig.php)

```php
add_filter( 'timber/twig/functions', static function ( array $functions ): array {
  foreach ( array( 'bem', 'add_attributes' ) as $name ) {
    foreach ( array( 'needs_context', 'is_safe' ) as $option ) {
      if ( isset( $functions[ $name ][ $option ] ) ) {
        $functions[ $name ]['options'][ $option ] ??= $functions[ $name ][ $option ];
      }
    }
  }

  return $functions;
}, 20 );
```

#### On a standalone page

Serve the shim and place its script tag in the head before any component script tags. Use the URL where your project serves the file.

```html
<script src="/src/util/behaviors.js"></script>
```

### Deploy to Netlify

This will make your own copy of the repo and push the code to Netlify, where you can review the UI kit.

[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/emulsify-ds/emulsify-ui-kit)

## Connecting components with Figma

First, get your own copy of the [Emulsify UI kit](https://www.figma.com/community/file/1141071510618977331) from the Figma community.

The strength of this UI kit leans on its connection with Figma via [Tokens Studio](https://tokens.studio/).

To connect the Figma file with your code, [see the instructions in the Tokens Studio documentation](https://docs.tokens.studio/sync/github).

### Rebuild tokens in an installed theme

The token directory's build script uses `style-dictionary` and `@tokens-studio/sd-transforms`. The CLI supports package declarations on components. For the shared token directory, install these development dependencies in the theme root.

```sh
npm install -D 'style-dictionary@^5.8.0' '@tokens-studio/sd-transforms@^2.0.3'
```

Add `"tokens:build": "node ./src/tokens/build-tokens.mjs"` to `scripts` in the theme's `package.json`. Update `src/tokens/figma.tokens.json` and run `npm run tokens:build` to regenerate the Base token files.

## Creating a component

Run `npm run new:component -- <name>` to create the source, schema, docs, story, test, and system manifest entry. Add `--section` for a component that uses Container for width, spacing, and theme.

Use Base design tokens and expose component custom properties for local overrides. When a Figma frame is available, link it in the story through `config/configma.json`. Follow the component contract and WCAG 2.2 AA baseline. [Contributor guide](AGENTS.md#component-contract)

## Example component

CTA inherits the active theme. Set its local properties on an ancestor to customize the actions within that section. [CTA documentation](https://emulsify-ds.github.io/emulsify-ui-kit/?path=/docs/components-cta--docs)

```css
.newsletter-actions {
  --cta-background-color: var(--clr-body);
  --cta-color: var(--clr-background);
  --cta-background-color-hover: var(--clr-link);
  --cta-color-hover: var(--clr-background);
}
```

### Naming tokens

See [this whiteboard](https://www.figma.com/file/l6MIPQCewbIJoKvZpxhAwr/Token-Naming?node-id=0%3A1&t=5IaZF2ZNEoruxEld-1) that outlines the preferred naming convention for design tokens.

### Connecting a component's story to the corresponding Figma frame

1. In Figma, select the frame to share and activate the Share button (in the upper right hand corner).
2. In the share modal make sure that "Link to selected frame" is checked and activate "Copy link".
3. Open `config/configma.json` and confirm the following:
4. Using this example: `https://www.figma.com/file/[FIGMA_FILE_ID]/[FIGMA_FILE_NAME]?node-id=[NODE_ID]`
5. Confirm that `url` has the correct `FIGMA_FILE_ID` and `FIGMA_FILE_NAME`.
6. Add your component name to the file as a key with the `NODE_ID` being the value.
7. Import `configma.json` into your story.
8. In the parameters of your story, include `figma.$KEY` as shown below.

```js
Spacing.parameters = {
  design: {
    type: 'figma',
    url: figma.url + figma.spacing,
  },
};
```

## Contributing to this UI Kit

Use Node.js 24 LTS (`.nvmrc`), version 24.13.0 or newer, and install the locked dependencies:

```sh
nvm use
npm ci
npm run develop
```

| Command | Use |
| --- | --- |
| `npm run develop` | Watch assets and run Storybook together. |
| `npm run build` | Build Drupal templates and assets. |
| `npm run storybook` | Start Storybook locally. |
| `npm run storybook-build` | Build Drupal assets and export static Storybook. |
| `npm run validate` | Run lint, contract, release, Sass, and Jest checks. |
| `npm run a11y` | Build Storybook and audit default stories, dark variants, and interactive states in both themes. |
| `npm run components:index` | Regenerate the installed and published component index after changing component metadata or includes. |
| `npm run tokens:build` | Regenerate Base tokens from Tokens Studio source. |

Before opening a pull request, run `npm run validate`, `npm run storybook-build`, and `npm run a11y`.

### Releases

The Release workflow runs when changes are pushed or merged into `main`.
Conventional commits determine the next version: `fix:` creates a patch,
`feat:` creates a minor release, and `feat!:` or a `BREAKING CHANGE:` footer
creates a major release. Other commit types do not create a release by themselves.
For squash merges, use a conventional commit as the pull request title and keep
any breaking change footer in the squash commit message.

The `release-2.x` rollout intentionally creates `2.0.0`, regardless of its merge
commit title. Its one-time release plugin requests a major release while the last
tag is below 2.0.0 and verifies that the result is exactly `2.0.0`. Once that tag
exists, subsequent releases follow conventional commits normally. The bootstrap
plugin can then be removed from `release.config.cjs`.

Before tagging, semantic-release updates `package.json` and `package-lock.json`
and commits any version changes to `main` as `chore(release): VERSION [skip ci]`.
The GitHub release, tag, and both package versions agree, including when the
merged branch already contains the calculated version.
This project publishes GitHub releases; npm registry publishing is disabled.

Configure a repository Actions secret named `RELEASE_TOKEN` with repository
contents, issues, and pull requests write access and permission to bypass `main`'s
required pull request review. The existing branch protection exempts
administrators, so a token owned
by an administrator can push the version commit. The workflow uses this token
for checkout, the version commit, tags, and the GitHub release; it falls back to
`GITHUB_TOKEN` for repositories whose rules already permit the workflow token.

## License

Emulsify UI Kit is licensed under GPL-3.0-or-later. [License text](LICENSE)

The Sentinel font license permits redistribution in this repository, confirmed on 28 November 2026.

### Contributors

<table>
<tr>
    <td align="center" style="word-wrap: break-word; width: 150.0; height: 150.0">
        <a href=https://github.com/amazingrando>
            <img src=https://avatars.githubusercontent.com/u/409903?v=4 width="100;"  style="border-radius:50%;align-items:center;justify-content:center;overflow:hidden;padding-top:10px" alt=Randy Oest/>
            <br />
            <sub style="font-size:14px"><b>Randy Oest</b></sub>
        </a>
    </td>
    <td align="center" style="word-wrap: break-word; width: 150.0; height: 150.0">
        <a href=https://github.com/ModulesUnraveled>
            <img src=https://avatars.githubusercontent.com/u/1663810?v=4 width="100;"  style="border-radius:50%;align-items:center;justify-content:center;overflow:hidden;padding-top:10px" alt=Brian Lewis/>
            <br />
            <sub style="font-size:14px"><b>Brian Lewis</b></sub>
        </a>
    </td>
    <td align="center" style="word-wrap: break-word; width: 150.0; height: 150.0">
        <a href=https://github.com/mariannuar>
            <img src=https://avatars.githubusercontent.com/u/48533432?v=4 width="100;"  style="border-radius:50%;align-items:center;justify-content:center;overflow:hidden;padding-top:10px" alt=Mariana Núñez/>
            <br />
            <sub style="font-size:14px"><b>Mariana Núñez</b></sub>
        </a>
    </td>
    <td align="center" style="word-wrap: break-word; width: 150.0; height: 150.0">
        <a href=https://github.com/brendan-wu-4K>
            <img src=https://avatars.githubusercontent.com/u/87146740?v=4 width="100;"  style="border-radius:50%;align-items:center;justify-content:center;overflow:hidden;padding-top:10px" alt=brendan-wu-4K/>
            <br />
            <sub style="font-size:14px"><b>brendan-wu-4K</b></sub>
        </a>
    </td>
    <td align="center" style="word-wrap: break-word; width: 150.0; height: 150.0">
        <a href=https://github.com/mndonx>
            <img src=https://avatars.githubusercontent.com/u/2343957?v=4 width="100;"  style="border-radius:50%;align-items:center;justify-content:center;overflow:hidden;padding-top:10px" alt=Amanda Luker/>
            <br />
            <sub style="font-size:14px"><b>Amanda Luker</b></sub>
        </a>
    </td>
    <td align="center" style="word-wrap: break-word; width: 150.0; height: 150.0">
        <a href=https://github.com/ryanhagerty>
            <img src=https://avatars.githubusercontent.com/u/8405274?v=4 width="100;"  style="border-radius:50%;align-items:center;justify-content:center;overflow:hidden;padding-top:10px" alt=Ryan Hagerty/>
            <br />
            <sub style="font-size:14px"><b>Ryan Hagerty</b></sub>
        </a>
    </td>
</tr>
</table>
