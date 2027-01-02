<?php

/**
 * @file Renders shared SDC and layout cases through Drupal.
 */

use Drupal\Core\Render\Component\Exception\InvalidComponentException;
use Drupal\Core\Render\Markup;

require_once __DIR__ . '/markup-props.php';

$casesPath = getenv('DRUPAL_RENDER_CASES');
$outputPath = getenv('DRUPAL_RENDER_OUTPUT');
if (!$casesPath || !$outputPath || (int) ini_get('zend.assertions') !== 1) {
  throw new LogicException('Set DRUPAL_RENDER_CASES, DRUPAL_RENDER_OUTPUT and zend.assertions=1.');
}

$cases = json_decode(file_get_contents($casesPath), TRUE, flags: JSON_THROW_ON_ERROR);
if (!$cases) {
  throw new LogicException('No render cases were loaded.');
}
$theme = \Drupal::config('system.theme')->get('default');
\Drupal::theme()->setActiveTheme(\Drupal::service('theme.initialization')->initTheme($theme));
$library = \Drupal::service('library.discovery')->getLibraryByName($theme, 'global');
$paths = array_column(array_merge($library['css'], $library['js']), 'data');
$themePath = \Drupal::service('extension.list.theme')->getPath($theme);
if (\Drupal::moduleHandler()->moduleExists('components') || !\Drupal::moduleHandler()->moduleExists('emulsify_tools')) {
  throw new LogicException('The fixture requires Emulsify Tools alone for Twig namespaces.');
}
$loader = \Drupal::service('twig')->getLoader();
foreach ([
  '@components/cta/cta.twig' => 'components/cta/cta.twig',
  '@layout/container/container.twig' => 'dist/layout/container/container.twig',
  '@base/_url.twig' => 'dist/base/_url.twig',
  '@assets/icons/check.svg' => 'assets/icons/check.svg',
] as $name => $file) {
  $source = $loader->getSourceContext($name);
  if (realpath($source->getPath()) !== DRUPAL_ROOT . "/$themePath/$file") {
    throw new LogicException("Expected $name to resolve to the deployed $file.");
  }
  echo "$name resolved to $themePath/$file.\n";
}
foreach (['dist/base/base.css', 'dist/layout/layout.css', 'dist/layout/container/container.js'] as $file) {
  $path = "$themePath/$file";
  if (!in_array($path, $paths, TRUE) || !is_file(DRUPAL_ROOT . "/$path")) {
    throw new LogicException("Missing deployed global asset $path.");
  }
}
$components = [];
foreach (\Drupal::service('plugin.manager.sdc')->getAllComponents() as $component) {
  $components[$component->getPluginId()] = $component;
}
// Module attributes also prevent aggregation moving these relative imports.
foreach (['hero', 'teaser'] as $name) {
  $id = $components["$theme:$name"]->getLibraryName();
  $library = \Drupal::service('library.discovery')->getLibraryByName(...explode('/', $id));
  $path = "$themePath/components/$name/$name.js";
  if ($name === 'teaser' && getenv('EMULSIFY_SKIN') === 'none') {
    if (!empty($library['js']) || is_file(DRUPAL_ROOT . '/' . $path)) {
      throw new LogicException("Unexpected Teaser script without a skin.");
    }
    continue;
  }
  $script = $library['js'][0] ?? [];
  if (($script['attributes']['type'] ?? '') !== 'module' ||
    realpath(DRUPAL_ROOT . '/' . $script['data']) !== DRUPAL_ROOT . "/$path") {
    throw new LogicException("Expected $id to attach $path as a module.");
  }
}
$componentCases = array_filter($cases, static fn (array $case): bool => !isset($case['template']));
$names = array_unique(array_column($componentCases, 'component'));
foreach ($names as $name) {
  $component = $components["$theme:$name"] ?? NULL;
  if (!$component?->metadata->mandatorySchemas) {
    throw new LogicException("Component $theme:$name was not discovered with mandatory schemas.");
  }
}
printf("Drupal %s, PHP %s, theme %s. Discovered %d components with mandatory schemas.\n", \Drupal::VERSION, PHP_VERSION, $theme, count($names));

$renderer = \Drupal::service('renderer');
$render = static function (string $name, array $props) use ($renderer, $theme): string {
  $build = [
    '#type' => 'component',
    '#component' => "$theme:$name",
    '#props' => $props,
  ];
  return (string) $renderer->renderInIsolation($build);
};

$deprecations = [];
set_error_handler(static function (int $level, string $message, string $file) use (&$deprecations): bool {
  if (str_contains($message, 'twig/twig') || str_contains($message, 'Twig\\') || str_contains($file, '/twig/twig/')) {
    $deprecations[$message] = TRUE;
    return TRUE;
  }
  return FALSE;
}, E_DEPRECATED | E_USER_DEPRECATED);

try {
  try {
    $render('heading', []);
    throw new LogicException('The negative control rendered without its required heading__content prop.');
  }
  catch (Throwable $failure) {
    $cause = $failure;
    while ($cause && !$cause instanceof InvalidComponentException) {
      $cause = $cause->getPrevious();
    }
    if (!$cause || !str_contains($cause->getMessage(), 'heading__content')) {
      throw $failure;
    }
    echo "Negative control rejected missing heading__content.\n";
  }

  $results = [];
  $errors = [];
  foreach ($cases as $case) {
    $name = $case['component'];
    $label = $case['label'];
    try {
      $props = render_markup_props($case, Markup::create(...));
      // Layouts use the registered Twig namespace rather than an SDC ID.
      $html = isset($case['template'])
        ? \Drupal::service('twig')->render($case['template'], $props)
        : $render($name, $props);
      $results[] = ['component' => $name, 'label' => $label, 'drupalTheme' => $theme, 'html' => $html];
    }
    catch (Throwable $failure) {
      $messages = [];
      for ($cause = $failure; $cause; $cause = $cause->getPrevious()) {
        $messages[] = preg_replace('/\s+/', ' ', $cause->getMessage());
      }
      $errors[implode(' → ', array_unique($messages))][] = "$name ($label)";
    }
  }

  printf("Rendered %d/%d component and layout cases through Drupal.\n", count($results), count($cases));
  foreach ($errors as $message => $failedCases) {
    fprintf(STDERR, "FAIL (%d cases) %s\n%s\n", count($failedCases), implode(', ', array_slice($failedCases, 0, 4)), $message);
  }
  if ($errors) {
    throw new RuntimeException('Drupal component rendering failed.');
  }
  require __DIR__ . '/recipes.php';
  if (file_put_contents($outputPath, json_encode($results, JSON_THROW_ON_ERROR)) === FALSE) {
    throw new RuntimeException("Unable to write $outputPath.");
  }
}
finally {
  restore_error_handler();
  $report = "## Drupal Twig deprecations\n\n";
  if ($deprecations) {
    $report .= implode("\n", array_map(static fn ($message) => '- ' . preg_replace('/\s+/', ' ', $message), array_keys($deprecations))) . "\n";
  }
  else {
    $report .= "No Twig deprecations were reported.\n";
  }
  echo $report;
  if ($summary = getenv('GITHUB_STEP_SUMMARY')) {
    file_put_contents($summary, $report . "\n", FILE_APPEND);
  }
}
