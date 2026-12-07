/**
 * @file Presents the recipe index and an exact copy of each Twig template.
 */

import { createElement, Fragment } from 'react';
import { exampleDocsLink } from './example-docs-links.component.js';
import { recipeSource } from './sections-source.component.js';
import { recipes } from './sections-recipes.component.js';

/** Slug a recipe's name the same way as its named Storybook Docs entry. */
function recipeDocsId(name) {
  return name.toLowerCase().replaceAll(/[^a-z0-9]+/g, '-');
}

/**
 * Render the index of recipe Docs pages.
 *
 * @returns {object} A list of links to the recipes.
 */
export function RecipeIndex() {
  return createElement(
    'ul',
    null,
    Object.values(recipes).map(({ name }) =>
      createElement(
        'li',
        { key: name },
        createElement(
          'a',
          {
            href: `./?path=/docs/examples-sections--${recipeDocsId(name)}-docs`,
            target: '_top',
          },
          name,
        ),
      ),
    ),
  );
}

/**
 * Render a recipe's source and links to its public component contracts.
 *
 * @param {object} props - Docs block props.
 * @param {string} props.id - Recipe filename without its extension.
 * @returns {object} An accessible source panel and component links.
 */
export function RecipeDocs({ id }) {
  const { name, components } = recipes[id];
  const source = recipeSource(id);
  return createElement(
    Fragment,
    null,
    createElement('h1', null, name),
    createElement(
      'p',
      null,
      createElement(
        'a',
        {
          href: `./?path=/story/examples-sections--${id}`,
          target: '_top',
        },
        `Preview ${name}`,
      ),
      ' or copy its Twig into your theme.',
    ),
    createElement('h2', null, 'Components and layout'),
    createElement(
      'ul',
      null,
      components
        .map(exampleDocsLink)
        .map(({ title, href }) =>
          createElement(
            'li',
            { key: href },
            createElement('a', { href, target: '_top' }, title),
          ),
        ),
    ),
    createElement('h2', null, 'Twig source'),
    createElement(
      'button',
      {
        type: 'button',
        className: 'js-copy-trigger',
        'data-usage': source,
      },
      'Copy Twig',
    ),
    createElement(
      'pre',
      {
        tabIndex: 0,
        role: 'region',
        'aria-label': `${name} Twig source`,
        className: 'sb-recipe-source',
      },
      createElement('code', null, source),
    ),
  );
}
