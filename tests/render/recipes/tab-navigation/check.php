<?php

use Drupal\Core\Access\AccessResult;
use Drupal\Core\Url;

// Supply the render arrays LocalTasksBlock passes to menu_local_tasks.
$task = static fn (string $title, string $path, int $weight, bool $active = FALSE): array => [
  '#theme' => 'menu_local_task',
  '#link' => [
    'title' => $title,
    'url' => Url::fromUri("base:$path"),
    'localized_options' => [],
  ],
  '#active' => $active,
  '#weight' => $weight,
  '#access' => AccessResult::allowed(),
];
$tabs = [
  '#theme' => 'menu_local_tasks',
  '#primary' => [
    'edit' => $task('Edit', 'account/edit', 10, TRUE),
    'view' => $task('View', 'account', 0),
    'hidden' => ['#access' => FALSE] + $task('Delete', 'account/delete', 20),
  ],
  '#secondary' => [
    'profile' => $task('Profile', 'account/edit/profile', 0),
    'picture' => $task('Picture', 'account/edit/picture', 10, TRUE),
    'private' => ['#access' => AccessResult::forbidden()] + $task('Private', 'private', 20),
  ],
];
$tabs['#secondary']['picture']['#link']['localized_options'] = [
  'attributes' => ['data-task' => 'picture'],
  'query' => ['preview' => 1],
  'fragment' => 'photo',
];
$page = $xpath($render($tabs));
$primary = '//nav[@aria-label="Page tabs"]//a';
$secondary = '//nav[@aria-label="Secondary page tabs"]//a';
assert($page->query($primary)->length === 2 && $page->query($secondary)->length === 2, 'Hide inaccessible tasks in both rows.');
assert($page->evaluate("normalize-space(($primary)[1])") === 'View', 'Sort tasks by weight.');
assert($page->evaluate("normalize-space({$primary}[@aria-current='true'])") === 'Edit', 'Mark the parent active.');
$current = $page->query($secondary . '[@aria-current="page"]')->item(0);
assert($current && trim($current->textContent) === 'Picture', 'Mark the current secondary task.');
assert($page->query('//a[@aria-current]')->length === 2, 'Mark only the page and its parent.');
assert($current->getAttribute('data-task') === 'picture', 'Preserve localized link attributes.');
assert(str_ends_with($current->getAttribute('href'), '/account/edit/picture?preview=1#photo'), 'Preserve query and fragment.');

unset($tabs['#secondary']);
$page = $xpath($render($tabs));
assert($page->evaluate('normalize-space(//nav//a[@aria-current="page"])') === 'Edit', 'Mark the primary task current without a second row.');
