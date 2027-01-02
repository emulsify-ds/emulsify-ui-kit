/**
 * @file Derives Storybook's initial arguments from component schema properties.
 */

/**
 * Select the first example or explicit default for each component prop.
 *
 * @param {object} [props] - The schema's props object or properties map.
 * @returns {Record<string, *>} Initial story values keyed by prop name.
 */
export function argsFromSchema(props) {
  const properties = props?.properties ?? props ?? {};

  return Object.fromEntries(
    Object.entries(properties).flatMap(
      /**
       * Resolve one schema entry to zero or one story arguments.
       *
       * @param {Array} entry - Property name and its schema metadata.
       * @param {string} entry."0" - Property name used as the Storybook arg key.
       * @param {object} entry."1" - Schema that provides examples and a default.
       * @returns {Array} A name and value pair wrapped in an array or an empty array.
       */
      ([name, schema]) => {
        const example = Array.isArray(schema?.examples)
          ? schema.examples[0]
          : undefined;

        // Undefined is the only missing example value so false and null can be previewed.
        if (example !== undefined) return [[name, example]];
        if (schema && Object.hasOwn(schema, 'default')) {
          return [[name, schema.default]];
        }

        return [];
      },
    ),
  );
}
