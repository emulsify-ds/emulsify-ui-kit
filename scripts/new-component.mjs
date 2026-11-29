/**
 * @file Scaffolds kit components, their tests, and their system manifest entries.
 */

import {
  existsSync,
  globSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

import { dump, load } from 'js-yaml';

const schemaUrl =
  'https://git.drupalcode.org/project/drupal/-/raw/HEAD/core/assets/schemas/v1/metadata.schema.json';
const sectionPropNames = [
  'width',
  'theme',
  'theme__variation',
  'bg_color',
  'spacing',
  'id',
  'container__modifiers',
];

function scaffold(name, section, behavior) {
  const block = name.replaceAll('-', '_');
  const title = name
    .split('-')
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join(' ');
  const prop = (key) => `${block}__${key}`;
  const description = `Renders ${title.toLowerCase()} content.`;
  const attributes = prop('attributes');
  const innerAttributes = prop('inner_attributes');
  const classes = prop('classes');
  const baseClass = prop('base_class');
  const additionalClasses = prop('additional_classes');
  const behaviorClass = behavior ? `|merge(['js-${name}'])` : '';
  const bem = (extraClasses) =>
    `bem(${baseClass}, ${prop('modifiers')}, ${prop('blockname')}, ${extraClasses})`;
  const slot = prop('body_content');
  const properties = {
    [prop('text')]: {
      type: ['string', 'object', 'array', 'null'],
      title: 'Text',
      description: 'Text to display when the body slot is empty.',
      examples: [`Example ${title.toLowerCase()} content.`],
    },
    [baseClass]: {
      type: ['string', 'null'],
      title: 'Base class',
      description: 'BEM base class for the component.',
      default: name,
    },
    [prop('blockname')]: {
      type: ['string', 'null'],
      title: 'Parent block',
      description: 'Optional parent BEM block name.',
    },
    [prop('modifiers')]: {
      type: ['array', 'null'],
      title: 'Modifiers',
      description: 'BEM modifiers for the component.',
      items: { type: 'string' },
    },
    [additionalClasses]: {
      type: ['array', 'null'],
      title: 'Additional classes',
      description: 'Extra class names for the component.',
      items: { type: 'string' },
    },
    [attributes]: {
      type: ['object', 'null'],
      title: 'Attributes',
      description: 'Plain map of caller attributes for the outermost element.',
    },
  };
  const containerKey = (key) =>
    `container__${key === 'container__modifiers' ? 'modifiers' : key}`;
  if (section) {
    const container = load(
      readFileSync('src/layout/container/container.yml', 'utf8'),
    );
    for (const key of sectionPropNames) {
      properties[prop(key)] = container.props.properties[containerKey(key)];
    }
  }
  const metadata = dump(
    {
      $schema: schemaUrl,
      name: title,
      description,
      group: 'Components',
      status: 'experimental',
      ...(behavior && {
        libraryOverrides: { dependencies: ['core/drupal', 'core/once'] },
      }),
      props: { type: 'object', properties },
      slots: {
        [slot]: {
          title: 'Body content',
          description: 'Content to display in place of the text prop.',
        },
      },
    },
    { noRefs: true },
  );
  const body = `
<div {{ add_attributes(${section ? innerAttributes : attributes}) }}>
  {% block ${slot} %}{{ ${prop('text')} }}{% endblock %}
</div>
`;
  const rootMarkup = `
{% set ${classes} = ${attributes}.class|default([]) %}
{% if ${classes} is not iterable %}
  {% set ${classes} = [${classes}] %}
{% endif %}
{% set ${classes} = ${additionalClasses}|default([])|merge(${classes})${behaviorClass} %}
{% set ${attributes} = ${attributes}|merge({
  class: ${bem(classes)},
}) %}
${body}`;
  const sectionMarkup = `
{% set ${prop('body_markup')} %}
  {% set ${innerAttributes} = {
    class: ${bem(`${additionalClasses}|default([])${behaviorClass}`)},
  } %}
${body
  .trim()
  .split('\n')
  .map((line) => `  ${line}`)
  .join('\n')}
{% endset %}

{% embed '@layout/container/container.twig' with {
  container__element: 'section',
  container__attributes: ${attributes},
${sectionPropNames.map((key) => `  ${containerKey(key)}: ${prop(key)},`).join('\n')}
  ${prop('body_markup')}: ${prop('body_markup')},
} only %}
  {% block container__content %}{{ ${prop('body_markup')} }}{% endblock %}
{% endembed %}
`;
  const template = `{#
 # ${description}
 # Props:
${Object.entries(properties)
  .map(([key, definition]) => ` # - ${key}: ${definition.description}`)
  .join('\n')}
 # Slot:
 # - ${slot}: Custom body markup.
 #}

{% set ${baseClass} = ${baseClass}|default('${name}') %}
{% set ${attributes} = ${attributes}|default([]) %}
${section ? sectionMarkup : rootMarkup}`;
  const docsText = `## Overview

${description}

## Anatomy & composition

Pass text through \`${prop('text')}\` or render body markup in \`${slot}\`.

## Variants

${section ? 'Use the container width, theme, and spacing props to adapt the section.' : 'The component has a single presentation.'}

## Accessibility

Describe the component's semantics, keyboard behavior, and content requirements. Explain the experience without JavaScript and note any limitations the integrator should test.

### Testing checklist

- Use the keyboard to check focus order, visible focus, and activation of each control.
- With a screen reader, check reading order, labels, and states.
- At 400% zoom, check that content reflows and remains operable.
- Check text, controls, and focus contrast in light and dark themes.

## Content guidelines

Use concise text and choose semantic markup for composed content.

## Integration

### Drupal

Convert caller attributes to a plain map and translate fixed text in the theme.

\`\`\`twig
{{ include('@components/${name}/${name}.twig', {
  ${attributes}: attributes.toArray(),
  ${prop('text')}: 'Example ${title.toLowerCase()} content.'|t,
}, with_context: false) }}
\`\`\`

For an SDC render array, pass \`$attributes->toArray()\` in \`#props['${attributes}']\`.

### WordPress

Pass a plain map for HTML attributes. Translate fixed text with the theme's text domain.

\`\`\`twig
{% include 'project_machine_name:${name}' with {
  ${attributes}: { id: 'example-${name}' },
  ${prop('text')}: __('Example ${title.toLowerCase()} content.', 'textdomain'),
} only %}
\`\`\`

## Theming

The component inherits the surrounding color roles. Use the Base Sass API for local styles.

## Changes from 1.x

This component is new in 2.0.`;
  const docs = `/**
 * @file Documents ${title} in Storybook.
 */

export default {
  description: {
    component: \`
${docsText.replaceAll('`', '\\`')}
\`,
  },
};
`;
  const controls = [
    ['width', 'width', 'width'],
    ['theme', 'theme', 'theme'],
    ['theme__variation', 'theme', 'themeVariation'],
  ];
  const storyControls = (field) =>
    section
      ? controls
          .map(
            ([key, source, property]) =>
              `    ${prop(key)}: ${source}.${field}.${property},`,
          )
          .join('\n')
      : `    ...width.${field},\n    ...theme.${field},`;
  const story = `/**
 * @file Presents ${title} examples in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';

import { argsFromSchema } from '../../util/argsFromSchema.js';
${
  section
    ? ''
    : `import { withStorybookContainer } from '../../util/storybookContainer.js';
`
}import {
  createContainerThemeControls,
  createContainerWidthControls,
} from '../../util/storybookContainerControls.js';
import schema from './${name}.component.yml';
import docs from './${name}.docs.js';
import template from './${name}.twig';

const width = createContainerWidthControls();
const theme = createContainerThemeControls();

export default {
  title: 'Components/${title}',
  tags: ['autodocs'],
  parameters: { docs },
  render: renderTwig(${section ? 'template' : 'withStorybookContainer(template)'}),
  args: {
    ...argsFromSchema(schema.props),
${storyControls('args')}
  },
  argTypes: {
${storyControls('argTypes')}
  },
};

export const Default = {};
`;
  const sectionSetup = `
twig.extendFunction(
  'include',
  createTwigIncludeFunction(
    (path) => (props) => twig.twig({ ref: path }).render(props),
  ),
);
for (const layout of ['container', 'placeholder']) {
  const path = layout + '/' + layout + '.twig';
  loadTemplate('src/layout/' + path, '@layout/' + path);
}
`;
  const test = `/**
 * @file Verifies ${title} rendering and caller attributes.
 */

import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { URL } from 'node:url';

import { registerTwigExtensions } from '@emulsify/core/extensions/twig';
${
  section
    ? `import { createTwigIncludeFunction } from '@emulsify/core/storybook/twig/include-function';
`
    : ''
}
const require = createRequire(import.meta.url);
const requireCore = createRequire(
  require.resolve('@emulsify/core/package.json'),
);
const twig = registerTwigExtensions(requireCore('twig').factory());
const root = new URL('../../../', import.meta.url);
const loadTemplate = (path${section ? ', id' : ''}) =>
  twig.twig({
${section ? '    id,\n' : ''}    data: readFileSync(new URL(path, root), 'utf8'),
${section ? '    allowInlineIncludes: true,\n' : ''}    rethrow: true,
  });
${section ? sectionSetup : ''}const name = '${name}';
const template = loadTemplate('src/components/' + name + '/' + name + '.twig');

test('renders content and keeps caller attributes on the outermost element', () => {
  document.body.innerHTML = template.render({
    ${prop('text')}: 'Example content',
    ${attributes}: {
      id: 'example-component',
      class: 'contextual-region',
      'data-example': 'value',
    },
  });

  const element = document.body.firstElementChild;
  expect(element.id).toBe('example-component');
  expect(element.dataset.example).toBe('value');
  expect(element.classList.contains('contextual-region')).toBe(true);
${
  section
    ? `  const content = element.querySelector('.' + name);
`
    : ''
}  expect(${section ? 'content' : 'element'}.textContent.trim()).toBe('Example content');
});
`;
  const behaviorSource = `/**
 * @file Reserves a once key for .js-${name} in Drupal's behavior lifecycle.
 */

const selector = '.js-${name}';

/**
 * Finds component roots within a lifecycle update.
 *
 * @param {Document|DocumentFragment|Element} context - Root of the Drupal update.
 * @returns {Element[]|NodeListOf<Element>} Matching roots in the context.
 */
function rootsIn(context) {
  const descendants = context.querySelectorAll(selector);
  // An Ajax fragment can be a component root itself.
  return context.matches?.(selector) ? [context, ...descendants] : descendants;
}

Drupal.behaviors.${block} = {
  /**
   * Marks new component roots once across Drupal attach calls.
   *
   * @param {Document|DocumentFragment|Element} context - Root of the attachment.
   */
  attach(context) {
    // Add initialization for the roots returned by once() here.
    once('${name}', rootsIn(context));
  },

  /**
   * Releases the once key when Drupal unloads component markup.
   *
   * @param {Document|DocumentFragment|Element} context - Root being detached.
   * @param {object} settings - Settings supplied by Drupal.
   * @param {string} trigger - Reason for the detach call.
   */
  detach(context, settings, trigger) {
    // A move keeps the existing attachment.
    if (trigger !== 'unload') return;
    once.remove('${name}', rootsIn(context));
  },
};
`;
  return {
    files: {
      [`${name}.component.yml`]: metadata,
      [`${name}.twig`]: template,
      [`${name}.scss`]: `@use '../../base' as *;
`,
      [`${name}.docs.js`]: docs,
      [`${name}.stories.js`]: story,
      ...(behavior && { [`${name}.js`]: behaviorSource }),
    },
    test,
  };
}

function writeScaffold(name, section, behavior) {
  const manifestPath = resolve('system.emulsify.json');
  const componentRoot = resolve('src/components');
  const componentDirectory = join(componentRoot, name);
  const testDirectory = resolve('tests/components', name);
  const lock = resolve('.new-component.lock');
  const created = [];

  // Serialize manifest updates and replace the manifest only after writing the scaffold.
  mkdirSync(lock);
  try {
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
    const { components } = manifest.variants.find(({ platform }) =>
      platform.split('||').some((name) => name.trim() === 'drupal'),
    );
    if (
      components.some((entry) => entry.name === name) ||
      existsSync(componentDirectory) ||
      existsSync(testDirectory) ||
      globSync('**/*.component.yml', { cwd: componentRoot }).some(
        (file) => basename(file) === `${name}.component.yml`,
      )
    ) {
      throw new Error(`A component or test named "${name}" already exists.`);
    }

    const { files, test } = scaffold(name, section, behavior);
    for (const directory of [componentDirectory, testDirectory]) {
      mkdirSync(directory);
      created.push(directory);
    }
    for (const [filename, source] of Object.entries(files)) {
      writeFileSync(join(componentDirectory, filename), source);
    }
    writeFileSync(join(testDirectory, `${name}.test.js`), test);

    components.push({ name, structure: 'components', dependency: [] });
    components.sort((a, b) => a.name.localeCompare(b.name));
    const pendingManifest = join(lock, 'system.emulsify.json');
    writeFileSync(pendingManifest, `${JSON.stringify(manifest, null, 2)}\n`);
    renameSync(pendingManifest, manifestPath);
  } catch (error) {
    for (const directory of created) rmSync(directory, { recursive: true });
    throw error;
  } finally {
    rmSync(lock, { recursive: true });
  }
}

try {
  const { positionals, values } = parseArgs({
    allowPositionals: true,
    options: {
      section: { type: 'boolean' },
      behavior: { type: 'boolean' },
    },
  });
  const [name] = positionals;
  if (
    positionals.length !== 1 ||
    !/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(name)
  ) {
    throw new Error(
      'Usage: npm run new:component -- <lowercase-kebab-case-name> [--section] [--behavior]',
    );
  }
  writeScaffold(name, values.section, values.behavior);
  console.log(`Created src/components/${name} and tests/components/${name}.`);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
