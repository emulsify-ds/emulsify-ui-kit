/**
 * @file Builds component documentation from the generated index.
 */

import componentIndex from '../components/components.json' with { type: 'json' };

/**
 * Describes the maturity of the component that owns a Storybook story file.
 *
 * @param {Array<object>} components - Entries from the generated component index.
 * @param {string} storyFile - Storybook's path to the CSF file.
 * @returns {{label: string, description: string}|null} Notice text for a non-stable component.
 */
export function componentStatusNotice(components, storyFile) {
  const source = `/${storyFile.replaceAll('\\', '/')}`;
  const component = components.find(
    /**
     * Matches by file path so story titles can differ from component names.
     *
     * @param {object} entry - The published component entry.
     * @param {string} entry.name - The component's local identifier.
     * @param {string} entry.path - The component's source directory.
     * @returns {boolean} Whether the entry owns the story.
     */
    ({ name, path }) => source.endsWith(`/${path}/${name}.stories.js`),
  );

  switch (component?.status) {
    case 'experimental':
      return {
        label: 'Experimental',
        description:
          'Props, markup, and styles can change in a minor release. The release notes describe those changes.',
      };
    case 'deprecated':
      return {
        label: 'Deprecated',
        description: `This component still works and will be removed in the next major release. Use ${component.replacement} for new work.`,
      };
    case 'obsolete':
      return {
        label: 'Obsolete',
        description: 'This component has been removed.',
      };
    default:
      return null;
  }
}

/**
 * Wraps a selector or a value in inline code for a Markdown table cell.
 *
 * @param {string} value - Text to display as code.
 * @returns {string} Code span with table separators escaped.
 */
function tableCode(value) {
  const text = value.replace(/[ \t]*\r?\n[ \t]*/g, ' ');
  return `\`${(text || '""').replaceAll('|', '\\|')}\``;
}

/**
 * Lists the source-defined styling API in a component or layout Docs module.
 *
 * @param {string} name - Local component or layout name.
 * @param {'components'|'layouts'} [group] - Index group to read.
 * @returns {string} Markdown subsection for the end of Theming.
 */
export function componentStyling(name, group = 'components') {
  /**
   * Finds the entry that owns the Docs module.
   *
   * @param {object} entry - Generated index entry.
   * @returns {boolean} Whether the entry belongs to the module.
   */
  const matchesName = (entry) => entry.name === name;
  const styling = componentIndex[group]?.find(matchesName)?.styling;
  if (!styling) {
    throw new Error(
      `Missing styling API for ${group}/${name}. Run npm run components:index.`,
    );
  }

  const lines = [
    '### Styling API',
    '',
    `Set \`${name.replaceAll('-', '_')}__base_class\` to rename the BEM classes. The \`js-\` hooks stay fixed. Reserve them for JavaScript and keep them unchanged. Style the component with its classes, data attributes, and custom properties.`,
    '',
    '| Kind | Name | Values or default |',
    '| --- | --- | --- |',
  ];
  const classGroups = [
    ['Block class', styling.block ? [styling.block] : []],
    ['Element class', styling.elements],
    ['Shared class', styling.sharedClasses],
    ['Modifier class', styling.modifiers],
  ];
  for (const [kind, classes] of classGroups) {
    for (const className of classes) {
      lines.push(`| ${kind} | ${tableCode(`.${className}`)} | |`);
    }
  }
  for (const [attribute, values] of Object.entries(styling.dataAttributes)) {
    const value = values.length
      ? values.map(tableCode).join(', ')
      : 'No fixed value';
    lines.push(`| Data attribute | ${tableCode(attribute)} | ${value} |`);
  }
  for (const [property, defaults] of Object.entries(styling.customProperties)) {
    const value = [defaults].flat().map(tableCode).join(', ');
    const skins = styling.customPropertySkins?.[property] ?? [];
    const readers = skins.length
      ? ` · Skins ${skins.map(tableCode).join(', ')}`
      : '';
    const layer = styling.customPropertyLayers?.[property];
    const kind =
      layer === 'structure'
        ? 'Structure hook'
        : layer === 'skin'
          ? 'Skin hook'
          : 'Custom property';
    lines.push(`| ${kind} | ${tableCode(property)} | ${value}${readers} |`);
  }
  for (const hook of styling.hooks) {
    lines.push(`| Behavior hook | ${tableCode(`.${hook}`)} | |`);
  }
  return lines.join('\n');
}
