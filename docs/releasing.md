# Releasing Emulsify UI Kit

## Versioning

The Release workflow runs when changes are pushed or merged into `main`.
Conventional commits determine the next version. `fix:` creates a patch,
`feat:` creates a minor release, and `feat!:` or a `BREAKING CHANGE:` footer
creates a major release. Other commit types do not create a release by themselves.
For squash merges, use a conventional commit as the pull request title and keep
any breaking change footer in the squash commit message.

The first 2.0 release creates `2.0.0`, regardless of its merge
commit title. Its one-time release plugin requests a major release while the last
tag is below 2.0.0 and verifies that the result is exactly `2.0.0`. Once that tag
exists, subsequent releases follow conventional commits normally. The bootstrap
plugin can then be removed from `release.config.cjs`.

Before tagging, `@semantic-release/exec` runs `npm version` without creating a
Git tag. The version script rebuilds both component indexes, even when the
branch already has the calculated version. `@semantic-release/git` commits
changes to `package.json`, `package-lock.json` and both indexes on `main` as
`chore(release): VERSION [skip ci]`. The kit publishes only on GitHub.

Configure a repository Actions secret named `RELEASE_TOKEN` with repository
contents, issues, and pull requests write access and permission to bypass `main`'s
required pull request review. The existing branch protection exempts
administrators, so a token owned by an administrator can push the version commit. The workflow uses this token
for checkout, the version commit, tags, and the GitHub release. It falls back to
`GITHUB_TOKEN` for repositories whose rules already permit the workflow token.

## Publish your own copy on GitHub Pages

Fork this repository. In your fork, go to **Settings → Pages** and choose **GitHub Actions** as the source. Open the **Actions** tab and enable workflows. Select **Deploy Emulsify site to Pages** and run it on the default branch.
