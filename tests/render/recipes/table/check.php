<?php

use Drupal\Core\Form\FormBase;
use Drupal\Core\Form\FormStateInterface;

// Let Form API create the select-all header, checkboxes and sort links.
$form = \Drupal::formBuilder()->getForm(new class extends FormBase {
  public function getFormId(): string {
    return 'program_selection';
  }

  public function buildForm(array $form, FormStateInterface $form_state): array {
    $form['programs'] = [
      '#type' => 'tableselect',
      '#caption' => 'Programs',
      '#header' => [
        'title' => ['data' => 'Program', 'field' => 'title', 'sort' => 'asc'],
        'seats' => 'Seats',
      ],
      '#options' => [
        1 => ['title' => 'Chess', 'seats' => 20],
        2 => ['title' => 'Dance', 'seats' => 12],
      ],
    ];
    return $form;
  }

  public function submitForm(array &$form, FormStateInterface $form_state): void {}
});

$table = $xpath($render($form));
$head = '//thead/tr/th[@aria-sort="ascending" and @data-table-sort="ascending"]';
$link = $head . '/a[contains(@href, "sort=desc") and contains(., "Program")]';
assert($table->query('//*[@aria-sort]')->length === 1, 'Only one sorted header expected.');
assert($table->query($link . '/span[@class="visually-hidden" and normalize-space()="Sort descending"]')->length === 1, 'The sort link must announce the next order.');
assert($table->query($head . '/span[@class="table__indicator"]')->length === 1, 'Expected an arrow on the sorted header.');
assert($table->query('//thead//span[not(@class="visually-hidden")]')->length === 1, 'Expected just one visible sort arrow.');
assert($table->query('//th[@data-table-select="true" and contains(@class, "select-all")]')->length === 1, 'Missing the select-all header.');
assert($table->query('//td[@data-table-select="true"]//input[@type="checkbox"]')->length === 2, 'Expected a checkbox in each marked cell.');
assert($table->query('//*[@data-table-select]')->length === 3, 'Only the checkbox column should be marked.');
