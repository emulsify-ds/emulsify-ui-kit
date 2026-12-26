<?php

/**
 * @file Converts trusted render fixtures to their platform's markup type.
 */

function render_markup_props(array $case, callable $markSafe): array {
  $props = $case['props'];
  foreach ($case['markupPaths'] as $path) {
    $value =& $props;
    foreach ($path as $key) {
      $value =& $value[$key];
    }
    if (!is_string($value)) {
      throw new LogicException('Expected a string markup fixture at ' . implode('.', $path));
    }
    $value = $markSafe($value);
    unset($value);
  }
  return $props;
}
