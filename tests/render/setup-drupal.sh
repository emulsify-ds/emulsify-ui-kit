#!/usr/bin/env bash
# Install a disposable SQLite site around a built Emulsify Drupal starter.
set -euo pipefail

site=$1
starter=$(cd "$2" && pwd)
version=${3:-11.4.*}
case "$version" in
  11.*) drush=('drush/drush:^13') ;;
  12.*)
    # Drush 14 needs yaml-cli 4.x-dev and the Symfony 8 generator.
    # Leave the project's stable minimum in place for everything else.
    drush=('drush/drush:^14@dev' 'grasmash/yaml-cli:^4@dev' 'chi-teck/drupal-code-generator:^4@dev')
    ;;
  *) echo "Unsupported Drupal version: $version" >&2; exit 1 ;;
esac
test ! -e "$site"
test -d "$starter/components"
test ! -L "$starter/components"
test ! -e "$starter/src"
test ! -e "$starter/dist/storybook"
scripts=$(cd "$(dirname "$0")" && pwd)
guide="$scripts/../../docs/migration-2.0.md"

composer create-project --no-interaction --no-progress --no-install \
  drupal/recommended-project "$site" "$version"
cd "$site"
# The project template's caret ranges can cross a minor boundary.
composer require --no-interaction --no-progress --update-no-dev \
  "drupal/core-recommended:$version" "drupal/core-composer-scaffold:$version" \
  "drupal/core-project-message:$version" "drupal/core-recipe-unpack:$version" \
  "${drush[@]}" 'drupal/emulsify:^7.3' 'drupal/emulsify_tools:2.2.2'

php -r '
  require "vendor/autoload.php";
  printf("Drupal %s, PHP %s\n", Drupal::VERSION, PHP_VERSION);
  if (!Composer\Semver\Semver::satisfies(Drupal::VERSION, $argv[1])) exit(1);
' "$version"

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

# shellcheck disable=SC2016 # PHP expands the variables.
php -r '
  require "vendor/autoload.php";
  $info = Symfony\Component\Yaml\Yaml::parseFile($argv[1]);
  $info["enforce_prop_schemas"] = true;
  foreach (["components" => "components", "layout" => "dist/layout", "base" => "dist/base", "assets" => "assets"] as $name => $path) {
    $info["components"]["namespaces"][$name] = [$path];
  }
  file_put_contents($argv[1], Symfony\Component\Yaml\Yaml::dump($info, 8));
' "$theme_path/$theme.info.yml"

# Exercise the global library from the deployment guide in the empty starter.
awk '/^### Deploy the Drupal build$/ { section=1 }
     section && /^global:$/ { library=1 }
     library && /^```$/ { exit }
     library' "$guide" > "$theme_path/$theme.libraries.yml"
test -s "$theme_path/$theme.libraries.yml"
bash "$scripts/install-recipes.sh" "$theme_path"

vendor/bin/drush site:install minimal --yes --quiet \
  --db-url='sqlite://default/files/.ht.sqlite' \
  --account-pass="$(php -r 'echo bin2hex(random_bytes(16));')"
vendor/bin/drush pm:install emulsify_tools --yes
vendor/bin/drush theme:enable "$theme" --yes
vendor/bin/drush config:set system.theme default "$theme" --yes
vendor/bin/drush cache:rebuild
