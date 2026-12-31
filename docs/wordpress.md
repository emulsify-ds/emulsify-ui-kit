# WordPress

Use [the quick start](../README.md#get-started) or [add the kit to an existing theme](existing-projects.md). Install the [Emulsify WordPress 2.1.0 parent](https://github.com/emulsify-ds/emulsify-wordpress/releases/tag/2.1.0) with Timber 2.x and activate the child. Keep the Twig sources and assets. Load built JavaScript entries as modules.

## Load component behaviors outside Drupal

Interactive components register through `Drupal.behaviors` and `once()`. Load the kit's `src/util/behaviors.js` script before loading the component scripts.

## Load scripts and styles

Enqueue the shim in the head from the child theme's `functions.php`. The explicit component root puts compiled component scripts in `dist/js/` and styles in `dist/css/`.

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

In the same file, [register the asset directories](javascript.md#wordpress-asset-directories) so the parent discovers both pairs of directories. Keep `dist/storybook/` out of the search.

```php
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

Add the [platform layer code](styling.md#platform-defaults) in the same file so WordPress’s global styles respect the kit’s headings and links. Check a link CTA and a core Button block together. Both should have a fill.

Parent 2.1.0 finds nested components and passes Twig helper options to Timber. If you still use 2.0.0, keep the [two compatibility filters](migration-2.0.md#component-ids) until you upgrade the parent.

The parent loads every built component on every page, about 200 KB compressed for a full install. The Core 5 WordPress starter limits component assets to the components a page uses. If you use an older starter, check which files your theme enqueues.

## Check a page

Try an Accordion on a post. Open it with Enter and close it with Space. Check focus, then reload with JavaScript disabled and check that the answer is visible. See [how the kit checks deployed pages](testing.md).
