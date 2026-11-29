#!/usr/bin/env bash
# Install a disposable SQLite site around a built Emulsify Drupal starter.
set -euo pipefail

site=$1
starter=$(cd "$2" && pwd)
test ! -e "$site"
test -d "$starter/dist/components"

composer create-project --no-interaction --no-progress --no-install \
  drupal/recommended-project "$site" '11.4.*'
cd "$site"
composer require --no-interaction --no-progress --update-no-dev \
  'drush/drush:^13' 'drupal/emulsify:^7.3' 'drupal/components:^3' \
  'drupal/emulsify_tools:2.2.2'

# shellcheck disable=SC2016 # PHP expands the variables.
theme=$(php -r '
  $project = json_decode(file_get_contents($argv[1]), true, flags: JSON_THROW_ON_ERROR);
  $name = $project["project"]["machineName"];
  if (!preg_match("/^[a-z][a-z0-9_]*$/D", $name)) exit(1);
  echo $name;
' "$starter/project.emulsify.json")
mkdir -p web/themes/custom
cp -R "$starter" "web/themes/custom/$theme"
theme_path="web/themes/custom/$theme"

# The starter leaves build output under dist. Drupal discovers SDCs under components.
if [ ! -e "$theme_path/components" ]; then
  ln -s dist/components "$theme_path/components"
fi
# shellcheck disable=SC2016 # PHP expands the variables.
php -r '
  require "vendor/autoload.php";
  $info = Symfony\Component\Yaml\Yaml::parseFile($argv[1]);
  $info["enforce_prop_schemas"] = true;
  foreach (["components" => "src/components", "layout" => "src/layout", "base" => "src/base", "assets" => "assets"] as $name => $path) {
    $info["components"]["namespaces"][$name] = [$path];
  }
  file_put_contents($argv[1], Symfony\Component\Yaml\Yaml::dump($info, 8));
' "$theme_path/$theme.info.yml"

vendor/bin/drush site:install minimal --yes --quiet \
  --db-url='sqlite://default/files/.ht.sqlite' \
  --account-pass="$(php -r 'echo bin2hex(random_bytes(16));')"
vendor/bin/drush pm:install components emulsify_tools --yes
vendor/bin/drush theme:enable "$theme" --yes
vendor/bin/drush config:set system.theme default "$theme" --yes
vendor/bin/drush cache:rebuild
