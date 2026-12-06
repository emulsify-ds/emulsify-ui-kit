/**
 * @file Resolves a component's documentation notice from the generated index.
 */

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
