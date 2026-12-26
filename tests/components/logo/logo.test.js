/**
 * @file Verifies Logo rendering and supported inputs.
 */

import { createTwigTestRenderer } from '../../helpers/twig.js';

const { loadTemplate } = createTwigTestRenderer();
const template = loadTemplate('emulsify-ui-kit:logo');

function renderLogo(props) {
  document.body.innerHTML = template.render(props);
  return document.body.firstElementChild;
}

test('renders an image with alternative text and intrinsic dimensions', () => {
  const logo = renderLogo({
    logo__src: '/assets/logo.svg',
    logo__alt: 'Emulsify UI Kit',
    logo__width: 175,
    logo__height: 60,
    logo__attributes: { id: 'branding', class: 'example' },
    logo__blockname: 'header',
  });

  expect(logo.matches('#branding.logo.header__logo.example')).toBe(true);
  const imageElement = logo.querySelector('img.logo__image');
  expect(imageElement.getAttribute('src')).toBe('/assets/logo.svg');
  expect(imageElement.alt).toBe('Emulsify UI Kit');
  expect(imageElement.width).toBe(175);
  expect(imageElement.height).toBe(60);
  expect(logo.querySelector('a, #branding, .example')).toBeNull();
});

test('uses the image alt text to name its optional link', () => {
  const logo = renderLogo({
    logo__src: '/assets/logo.svg',
    logo__alt: 'Emulsify UI Kit home',
    logo__url: '/',
    logo__modifiers: ['header'],
  });

  expect(logo.matches('.logo--header')).toBe(true);
  const link = logo.querySelector('a.logo__link');
  expect(link.getAttribute('href')).toBe('/');
  expect(link.querySelector('img').alt).toBe('Emulsify UI Kit home');
});

test('omits a missing text alternative and avoids unsupported link schemes', () => {
  expect(
    renderLogo({ logo__src: '/assets/logo.svg', logo__alt: ' ' }),
  ).toBeNull();
  const logo = renderLogo({
    logo__src: '/assets/logo.svg',
    logo__alt: 'Emulsify UI Kit',
    logo__url: 'javascript:void(0)',
  });

  expect(logo.querySelector('img')).not.toBeNull();
  expect(logo.querySelector('a')).toBeNull();
});
