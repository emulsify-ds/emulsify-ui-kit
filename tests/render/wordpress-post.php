<?php

/**
 * @file Installs the local fixture and publishes a core Button beside the kit.
 */

define('WP_INSTALLING', true);
require $argv[1] . '/wp-load.php';
require ABSPATH . 'wp-admin/includes/upgrade.php';

add_filter('pre_wp_mail', '__return_true');
wp_install('Real pages', 'fixture', 'test@example.invalid', false, '', wp_generate_password());
wp_installing(false);
switch_theme('kit');
if (get_template() !== 'emulsify' || get_stylesheet() !== 'kit') {
    throw new RuntimeException('Expected the Emulsify parent with the kit child theme.');
}

$id = wp_insert_post([
    'post_title' => 'Component styles',
    'post_status' => 'publish',
    'post_content' => <<<'HTML'
<!-- wp:buttons -->
<div class="wp-block-buttons"><!-- wp:button -->
<div class="wp-block-button"><a class="wp-block-button__link wp-element-button" href="#main-content">WordPress button</a></div>
<!-- /wp:button --></div>
<!-- /wp:buttons -->
HTML,
], true);
if (is_wp_error($id)) {
    throw new RuntimeException($id->get_error_message());
}
echo $id;
