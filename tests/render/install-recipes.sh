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
for preprocess in "$recipes"/*/preprocess.php; do
  sed -e '1d' -e "s/my_theme_/${theme}_/g" "$preprocess" >> "$target/$theme.theme"
done
cp "$recipes/loading/progress.js" "$target/js/progress.js"
