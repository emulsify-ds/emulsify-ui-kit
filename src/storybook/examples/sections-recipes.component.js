/**
 * @file Names the section recipes and the public interfaces their Twig uses.
 */

export const recipes = {
  faq: {
    name: 'FAQ',
    components: ['heading', 'accordion', 'container'],
  },
  features: {
    name: 'Features',
    components: ['media-box', 'container', 'grid'],
  },
  contact: {
    name: 'Contact',
    components: [
      'text-with-media',
      'detail-list',
      'forms',
      'form-input',
      'cta',
      'container',
      'grid',
    ],
  },
  'newsletter-sign-up': {
    name: 'Newsletter Sign-Up',
    components: ['callout', 'forms', 'form-input', 'cta', 'container'],
  },
  'logo-grid': {
    name: 'Logo Grid',
    components: ['logo', 'container', 'grid'],
  },
  testimonials: {
    name: 'Testimonials',
    components: ['slider', 'pull-quote'],
  },
  'article-list': {
    name: 'Article List',
    components: ['teaser', 'pager', 'container', 'grid'],
  },
  'empty-results': {
    name: 'Empty Results',
    components: ['heading', 'text', 'cta', 'container', 'grid'],
  },
  'not-found': {
    name: '404 Page',
    components: [
      'page-title',
      'text',
      'search',
      'link-group',
      'container',
      'grid',
    ],
  },
  'server-error': {
    name: '500 Page',
    components: [
      'page-title',
      'text',
      'search',
      'link-group',
      'container',
      'grid',
    ],
  },
};
