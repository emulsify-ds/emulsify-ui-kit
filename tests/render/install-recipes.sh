#!/usr/bin/env bash
# Install the examples into the disposable child theme before theme discovery.
set -euo pipefail

recipes="$(cd "$(dirname "$0")/recipes" && pwd)"
target=$1
theme=$(basename "$target")
mkdir -p "$target/templates" "$target/js"
for template in "$recipes"/*/*.html.twig; do
  sed "s/emulsify-ui-kit/$theme/g" "$template" > "$target/templates/$(basename "$template")"
done
sed -e '1d' -e "s/my_theme_/${theme}_/g" "$recipes/tab-navigation/preprocess.php" >> "$target/$theme.theme"
cp "$recipes/loading/progress.js" "$target/js/progress.js"
