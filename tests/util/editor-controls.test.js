/**
 * @file Both full and selective installs use the same editor field contracts.
 */

import { createTwigTestRenderer } from '../helpers/twig.js';

describe.each([false, true])(
  'optional editor components omitted: %s',
  (omit) => {
    const { compileTemplate } = createTwigTestRenderer({
      exclude: omit
        ? [
            'src/components/forms/form-input/form-input.twig',
            'src/components/disclosure/disclosure.twig',
          ]
        : [],
    });
    const render = compileTemplate(`
    {% import '@base/_editor-controls.twig' as ui %}
    {% set contents %}
      {{ ui.field('brand', 'Brand Step', {'data-token': '--pal-brand-100', 'aria-describedby': 'notice'}, {
        name: '--pal-brand-100', help: 'Leave blank to restore.', value: value,
      }) }}
      {{ ui.field('role', 'Role', {'data-role': true}, {type: 'select', options: [
        {value: 'body', label: 'Body'}, {value: 'heading', label: 'Heading', selected: true},
      ]}) }}
      {{ ui.field('exact', 'Keep Exact', {}, {type: 'checkbox', checked: true}) }}
      {{ ui.field('upload', 'Import File', {}, {type: 'file', accept: '.css'}) }}
      {{ ui.field('paste', 'Paste CSS', {}, {type: 'textarea', rows: 4}) }}
      {{ ui.action('Apply', {'data-action': 'apply'}) }}
      {{ ui.live({id: 'notice'}) }}
    {% endset %}
    {{ ui.group('Draft', contents, {'data-group': true}, true) }}
  `);

    test('renders the contrast matrix with row and column scopes', () => {
      const table = compileTemplate(
        `{% import '@base/_editor-controls.twig' as ui %}
          {{ ui.group('Matrix', ui.table(colorways, pairs)) }}`,
      );
      const root = document.createElement('div');
      root.innerHTML = table.render({
        colorways: [{ name: 'test', label: 'Test' }],
        pairs: ['Ink on surface'],
      });
      expect(root.querySelectorAll('th[scope="col"]')).toHaveLength(3);
      expect(root.querySelector('th[scope="row"]').textContent).toBe(
        'Ink on surface',
      );
      expect(
        root.querySelectorAll('[data-colorway-builder-result]'),
      ).toHaveLength(2);
    });
    test('preserves native field hooks, accessible names and help', () => {
      const root = document.createElement('div');
      const value = '"><button>injected</button>';
      root.innerHTML = render.render({ value });
      expect(Boolean(root.querySelector('.form-input'))).toBe(!omit);
      expect(Boolean(root.querySelector('.disclosure'))).toBe(!omit);
      expect(root.querySelector('details').open).toBe(true);
      const brand = root.querySelector('[data-token]');
      expect(brand.value).toBe(value);
      expect(brand.name).toBe('--pal-brand-100');
      expect(brand.getAttribute('aria-describedby')).toBe(
        'brand--description notice',
      );
      expect(root.querySelector('#brand--description').textContent).toContain(
        'Leave blank',
      );
      expect(root.querySelector('[data-role]').value).toBe('heading');
      expect(root.querySelector('#exact').checked).toBe(true);
      expect(root.querySelector('#upload').accept).toBe('.css');
      expect(root.querySelector('#paste').rows).toBe(4);
      for (const input of root.querySelectorAll('input, select, textarea'))
        expect(input.labels).toHaveLength(1);
      expect(root.querySelectorAll('button')).toHaveLength(1);
      expect(root.querySelector('button[data-action]').type).toBe('button');
      expect(
        root.querySelector('#notice[role="status"]').textContent.trim(),
      ).toBe('');
    });
  },
);
