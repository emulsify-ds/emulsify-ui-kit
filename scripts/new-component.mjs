/**
 * @file Scaffolds kit components, their tests, and their system manifest entries.
 */

import {
  copyFileSync,
  existsSync,
  globSync,
  mkdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

import { dump, load } from 'js-yaml';

import { generateComponentIndexes } from './components-index.mjs';

const schemaUrl =
  'https://git.drupalcode.org/project/drupal/-/raw/HEAD/core/assets/schemas/v1/metadata.schema.json';
const placeholder = (text) => `TODO(scaffold): ${text}`;
const sectionPropNames = [
  'width',
  'colorway',
  'colorway__variation',
  'show_background',
  'spacing',
  'id',
  'container__modifiers',
];

function scaffold({ name, componentPath, group, section, behavior }) {
  const navigation = group === 'Navigation';
  const sourcePath = group ? '../../..' : '../..';
  const block = name.replaceAll('-', '_');
  const title = name
    .split('-')
    .map((part) => part[0].toUpperCase() + part.slice(1))
    .join(' ');
  const behaviorName = `emulsify${title.replaceAll(' ', '')}`;
  const onceKey = `emulsify-${name}`;
  const prop = (key) => `${block}__${key}`;
  const description = placeholder(`Renders ${title.toLowerCase()} content.`);
  const attributes = prop('attributes');
  const innerAttributes = prop('inner_attributes');
  const classes = prop('classes');
  const baseClass = prop('base_class');
  const additionalClasses = prop('additional_classes');
  const nestedClass = `|merge(${prop('blockname')} ? [${baseClass}] : [])`;
  const behaviorClass = behavior ? `|merge(['js-${name}'])` : '';
  const bem = (extraClasses) =>
    `bem(${baseClass}, ${prop('modifiers')}, ${prop('blockname')}, ${extraClasses})`;
  const slot = prop('body_content');
  const slotDescription =
    'Content to display in place of the text prop. Not formatted.';
  const content = prop(navigation ? 'label' : 'text');
  const textExample = `Example ${title.toLowerCase()} content.`;
  const properties = navigation
    ? {}
    : {
        [content]: {
          type: ['string', 'object', 'array', 'null'],
          title: 'Text',
          description: 'Text to display when the body slot is empty.',
          examples: [textExample],
        },
      };
  if (navigation) {
    const base = load(
      readFileSync('src/components/navigation/base/base.component.yml', 'utf8'),
    );
    properties[content] = base.props.properties.base__label;
    properties[prop('items')] = base.props.properties.base__items;
  }
  Object.assign(properties, {
    [baseClass]: {
      type: ['string', 'null'],
      title: 'Base class',
      description:
        'Replaces the component’s own BEM classes for theme styling.',
      default: name,
    },
    [prop('blockname')]: {
      type: ['string', 'null'],
      title: 'Parent block',
      description:
        'Nests the component under a parent BEM block and retains its base class.',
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
  });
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
      group: group ? `Components/${group}` : 'Components',
      status: 'experimental',
      ...(behavior && {
        libraryOverrides: { dependencies: ['core/drupal', 'core/once'] },
      }),
      props: { type: 'object', properties },
      ...(!navigation && {
        slots: {
          [slot]: {
            title: 'Body content',
            description: slotDescription,
          },
        },
      }),
    },
    { noRefs: true },
  );
  const body = navigation
    ? `
{{ include('emulsify-ui-kit:base', {
  base__base_class: ${baseClass},
  base__blockname: ${prop('blockname')},
  base__modifiers: ${prop('modifiers')},
  base__additional_classes: ${additionalClasses}|default([])${behaviorClass},
  base__attributes: ${section ? 'null' : attributes},
  base__label: ${content}|default('Navigation'),
  base__items: ${prop('items')},
}, with_context: false) }}
`
    : `
<div {{ add_attributes(${section ? innerAttributes : attributes}) }}>
  {% block ${slot} %}{{ ${slot}|default(${content}) }}{% endblock %}
</div>
`;
  const rootMarkup = navigation
    ? body
    : `
{% set ${classes} = ${attributes}.class|default([]) %}
{% if ${classes} is not iterable %}
  {% set ${classes} = [${classes}] %}
{% endif %}
{% set ${classes} = ${additionalClasses}|default([])|merge(${classes})${nestedClass}${behaviorClass} %}
{% set ${attributes} = ${attributes}|merge({
  class: ${bem(classes)},
}) %}
${body}`;
  const sectionMarkup = `
{% set ${prop('body_markup')} %}
${
  navigation
    ? ''
    : `  {% set ${innerAttributes} = {
    class: ${bem(`${additionalClasses}|default([])${nestedClass}${behaviorClass}`)},
  } %}
`
}${body
    .trim()
    .split('\n')
    .map((line) => `  ${line}`)
    .join('\n')}
{% endset %}

{{ include('@layout/container/container.twig', {
  container__element: 'section',
  container__attributes: ${attributes},
${sectionPropNames.map((key) => `  ${containerKey(key)}: ${prop(key)},`).join('\n')}
  container__content: ${prop('body_markup')},
}, with_context: false) }}
`;
  const template = `{#
 # ${description}
 #
 # Props:
${Object.entries(properties)
  .map(([key, definition]) => ` # - ${key}: ${definition.description}`)
  .join('\n')}${
    navigation
      ? ''
      : `
 #
 # Slots:
 # - ${slot}: ${slotDescription}`
  }
 #}

{% set ${baseClass} = ${baseClass}|default('${name}') %}
{% set ${attributes} = ${attributes}|default([]) %}
${section ? sectionMarkup : rootMarkup}`;
  const docsText = `## Overview

${description}

### When to use

- ${placeholder('Name a situation where this component helps.')}

### When not to use

- ${placeholder('Name a situation where another choice fits better.')}

## Anatomy & composition

${placeholder(navigation ? `Provide \`${prop('items')}\` to build the links and \`${content}\` to name the landmark.` : `Pass text through \`${content}\` or render body markup in \`${slot}\`.`)}

## Variants

${placeholder(section ? 'Use the Container width, colorway, and spacing props to adapt the section.' : 'The component has a single presentation.')}

## Accessibility

${placeholder('Describe the semantics, keyboard behavior, content requirements, and limits with and without JavaScript.')}

### Testing checklist

- Use the keyboard to check focus order, visible focus, and activation of each control.
- With a screen reader, check reading order, labels, and states.
- At 400% zoom, check that content reflows and remains operable.
- Check text, controls, and focus contrast in light and dark variations.

## Content guidelines

${placeholder('Use concise text and choose semantic markup for composed content.')}

## Integration

${navigation ? 'Supply a menu tree as plain data. Base Navigation renders the landmark and its links.' : `Pass composed markup as the \`${slot}\` variable, or override the declared slot block in an integrating template.`}

### Drupal

Convert caller attributes to a plain map and translate fixed text in the theme. This component supports themes with \`enforce_prop_schemas: true\`.

\`\`\`twig
{{ include('emulsify-ui-kit:${name}', {
  ${attributes}: attributes.toArray(),
  ${content}: '${navigation ? title : textExample}'|t,${navigation ? `\n  ${prop('items')}: menu_items,` : ''}
}, with_context: false) }}
\`\`\`

For an SDC render array, pass \`$attributes->toArray()\` in \`#props['${attributes}']\`.

### WordPress

Pass a plain map for HTML attributes. Translate fixed text with the theme's text domain.

\`\`\`twig
{% include 'emulsify-ui-kit:${name}' with {
  ${attributes}: { id: 'example-${name}' },
  ${content}: __('${navigation ? title : textExample}', 'textdomain'),${navigation ? `\n  ${prop('items')}: menu_items,` : ''}
} only %}
\`\`\`

## Theming

${placeholder('Describe the surrounding color roles and local style hooks the component uses.')}

\${componentStyling('${name}')}

## Changes from 1.x

${placeholder('This component is new in 2.0.')}`;
  const docs = `/**
 * @file Documents ${title} in Storybook.
 */

import { componentStyling } from '${sourcePath}/util/component-docs.js';

export default {
  description: {
    component: \`
${docsText.replaceAll('`', '\\`')}
\`,
  },
};
`;
  const story = `/**
 * @file Presents ${title} examples in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';

import { argsFromSchema } from '${sourcePath}/util/argsFromSchema.js';
${
  section
    ? ''
    : `import { withStorybookContainer } from '${sourcePath}/util/storybookContainer.js';
`
}import {
  createContainerThemeControls,
  createContainerWidthControls,
} from '${sourcePath}/util/storybookContainerControls.js';
import schema from './${name}.component.yml';
import docs from './${name}.docs.js';
import template from './${name}.twig';

const width = createContainerWidthControls({
  componentName: '${title}',
${section ? `  defaultWidth: schema.props.properties.${prop('width')}.default,\n` : ''}});
const theme = createContainerThemeControls({ componentName: '${title}' });
const { ${content}, ...fixture } = argsFromSchema(schema.props);

export default {
  title: 'Components/${group ? `${group}/` : ''}${title}',
  tags: ['autodocs', 'experimental'],
  parameters: { docs },
  render: renderTwig(${
    section
      ? `({ width: sectionWidth, theme: sectionColorway, themeVariation, ...args }) =>
    template({
      ...fixture,
      ...args,
      ${prop('width')}: sectionWidth,
      ${prop('colorway')}: sectionColorway,
      ${prop('colorway__variation')}: themeVariation,
      ${prop('show_background')}: true,
    })`
      : 'withStorybookContainer((args) => template({ ...fixture, ...args }))'
  }),
  args: {
    ...width.args,
    ...theme.args,
    ${content},
  },
  argTypes: {
    ...width.argTypes,
    ...theme.argTypes,
    ${content}: {
      name: '${navigation ? 'Landmark Label' : 'Text'}',
      control: 'text',
      table: { category: 'Content' },
    },
  },
};

export const ${title.replaceAll(' ', '')} = { name: '${title}' };
`;
  const test = `/**
 * @file Verifies ${title} rendering and caller attributes.
 */

import { createTwigTestRenderer } from '${sourcePath}/helpers/twig.js';

const { loadTemplate } = createTwigTestRenderer();
const template = loadTemplate('emulsify-ui-kit:${name}');

test('renders content and keeps caller attributes on the outermost element', () => {
  document.body.innerHTML = template.render({
    ${navigation ? `${prop('items')}: [{ title: 'Example content', url: '/example' }]` : `${content}: 'Example content'`},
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
    ? `  const content = element.querySelector('.${name}');
`
    : ''
}  expect(${section ? 'content' : 'element'}.textContent.trim()).toBe('Example content');
});
`;
  const behaviorSource = `/**
 * @file Drupal.behaviors.${behaviorName} reserves ${onceKey} for .js-${name}.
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

Drupal.behaviors.${behaviorName} = {
  /**
   * Marks new component roots once across Drupal attach calls.
   *
   * @param {Document|DocumentFragment|Element} context - Root of the attachment.
   */
  attach(context) {
    // ${placeholder('Add initialization for the roots returned by once() here.')}
    once('${onceKey}', rootsIn(context));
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
    once.remove('${onceKey}', rootsIn(context));
  },
};
`;
  return {
    files: {
      [`${name}.component.yml`]: metadata,
      [`${name}.twig`]: template,
      [`${name}.scss`]: `@use '${name}-structure';
@use '${name}-skin';
`,
      [`_${name}-structure.scss`]: `@use '${sourcePath}/base' as *;

@include structure {
  // Add layout, behavior, and accessibility rules here.
}
`,
      [`_${name}-skin.scss`]: `// The active skin styles ${title}.
@forward 'emulsify-skin:components/${componentPath}/${name}-skin';
`,
      [`${name}.docs.js`]: docs,
      [`${name}.stories.js`]: story,
      ...(behavior && { [`${name}.js`]: behaviorSource }),
    },
    test,
    skinModule: `// Add the skin styles for ${title} here.\n`,
  };
}

function writeScaffold(componentPath, section, behavior) {
  const [parent, name] = componentPath.includes('/')
    ? componentPath.split('/')
    : [null, componentPath];
  const group = parent ? parent[0].toUpperCase() + parent.slice(1) : null;
  const manifestPath = resolve('system.emulsify.json');
  const componentRoot = resolve('src/components');
  const componentDirectory = join(componentRoot, componentPath);
  const testDirectory = resolve('tests/components', componentPath);
  const lock = resolve('.new-component.lock');
  const created = [];

  // Serialize scaffold, manifest, and index updates.
  mkdirSync(lock);
  try {
    const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
    const { components } = manifest.variants.find(({ platform }) =>
      platform.split('||').some((name) => name.trim() === 'drupal'),
    );
    if (
      components.some((entry) => entry.name === componentPath) ||
      existsSync(componentDirectory) ||
      existsSync(testDirectory) ||
      globSync('**/*.component.yml', { cwd: componentRoot }).some(
        (file) => basename(file) === `${name}.component.yml`,
      )
    ) {
      throw new Error(
        `A component or test named "${componentPath}" already exists.`,
      );
    }

    const { files, test, skinModule } = scaffold({
      name,
      componentPath,
      group,
      section,
      behavior,
    });
    for (const directory of [componentDirectory, testDirectory]) {
      mkdirSync(directory, { recursive: Boolean(parent) });
      created.push(directory);
    }
    for (const [filename, source] of Object.entries(files)) {
      writeFileSync(join(componentDirectory, filename), source);
    }
    writeFileSync(join(testDirectory, `${name}.test.js`), test);
    for (const manifest of globSync('*/skin.json', { cwd: 'src/skins' })) {
      const skinDirectory = join('src/skins', dirname(manifest));
      const directory = join(skinDirectory, 'components', componentPath);
      const firstCreated = mkdirSync(directory, { recursive: true });
      if (firstCreated) created.push(firstCreated);
      const module = join(directory, `_${name}-skin.scss`);
      writeFileSync(module, skinModule, { flag: 'wx' });
      created.push(module);
    }

    components.push({
      name: componentPath,
      structure: 'components',
      dependency: parent === 'navigation' ? ['navigation/base'] : [],
    });
    components.sort((a, b) => a.name.localeCompare(b.name));
    const pendingManifest = join(lock, 'system.emulsify.json');
    writeFileSync(pendingManifest, `${JSON.stringify(manifest, null, 2)}\n`);
    const indexes = Object.entries(generateComponentIndexes()).map(
      ([path, content]) => {
        const pending = join(lock, basename(path));
        const previous = existsSync(path)
          ? join(lock, `previous-${basename(path)}`)
          : null;
        writeFileSync(pending, content);
        if (previous) copyFileSync(path, previous);
        return { path, pending, previous };
      },
    );
    const replaced = [];
    try {
      for (const index of indexes) {
        renameSync(index.pending, index.path);
        replaced.push(index);
      }
      renameSync(pendingManifest, manifestPath);
    } catch (error) {
      for (const { path, previous } of replaced.reverse()) {
        if (previous) renameSync(previous, path);
        else rmSync(path);
      }
      throw error;
    }
  } catch (error) {
    for (const path of created.reverse()) rmSync(path, { recursive: true });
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
  const [componentPath] = positionals;
  if (
    positionals.length !== 1 ||
    !/^(?:(?:navigation|forms)\/)?[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/.test(
      componentPath,
    )
  ) {
    throw new Error(
      'Usage: npm run new:component -- [navigation/|forms/]<lowercase-kebab-case-name> [--section] [--behavior]',
    );
  }
  writeScaffold(componentPath, values.section, values.behavior);
  console.log(
    `Created src/components/${componentPath} and tests/components/${componentPath}.`,
  );
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
