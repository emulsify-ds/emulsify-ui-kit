/**
 * @file Renders reusable section recipes in Storybook.
 */

import { renderTwig } from '@emulsify/core/storybook';
import { withStorybookContainer } from '../../util/storybookContainer.js';
import { createContainerThemeControls } from '../../util/storybookContainerControls.js';
import { loadStorybookIcons } from '../../util/storybookIcons.js';
import { recipes } from './sections-recipes.component.js';
import articleList from './sections/article-list.twig';
import contact from './sections/contact.twig';
import emptyResults from './sections/empty-results.twig';
import faq from './sections/faq.twig';
import features from './sections/features.twig';
import logoGrid from './sections/logo-grid.twig';
import newsletterSignUp from './sections/newsletter-sign-up.twig';
import notFound from './sections/not-found.twig';
import serverError from './sections/server-error.twig';
import testimonials from './sections/testimonials.twig';
import '../../components/accordion/accordion.js';
import '../../components/cta/cta.js';
import '../../components/forms/forms.js';
import '../../components/forms/form-input/form-input.js';
import '../../components/forms/search/search.js';
import '../../components/navigation/base/base.js';
import '../../components/slider/slider.js';

const theme = createContainerThemeControls({ componentName: 'Section' });

export default {
  title: 'Examples/Sections',
  tags: ['!autodocs'],
  args: theme.args,
  argTypes: theme.argTypes,
};

/**
 * Preview one recipe with the Storybook canvas theme around its Twig.
 *
 * @param {string} id - Recipe filename without the extension.
 * @param {function(object): string} template - The compiled recipe template.
 * @param {string[]} icons - Icons to preload before rendering the preview.
 * @returns {object} A Storybook story.
 */
function recipeStory(id, template, icons = []) {
  return {
    name: recipes[id].name,
    loaders: icons.length ? [() => loadStorybookIcons(icons)] : [],
    render: renderTwig(
      withStorybookContainer(template, {
        componentWidth: 'full',
        spacing: 'none',
      }),
    ),
  };
}

export const FAQ = recipeStory('faq', faq, ['chevron-down']);
export const Features = recipeStory('features', features);
export const Contact = recipeStory('contact', contact, ['mail']);
export const NewsletterSignUp = {
  ...recipeStory('newsletter-sign-up', newsletterSignUp, [
    'arrow-right',
    'mail',
  ]),
  name: 'Newsletter Sign-Up',
};
export const LogoGrid = recipeStory('logo-grid', logoGrid);
export const Testimonials = recipeStory('testimonials', testimonials, [
  'arrow-left',
  'arrow-right',
]);
export const ArticleList = recipeStory('article-list', articleList);
export const EmptyResults = recipeStory('empty-results', emptyResults);
export const NotFound = {
  ...recipeStory('not-found', notFound, ['search', 'arrow-right']),
  name: '404 Page',
};
export const ServerError = {
  ...recipeStory('server-error', serverError, ['search', 'arrow-right']),
  name: '500 Page',
};
