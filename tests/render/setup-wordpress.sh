#!/usr/bin/env bash
# Prepare a disposable WordPress checkout with a child of the real parent theme.
set -euo pipefail

runtime=$(cd "$1" && pwd)
site="$runtime/wordpress"
content="$site/wp-content"
child="$content/themes/kit"
test ! -e "$site/wp-config.php"
test -d "$runtime/emulsify-wordpress/vendor"

# WordPress's SQLite integration lets the page run without a database service.
archive="$runtime/sqlite.zip"
curl -fsSL --retry 3 https://downloads.wordpress.org/plugin/sqlite-database-integration.2.2.15.zip -o "$archive"
echo "315e12b03d31c0a39b8e2c2e1fc8fa3c9a1614850144be5f27543404ba89a4a7  $archive" | sha256sum -c -
unzip -q "$archive" -d "$content/plugins"
cp "$content/plugins/sqlite-database-integration/db.copy" "$content/db.php"
cat > "$site/wp-config.php" <<'PHP'
<?php
define('DB_NAME', 'fixture');
define('WP_HOME', getenv('WORDPRESS_URL'));
define('WP_SITEURL', WP_HOME);
define('DISABLE_WP_CRON', true);
define('WP_HTTP_BLOCK_EXTERNAL', true);
$table_prefix = 'wp_';
require ABSPATH . 'wp-settings.php';
PHP

ln -s "$runtime/emulsify-wordpress" "$content/themes/emulsify"
mkdir -p "$child/templates"
printf '/*\nTheme Name: Kit fixture\nTemplate: emulsify\n*/\n' > "$child/style.css"
cp -R src assets dist "$child/"
# Match the CLI's installed Twig roots, including @assets for inline icons.
jq --slurpfile system system.emulsify.json '
  (.project.platform, .variant.platform) = "wordpress" |
  .project.singleDirectoryComponents = false |
  .variant.structureImplementations = $system[0].variants[0].structureImplementations
' project.emulsify.json > "$child/project.emulsify.json"
cp tests/render/components.twig "$child/templates/"
cat > "$child/templates/single-post.twig" <<'TWIG'
{% extends '@templates/layouts/base.twig' %}
{% block page_title %}{% endblock %}
{% block content %}
  {% include '@templates/components.twig' only %}
  {{ post.content|raw }}
{% endblock %}
TWIG

# Take the first PHP example under each heading, failing if it disappears.
snippet() {
  awk -v heading="$1" '
    $0 == heading { section=1; next }
    section && /^#/ { exit }
    section && /^```php$/ { code=1; next }
    code && /^```$/ { complete=1; exit }
    code { print }
    END { if (!complete) exit 1 }
  ' "$2"
}
{
  snippet '### WordPress asset directories' docs/javascript.md
  snippet '## Load scripts and styles' docs/wordpress.md
  snippet '### Platform defaults' docs/styling.md
} > "$child/functions.php"
