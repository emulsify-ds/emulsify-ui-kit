/**
 * @file Verifies Gallery structure, defaults and item properties.
 */

import { readFileSync } from 'node:fs';
import { load } from 'js-yaml';
import { createTwigTestRenderer } from '../../helpers/twig.js';

const { loadTemplate } = createTwigTestRenderer();
const template = loadTemplate('emulsify-ui-kit:gallery');
const schema = load(
  readFileSync('src/components/gallery/gallery.component.yml', 'utf8'),
);
const camera = {
  image__src: '/media/camera.webp',
  image__alt: 'A camera on a tripod',
  image__srcset: '/media/camera-600.webp 600w, /media/camera.webp 1600w',
  image__width: 1600,
  image__height: 1200,
  image__caption: 'Ready for a location shoot.',
  image__credit: 'Photo archive',
  thumbnail__src: '/media/camera-thumb.webp',
  thumbnail__srcset: '/media/camera-thumb.webp 600w',
  thumbnail__width: 600,
  thumbnail__height: 450,
};
const lens = {
  image__src: '/media/lens.webp',
  image__alt: 'A wide-angle lens',
  image__width: 1200,
  image__height: 900,
};

function render(props = {}) {
  document.body.innerHTML = template.render({
    gallery__items: [camera, lens],
    ...props,
  });
  return document.body;
}

test('renders the grid as a named list of larger-view triggers', () => {
  const page = render({
    gallery__id: 'equipment',
    gallery__heading: 'Camera equipment',
    gallery__heading_level: 3,
    gallery__text: 'Browse the collection.',
    gallery__open_label: 'Enlarge photo',
    gallery__close_label: 'Dismiss photo',
    gallery__attributes: { class: ['equipment-gallery'] },
    gallery__theme: 'pilot-light',
    gallery__theme__variation: 'dark',
    gallery__bg_color: true,
    gallery__columns: 5,
  });
  const gallery = page.querySelector('.js-gallery');
  const list = gallery.querySelector('[role="list"]');
  const items = list.querySelectorAll(':scope > [role="listitem"]');
  const trigger = items[0].querySelector('.js-offcanvas__trigger');
  const dialog = items[0].querySelector('dialog');

  expect(
    page.querySelector('#section-equipment.equipment-gallery').tagName,
  ).toBe('SECTION');
  expect(page.querySelector('#section-equipment').dataset.componentTheme).toBe(
    'pilot-light dark',
  );
  expect(page.querySelector('#section-equipment').dataset.componentBg).toBe(
    'true',
  );
  expect(page.querySelector('h3#gallery-equipment-heading').textContent).toBe(
    'Camera equipment',
  );
  expect(page.querySelector('.gallery__text').textContent).toBe(
    'Browse the collection.',
  );
  expect(gallery.getAttribute('aria-labelledby')).toBe(
    'gallery-equipment-heading',
  );
  expect(list.closest('.grid').dataset.gridColumns).toBe('5');
  expect(items).toHaveLength(2);
  expect(dialog.id).toBe('gallery-equipment-image-1');
  expect(items[1].querySelector('dialog').id).toBe('gallery-equipment-image-2');
  expect(dialog.hasAttribute('open')).toBe(true);
  expect(dialog.dataset.offcanvasType).toBe('modal');
  expect(dialog.querySelector('.visually-hidden').textContent).toBe(
    camera.image__alt,
  );
  expect(trigger.hidden).toBe(true);
  expect(trigger.dataset.ctaVariant).toBe('clean');
  expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');
  expect(trigger.getAttribute('aria-controls')).toBe(dialog.id);
  expect(trigger.textContent.trim()).toContain('Enlarge photo');
  expect(
    trigger.querySelector('.gallery__expand svg')?.getAttribute('aria-hidden'),
  ).toBe('true');
  expect(dialog.querySelector('.js-offcanvas__close').textContent.trim()).toBe(
    'Dismiss photo',
  );
});

test('forwards responsive sources, thumbnail fallbacks, and image credits', () => {
  const page = render({ gallery__width: 'narrow', gallery__columns: 5 });
  const [first, second] = page.querySelectorAll('[role="listitem"]');
  const thumb = first.querySelector('.gallery__thumbnail img');
  const full = first.querySelector('dialog img');
  const fallback = second.querySelector('.gallery__thumbnail img');

  expect(thumb.getAttribute('src')).toBe(camera.thumbnail__src);
  expect(thumb.alt).toBe(camera.image__alt);
  expect(thumb.width).toBe(camera.thumbnail__width);
  expect(thumb.height).toBe(camera.thumbnail__height);
  expect(thumb.getAttribute('srcset')).toBe(camera.thumbnail__srcset);
  expect(thumb.getAttribute('sizes')).toBe(
    'auto, (min-width: 52.18rem) calc((min(92vw, 48rem) - 1.25rem) / 2), min(92vw, 48rem)',
  );
  expect(full.getAttribute('src')).toBe(camera.image__src);
  expect(full.getAttribute('srcset')).toBe(camera.image__srcset);
  expect(full.getAttribute('loading')).toBe('lazy');
  expect(first.querySelector('figcaption').textContent).toContain(
    camera.image__caption,
  );
  expect(first.querySelector('.image__credit').textContent).toBe(
    camera.image__credit,
  );

  expect(fallback.getAttribute('src')).toBe(lens.image__src);
  expect(fallback.width).toBe(lens.image__width);
  expect(fallback.height).toBe(lens.image__height);
  expect(second.querySelector('figcaption')).toBeNull();
});

test('uses schema defaults and a specific accessible label without a heading', () => {
  const page = render({ gallery__label: 'Camera collection' });
  const gallery = page.querySelector('.js-gallery');
  const props = schema.props.properties;

  expect(gallery.getAttribute('aria-label')).toBe('Camera collection');
  expect(gallery.hasAttribute('aria-labelledby')).toBe(false);
  expect(gallery.dataset.galleryType).toBe(props.gallery__type.default);
  expect(gallery.dataset.galleryImageRatio).toBe(
    props.gallery__image_ratio.default,
  );
  expect(page.querySelector('.grid').dataset.gridColumns).toBe(
    String(props.gallery__columns.default),
  );
  expect(page.querySelector('.container').dataset.componentWidth).toBe(
    props.gallery__width.default,
  );
  expect(page.querySelector('.container').dataset.componentSpacing).toBe(
    props.gallery__spacing.default,
  );
  expect(page.querySelector('dialog').id).toBe(
    'gallery-camera-collection-image-1',
  );
  expect(page.querySelector('.js-offcanvas__trigger').textContent).toContain(
    props.gallery__open_label.default,
  );
  expect(page.querySelector('.js-offcanvas__close').textContent.trim()).toBe(
    props.gallery__close_label.default,
  );
  expect(props.gallery__items.items.required).toEqual([
    'image__src',
    'image__alt',
  ]);
});

test('derives IDs from the heading and skips invalid image items', () => {
  const page = render({
    gallery__heading: 'Camera equipment',
    gallery__items: [
      { image__src: 'javascript:alert(0)', image__alt: 'Invalid source' },
      { image__src: '/media/unnamed.webp', image__alt: '  ' },
      lens,
    ],
    gallery__image_ratio: 'unknown',
  });

  expect(page.querySelector('.js-gallery').dataset.galleryImageRatio).toBe(
    '4:3',
  );
  expect(
    page.querySelector('.js-gallery').getAttribute('aria-labelledby'),
  ).toBe('gallery-camera-equipment-heading');
  expect(page.querySelectorAll('dialog')).toHaveLength(1);
  expect(page.querySelector('dialog').id).toBe(
    'gallery-camera-equipment-image-1',
  );
});

test('composes a named carousel and derives the track ID from the gallery ID', () => {
  const page = render({
    gallery__type: 'slider',
    gallery__id: 'equipment-carousel',
    gallery__heading: 'Camera equipment',
  });
  const carousel = page.querySelector('.js-gallery');
  const track = carousel.querySelector('.js-gallery__track');

  expect(carousel.dataset.galleryType).toBe('slider');
  expect(carousel.getAttribute('aria-roledescription')).toBe('carousel');
  expect(carousel.getAttribute('aria-labelledby')).toBe(
    'gallery-equipment-carousel-heading',
  );
  expect(track.id).toBe('gallery-equipment-carousel-track');
  expect(
    carousel.querySelector('.js-gallery__next').getAttribute('aria-controls'),
  ).toBe(track.id);
  expect(carousel.querySelector('dialog')).toBeNull();
});

test('uses the schema slider defaults and declares its module attachment', () => {
  const page = render({ gallery__type: 'slider' });
  const carousel = page.querySelector('.js-gallery');
  const slider = carousel.querySelector('.js-gallery__slider');
  const props = schema.props.properties;

  expect(schema.libraryOverrides.js['gallery.js'].attributes.type).toBe(
    'module',
  );
  expect(schema.libraryOverrides.dependencies).toEqual([
    'core/drupal',
    'core/once',
  ]);
  expect(carousel.getAttribute('aria-label')).toBe(
    props.gallery__label.default,
  );
  expect(slider.dataset.gallerySlidesPerView).toBe(
    String(props.gallery__slides_per_view.default),
  );
  expect(slider.dataset.galleryControls).toBe(props.gallery__controls.default);
  expect(slider.dataset.galleryPager).toBe(props.gallery__pager.default);
  expect(slider.dataset.galleryLoop).toBe(String(props.gallery__loop.default));
  expect(slider.dataset.galleryAutoplay).toBe(
    String(props.gallery__autoplay.default),
  );
  expect(slider.dataset.galleryAutoplayDelay).toBe(
    String(props.gallery__autoplay_delay.default),
  );
});
