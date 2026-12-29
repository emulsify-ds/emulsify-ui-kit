# Agent workflow facts

## Confirm scope before editing

Honor the user's explicit stop conditions. Stop and ask when repository instructions still conflict after applying the user's task-specific direction, or when a required destructive action lacks authorization. Cite the conflicting instructions or the action that needs a decision. Routine implementation choices can proceed within the requested scope.

## Triage familiar failures

- For markup that works in Storybook and fails in a consuming theme, check the [renderer differences](../twig-conventions.md#renderer-differences). A passing preview establishes how Twig.js renders the example. Verify the actual integration before reporting a Drupal result.
- For a newly added behavior or story that stays inert, check [asset attachment and build paths](../javascript.md#build-and-attach) and [Storybook discovery](../storybook-conventions.md).
- Work from source when a generated asset or index disagrees with it. Find the regeneration command under [Setup and commands](../../AGENTS.md#setup-and-commands) and verify the regenerated result.

Temporary Markdown-only workflow check.

A second push should replace the running check.

Validate the revised workflow base.

Verify the summary for intentionally skipped jobs.
