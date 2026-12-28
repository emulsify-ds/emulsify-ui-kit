<?php

function my_theme_preprocess_menu_local_tasks(array &$variables): void {
  $row = static function (array $tasks, bool $hasActiveChild = FALSE): array {
    $items = [];
    foreach (\Drupal\Core\Render\Element::children($tasks, TRUE) as $key) {
      $task = $tasks[$key];
      if (!\Drupal\Core\Render\Element::isVisibleElement($task) || !isset($task['#link'])) {
        continue;
      }
      $link = $task['#link'];
      $url = clone $link['url'];
      $url->mergeOptions($link['localized_options'] ?? []);
      $active = !empty($task['#active']);
      $items[] = [
        'title' => (string) $link['title'],
        'url' => $url->toString(),
        'link_attributes' => $url->getOption('attributes') ?? [],
        'current' => $active && !$hasActiveChild,
        'in_active_trail' => $active && $hasActiveChild,
      ];
    }
    return $items;
  };

  $secondary = $row($variables['secondary'] ?? []);
  $hasActiveChild = in_array(TRUE, array_column($secondary, 'current'), TRUE);
  $variables['page_tabs'] = $row($variables['primary'] ?? [], $hasActiveChild);
  $variables['secondary_page_tabs'] = $secondary;
}
