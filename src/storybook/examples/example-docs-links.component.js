/**
 * @file Resolves the component and layout documentation links used by Examples.
 */

import index from '../../components/components.json' with { type: 'json' };

const documentationTitles = {
  cta: 'Components/CTA',
  forms: 'Components/Forms/Kitchen Sink Form',
  'form-input': 'Components/Forms/Form Inputs',
  heading: 'Components/Typography/Heading',
  list: 'Components/Typography/List',
  section: 'Components/Navigation/Section',
  text: 'Components/Typography/Text',
};
const entries = new Map(
  [...index.components, ...index.layouts].map((entry) => [entry.name, entry]),
);

/**
 * Find the Storybook Docs link for a component or layout by its identifier.
 *
 * @param {string} name - Component ID suffix or layout primitive name.
 * @returns {{title: string, href: string}} Documentation title and URL.
 */
export function exampleDocsLink(name) {
  const entry = entries.get(name);
  const title = documentationTitles[name] ?? `${entry.group}/${entry.title}`;
  const id = title.toLowerCase().replaceAll(/[^a-z0-9]+/g, '-');
  return { title: entry.title, href: `./?path=/docs/${id}--docs` };
}
