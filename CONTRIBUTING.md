# Contributing to Emulsify UI Kit

You can help by reporting a bug, improving an example or changing a component.
Please read the [code of conduct](CODE_OF_CONDUCT.md). Report suspected
vulnerabilities [privately](SECURITY.md#reporting-a-vulnerability).

## Set up the kit

Fork the repository and clone your fork. In the repository root, use Node.js
26.13.0 or later in the 26.x series. With nvm installed, run these commands.

```sh
nvm use
npm ci
npm exec husky
npm run develop
```

Open [Storybook](http://localhost:6006) to see changes as you edit. You can
work on the kit without a CMS. Edit source files and let the build regenerate
`components/`, `dist/` and `.out/`.

## Choose the target branch

Start from an up-to-date `main` and open your pull request against it. If the
issue names a release branch, use that branch for both. Give your branch a
short name that describes the change, such as `fix/accordion-focus`.

## Propose a component

Check the [reuse index](docs/design-decisions.md#reuse-index) and
[open issues](https://github.com/emulsify-ds/emulsify-ui-kit/issues) first.
Choose **Component or feature request** when opening an issue. Describe the
task, show how someone would use the component and explain where the current
options fall short.

For a new component, run `npm run new:component -- <name>` with a lowercase,
hyphenated name. New components start as experimental. Follow the
[component contract](docs/component-contract.md#refining-a-component) for
templates, styles, tests and documentation. Add a working example using the
[Storybook conventions](docs/storybook-conventions.md).

## Commits and pull request titles

Use [Conventional Commits](https://www.conventionalcommits.org/) for commits
and pull request titles. Keep headers and body lines within 100 characters.
Husky runs lint-staged and commitlint. Fix reported errors and keep the hooks
enabled.

```text
fix(accordion): keep focus visible when an answer opens
feat(table): allow row selection
docs: explain how to choose a skin
```

Call out breaking changes in the commit and include migration instructions.
See [how releases work](docs/releasing.md).

## Verify the change

Stop the development server before running a separate build. Run these checks
from the repository root and include any generated changes in your commit.

```sh
npm run tokens:build
npm run components:index
npm run validate
```

Use the [testing guide](docs/testing.md#before-pushing) to pick additional
checks. For a component change, set `PUPPETEER_EXECUTABLE_PATH` to the Chrome
executable and run `npm run a11y`. If Puppeteer downloads Chrome for you,
approve its install script in the project under npm 12. Follow the Accessibility
checklist in the component’s Docs page.

## Get a review

Push your branch to your fork and open a pull request. Fill in the
[review template](.github/PULL_REQUEST_TEMPLATE.md), link the issue and give
reviewers the story, settings and steps to try. List what you tested and any
checks you couldn't run. For skin, color, motion or install changes, ask a
maintainer to add `full-tests` when the pull request is ready.

Fix failing tests and explain any expected differences in the
[visual report](docs/testing.md#review-visual-changes). Request a maintainer's
review and leave visual approval to the reviewer.
