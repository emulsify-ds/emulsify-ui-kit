/**
 * @file Verifies the generated component documentation.
 */

import {
  componentStatusNotice,
  componentStyling,
} from '../../src/util/component-docs.js';

const components = [
  {
    name: 'example',
    path: 'src/components/navigation/example',
    status: 'experimental',
  },
  {
    name: 'retiring',
    path: 'src/components/retiring',
    status: 'deprecated',
    replacement: 'Example',
  },
  {
    name: 'removed',
    path: 'src/components/removed',
    status: 'obsolete',
  },
  {
    name: 'established',
    path: 'src/components/established',
    status: 'stable',
  },
];

test('explains experimental changes and where they are recorded', () => {
  expect(
    componentStatusNotice(
      components,
      './src/components/navigation/example/example.stories.js',
    ),
  ).toEqual({
    label: 'Experimental',
    description: expect.stringMatching(/minor release.*release notes/u),
  });
});

test('names a deprecated component’s replacement and removal timeline', () => {
  expect(
    componentStatusNotice(
      components,
      '/kit/src/components/retiring/retiring.stories.js',
    ),
  ).toEqual({
    label: 'Deprecated',
    description: expect.stringMatching(/next major release.*Use Example/u),
  });
});

test('describes obsolete components as removed', () => {
  expect(
    componentStatusNotice(
      components,
      './src/components/removed/removed.stories.js',
    ),
  ).toEqual({
    label: 'Obsolete',
    description: 'This component has been removed.',
  });
});

test.each([
  './src/components/established/established.stories.js',
  './src/components/example/example.stories.js',
  './src/base/example/example.stories.js',
])('omits the notice for stable or unrelated stories in %s', (storyFile) => {
  expect(componentStatusNotice(components, storyFile)).toBeNull();
});

test('groups the Offcanvas selectors, defaults, and fixed hooks', () => {
  const markdown = componentStyling('offcanvas');
  expect(markdown).toMatch(/^### Styling API\n/);
  expect(markdown).toContain('`offcanvas__base_class`');
  expect(markdown).toContain('| Block class | `.offcanvas` |');
  expect(markdown).toContain('| Element class | `.offcanvas__dialog` |');
  expect(markdown).toContain(
    '| Data attribute | `data-offcanvas-type` | `modal`, `pane` |',
  );
  expect(markdown).toContain(
    '| Structure hook | `--offcanvas-modal-width` | `var(--local-offcanvas-modal-width, 48rem)`',
  );
  expect(markdown).toContain('| Behavior hook | `.js-offcanvas__dialog` |');
  expect(markdown.indexOf('| Custom property')).toBeLessThan(
    markdown.indexOf('| Behavior hook'),
  );
});

test('reads shared classes from internal components and styling for layouts', () => {
  expect(componentStyling('base')).toContain('| Shared class | `.base-menu` |');
  expect(componentStyling('container', 'layouts')).toContain(
    '| Block class | `.container` |',
  );
});
