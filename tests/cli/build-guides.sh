#!/usr/bin/env bash
# Run from the standalone project. Reuse its npm packages, never its kit files.
set -euo pipefail

checks=$(cd "$(dirname "$0")" && pwd)
guides=$(node <<'NODE'
const { variants } = require(process.env.GITHUB_WORKSPACE + '/system.emulsify.json');
const variant = variants.find(({ platform }) => platform.split('||').some(s => s.trim() === 'none'));
for (const { name, group } of variant.extras.items) {
  if (group === 'guides') console.log(name);
}
NODE
)
test -n "$guides"
# Core resolves the starter's Storybook config relative to its own package.
# Give each build a real node_modules directory rather than a symlink back
# to the project with every guide installed.
previous=$(mktemp -d "$RUNNER_TEMP/guide-packages.XXXXXX")
cp -R node_modules "$previous/"
while read -r guide; do
  echo "::group::Build essentials with $guide"
  project=$(mktemp -d "$RUNNER_TEMP/$guide.XXXXXX")
  tar -xf "$RUNNER_TEMP/starter.tar" -C "$project"
  cp package.json package-lock.json "$project/"
  mv "$previous/node_modules" "$project/"
  previous=$project
  (
    cd "$project"
    export STARTER_EXTRAS="$guide"
    emulsify system install --repository "$GITHUB_WORKSPACE" --checkout emulsify-ci-system --yes --extras "$guide"
    node "$checks/verify-install.mjs"
    node "$checks/setup-storybook.mjs"
    npm run tokens:build
    npm run storybook-build
    node --input-type=module < "$checks/verify-guides.mjs"
  )
  echo '::endgroup::'
done <<< "$guides"
