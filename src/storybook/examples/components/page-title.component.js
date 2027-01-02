/**
 * @file Composes the public page-title previews.
 */

import { argsFromSchema } from '../../../util/argsFromSchema.js';
import imageSchema from '../../../components/image/image.component.yml';
import image from '../../../components/image/image.twig';
import breadcrumbs from '../../../components/navigation/breadcrumbs/breadcrumbs.twig';

const breadcrumbsItems = [
  { text: 'Home', url: '/' },
  { text: 'Collections', url: '/collections' },
  { text: 'Explore the film collection' },
];
const mediaImage = {
  ...argsFromSchema(imageSchema.props),
  image__caption: 'A camera from the collection.',
  image__credit: null,
};

export const renderImage = () => image(mediaImage);
export const renderBreadcrumbs = () =>
  breadcrumbs({ breadcrumbs__items: breadcrumbsItems });
