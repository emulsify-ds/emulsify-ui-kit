<?php

declare(strict_types=1);

use Emulsify\Theme\Runtime\Assets;
use Emulsify\Theme\Runtime\Twig as EmulsifyTwig;
use Emulsify\Theme\Support\ProjectConfig;
use Emulsify\Theme\Twig\ProjectComponentLoader;
use Twig\Environment;
use Twig\Loader\FilesystemLoader;
use Twig\Markup;
use Twig\TwigFunction;

require_once __DIR__ . '/markup-props.php';

if ($argc !== 7) {
    fwrite(STDERR, "Usage: php wordpress.php <parent-theme> <wordpress-source> <project> <cases.json> <results.json> <asset-filter.php>\n");
    exit(2);
}

[, $parent, $wordpress, $project, $casesPath, $resultsPath, $assetFilter] = $argv;

function get_stylesheet_directory(): string
{
    return $GLOBALS['project'];
}

function get_stylesheet_directory_uri(): string
{
    return 'https://example.test/child';
}

function get_template_directory(): string
{
    return $GLOBALS['parent'];
}

// Record which scripts the real parent theme sends to the module loader.
function wp_enqueue_script_module(string $id, string $src): void
{
    $GLOBALS['modules'][] = $src;
}

require $parent . '/vendor/autoload.php';

// Load the real hook and URL-filtering functions without bootstrapping a site.
define('ABSPATH', rtrim($wordpress, '/') . '/');
define('WPINC', 'wp-includes');
require ABSPATH . WPINC . '/plugin.php';
require ABSPATH . WPINC . '/functions.php';
require ABSPATH . WPINC . '/kses.php';

// Run the documented filter through the parent theme's frontend asset scanner.
require $assetFilter;
$assets = [];
add_filter('emulsify_theme_asset_files', static function (array $files, string $scope) use (&$assets): array {
    foreach ($files as $file) {
        if (str_contains($file['uri'], '/dist/storybook/')) {
            throw new RuntimeException('Storybook asset on the frontend: ' . $file['uri']);
        }
        $assets[$scope][] = $file['uri'];
    }
    return $files;
}, 10, 2);
$scanner = new Assets();
$scanner->styles();
$scanner->frontend_scripts();
foreach (['hero', 'teaser'] as $name) {
    $uri = get_stylesheet_directory_uri() . "/dist/js/$name/$name.js";
    if (!in_array($uri, $modules ?? [], true)) {
        throw new RuntimeException("WordPress did not enqueue $uri as a module.");
    }
}
foreach ([
    'dist/global' => ['base/base.css', 'layout/layout.css', 'layout/container/container.js'],
    'dist/components' => ['css/accordion/accordion.css', 'js/accordion/accordion.js'],
] as $scope => $paths) {
    foreach ($paths as $path) {
        $uri = get_stylesheet_directory_uri() . '/dist/' . $path;
        if (!in_array($uri, $assets[$scope] ?? [], true)) {
            throw new RuntimeException("WordPress did not discover $uri in $scope.");
        }
    }
}

$runtime = new EmulsifyTwig();
$runtime->register();
// The 2.0.0 loader resolves short IDs against registered roots. Navigation
// and Forms each have components nested in a subdirectory.
add_filter('emulsify_theme_project_component_roots', static function (array $roots) use ($project): array {
    $roots[] = $project . '/src/components/navigation';
    $roots[] = $project . '/src/components/forms';
    return $roots;
});
$filesystem = new FilesystemLoader();
// CLI installations register this namespace from the system manifest. The
// source checkout also needs it when used directly as the test project.
$filesystem->addPath($project . '/assets', 'assets');
$loader = apply_filters('timber/loader/loader', $filesystem);
if (!$loader instanceof ProjectComponentLoader) {
    throw new RuntimeException('Expected the Emulsify project component loader.');
}
$twig = new Environment($loader, apply_filters('timber/twig/environment/options', []));
foreach (apply_filters('timber/twig/functions', []) as $name => $settings) {
    $callback = $settings['callable'];
    unset($settings['callable']);
    $twig->addFunction(new TwigFunction($name, $callback, $settings));
}
$twig = apply_filters('timber/twig', $twig);

$cases = json_decode(file_get_contents($casesPath), true, 512, JSON_THROW_ON_ERROR);
if (!$cases || !array_is_list($cases)) {
    throw new RuntimeException('Expected a nonempty array of render cases.');
}

$prefix = ProjectConfig::machine_name() . ':';
$results = [];
$failures = 0;
foreach ($cases as $case) {
    $component = $case['component'];
    $label = $case['label'];
    try {
        $props = render_markup_props($case, static fn (string $html) => new Markup($html, 'UTF-8'));
        $html = $twig->render($case['template'] ?? $prefix . $component, $props);
        $results[] = ['component' => $component, 'label' => $label, 'html' => $html];
    } catch (Throwable $error) {
        fwrite(STDERR, "{$component} [{$label}]: {$error->getMessage()}\n");
        $failures++;
    }
}

printf("Twig PHP %s with Emulsify WordPress rendered %d/%d cases.\n", Environment::VERSION, count($results), count($cases));
if ($failures) {
    exit(1);
}
$json = json_encode($results, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);
if (file_put_contents($resultsPath, $json . "\n") === false) {
    throw new RuntimeException('Could not write the WordPress render results.');
}
