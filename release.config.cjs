/**
 * @file Semantic Release configuration.
 */

module.exports = {
  tagFormat: '${version}',
  branches: ['main'],
  repositoryUrl: 'https://github.com/emulsify-ds/emulsify-ui-kit.git',
  plugins: [
    ['@semantic-release/commit-analyzer', { preset: 'conventionalcommits' }],
    // The 2.x rollout is a major release even when its PR is squash-merged.
    './config/semantic-release-v2.js',
    [
      '@semantic-release/release-notes-generator',
      {
        // The current notes generator requires the Angular preset's writer API.
        // Parse Conventional Commit headers here too, including the breaking !.
        preset: 'angular',
        parserOpts: {
          headerPattern: /^(\w*)(?:\((.*)\))?!?: (.*)$/,
          breakingHeaderPattern: /^(\w*)(?:\((.*)\))?!: (.*)$/,
          noteKeywords: ['BREAKING CHANGE', 'BREAKING-CHANGE'],
        },
        writerOpts: {
          commitsSort: ['subject', 'scope'],
          // Keep the Angular template in sync. The release tests check the copy.
          mainTemplate: `{{> header}}

{{#if highlights}}{{highlights}}

{{/if}}{{#each commitGroups}}

{{#if title}}
### {{title}}

{{/if}}
{{#each commits}}
{{> commit root=@root}}
{{/each}}

{{/each}}
{{> footer}}
`,
          finalizeContext(context, _options, commits) {
            const highlights = commits
              .filter(({ notes }) => notes.length)
              .map(({ body, footer }) => {
                // An issue reference can move the rest of the body into the footer.
                const text = [body, footer].filter(Boolean).join('\n\n');
                return text.split(/^BREAKING[ -]CHANGE:/im, 1)[0].trim();
              })
              .filter(Boolean)
              .join('\n\n');

            return { ...context, highlights };
          },
        },
      },
    ],
    ['@semantic-release/npm', { npmPublish: false }],
    [
      '@semantic-release/git',
      {
        assets: [
          'package.json',
          'package-lock.json',
          'src/components/components.json',
          'src/components/components.summary.json',
        ],
        message:
          'chore(release): ${nextRelease.version} [skip ci]\n\n${nextRelease.notes}',
      },
    ],
    '@semantic-release/github',
  ],
};
