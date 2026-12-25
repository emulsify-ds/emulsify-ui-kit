/**
 * @file Runs the shared Sass API assertions and compilation checks.
 */

import assert from 'node:assert/strict';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { createSkinImporter } from '@emulsify/core/skins';
import * as sass from 'sass';
import sassTrue from 'sass-true';
import tokens from '../src/base/tokens/tokens.json' with { type: 'json' };

const projectDir = join(import.meta.dirname, '..');
const loadPaths = [join(projectDir, 'src')];
const sassOptions = {
  loadPaths,
  importers: [createSkinImporter({ projectDir, skin: 'classic' })],
};

for (const suite of [
  'base.test.scss',
  'base-unlayered.test.scss',
  'air-glass.test.scss',
]) {
  sassTrue.runSass(
    { describe, it, sass },
    join(import.meta.dirname, suite),
    sassOptions,
  );
}

it('emits the full layer order once before the stylesheet rules', () => {
  const { css } = sass.compileString(
    "@use 'base'; @include base.structure { .probe { display: block; } }",
    sassOptions,
  );
  const order = [
    'platform',
    'tokens',
    'colorways',
    'base.structure',
    'base.skin',
    'components.structure',
    'components.skin',
    'utilities',
  ];
  const declaration = `@layer ${order.map((name) => `emulsify.${name}`).join(', ')};`;
  assert.equal(css.split('\n')[0], declaration);
  assert.equal(css.split(declaration).length, 2);
});

it('loads the Base font files for the selected skin only', () => {
  for (const skin of ['air', 'classic', 'none']) {
    const { css } = sass.compileString("@use 'base/base';", {
      loadPaths,
      importers: [createSkinImporter({ projectDir, skin })],
    });
    assert.equal(css.includes('/assets/fonts/mona-sans/'), skin === 'air');
    assert.equal(css.includes('/assets/fonts/inter/'), skin === 'classic');
    assert.equal(
      css.includes('/assets/fonts/source-serif-4/'),
      skin !== 'none',
    );
    if (skin === 'none') assert.doesNotMatch(css, /@font-face/u);
  }
});

it('defines every System color role before the named colorways', () => {
  for (const layers of [true, false]) {
    const { css } = sass.compileString(
      `@use 'base/config' with ($layers: ${layers}); @use 'base/base';`,
      sassOptions,
    );
    const system =
      /:root,\s*\[data-component-colorway\]\s*\{([^}]*--clr-scheme: light dark;[^}]+)\}/u.exec(
        css,
      );
    assert.ok(system);
    assert.match(system[1], /color-scheme: var\(--clr-scheme\);/u);
    assert.match(
      css,
      /:root,\s*\[data-component-colorway\]\s*\{\s*--clr-layer: var\(--clr-layer-1\);\s*--clr-field: var\(--clr-field-1\);/u,
    );
    assert.doesNotMatch(css, /:root[^{}]*\{[^}]*--clr-[\w-]+: var\(--pal-/u);
    const names = new Set(
      [...system[1].matchAll(/(--clr-[a-z0-9-]+):/gu)].map((match) => match[1]),
    );
    for (const role of Object.keys(
      tokens.colorwayRoleValues[tokens.defaultColorway].light,
    )) {
      assert.ok(names.has(`--clr-${role}`), `System ${role}`);
      assert.ok(names.has(`--clr-inverse-${role}`), `System inverse ${role}`);
    }
    const named = css.indexOf('--clr-body: var(--pal-neutral-900);');
    assert.ok(named > system.index);
    if (layers)
      assert.ok(css.indexOf('@layer emulsify.colorways {') > system.index);
    else assert.doesNotMatch(css, /@layer /u);
  }
});

describe('form-control()', () => {
  const { css } = sass.compileString(
    "@use 'base'; .field { @include base.form-control; }",
    sassOptions,
  );

  it('outlines every edge and gives touch inputs a larger target', () => {
    assert.match(css, /min-block-size: var\(--space-40, 2\.5rem\)/u);
    assert.match(
      css,
      /@media \(pointer: coarse\) \{\s*\.field\s*\{\s*min-block-size: max\(48px, 3rem\)/u,
    );
    assert.match(
      css,
      /border-color: var\(--forms-control-border, var\(--forms-control-edge\)\)/u,
    );
    assert.match(css, /border-width: var\(--bw-sm\)/u);
    assert.match(
      css,
      /border-radius: var\(--forms-border-radius, var\(--r-sm\)\)/u,
    );
    assert.match(css, /color-scheme: var\(--clr-scheme\)/u);
    assert.match(
      css,
      /\.field:disabled\s*\{[^}]+background-color: var\(--clr-background\)/u,
    );
    assert.match(
      css,
      /\.field:focus-visible\s*\{\s*outline: max\(2px, var\(--bw-focus, 2px\)\)\s+var\(--focus-style, solid\)\s+var\(--clr-focus, currentcolor\) !important;\s*outline-offset: var\(--focus-offset, 0\.125rem\)/u,
    );
  });

  it('uses contextual fields for the frame and its hover tint', () => {
    assert.match(css, /--forms-control-edge: var\(--clr-border\)/u);
    assert.match(
      css,
      /--forms-control-fill: var\(--forms-background-color, var\(--clr-field\)\)/u,
    );
    assert.match(
      css,
      /--forms-control-hover-fill: color-mix\(\s*in srgb,\s*var\(--clr-body\) 4%,\s*var\(--forms-control-fill\)\s*\)/u,
    );
  });

  it('pairs the field and outline transitions only when motion is allowed', () => {
    const transitions = css.match(/transition: [^;]+;/gu);
    assert.equal(transitions?.length, 1);
    assert.match(
      css,
      /@media \(prefers-reduced-motion: no-preference\) \{\s*\.field\s*\{\s*transition: background-color[^;]+border-color[^;]+box-shadow[^;]+outline-offset[^;]+var\(--mo-easing-exit\)/u,
    );
    assert.match(
      css,
      /\.field:where\(:hover,\s*:focus-within[^{}]*\{\s*transition-timing-function: var\(--mo-easing-enter\)/u,
    );
  });

  it('keeps focus, error, and autofill cues', () => {
    assert.match(css, /\.field:focus\s*\{\s*border-color: var\(--clr-link\)/u);
    assert.match(css, /:user-invalid\)[\s\S]*?box-shadow: inset/u);
    assert.match(css, /:autofill[^{}]*\{\s*box-shadow: 0 0 0/u);
  });
});

describe('form control structure and skin', () => {
  const compile = (mixin, options = sassOptions) =>
    sass.compileString(
      `@use 'base'; .field { @include base.${mixin}; }`,
      options,
    ).css;

  it('keeps a neutral boundary without the skin on both controls and frames', () => {
    const options = {
      loadPaths,
      importers: [createSkinImporter({ projectDir, skin: 'none' })],
    };
    const frame = compile('form-control-frame-structure', options);
    const control = compile('form-control-structure', options);
    for (const css of [frame, control]) {
      assert.match(css, /border: 1px solid currentcolor/u);
      assert.doesNotMatch(
        css,
        /--forms-control-|border-radius|background-color|transition:/u,
      );
    }
    assert.match(control, /font: inherit/u);
    assert.match(control, /:focus-visible/u);
    assert.match(control, /\[readonly\][^{}]*\{\s*border-style: dashed/u);
    assert.match(control, /:disabled[^{}]*\{\s*cursor: not-allowed/u);
    assert.match(
      control,
      /@media \(forced-colors: active\)[\s\S]*outline: 1px solid CanvasText/u,
    );
  });

  it('lets the skin replace the look while preserving structure', () => {
    const frame = compile('form-control-frame-skin');
    const control = compile('form-control-skin');
    for (const css of [frame, control]) {
      assert.match(css, /border-width: var\(--bw-sm\)/u);
      assert.match(css, /background-color: var\(--forms-control-fill\)/u);
      assert.doesNotMatch(
        css,
        /border-style|box-sizing|min-block-size|cursor:/u,
      );
    }
    assert.match(control, /padding: var\(--forms-padding,/u);
    assert.match(control, /::placeholder/u);
    assert.match(control, /:autofill/u);
  });
});

describe('Air glass()', () => {
  const source = "@use 'skins/air/lib/glass';";

  it('scopes light and dark material values to the active variation', () => {
    const { css } = sass.compileString("@use 'base/base';", {
      loadPaths,
      importers: [createSkinImporter({ projectDir, skin: 'air' })],
    });
    const light = css.match(
      /:where\(:root, \[data-component-colorway~=light\]\) \{([^}]+)\}/u,
    );
    const dark = css.match(
      /:where\(\[data-component-colorway~=dark\]\) \{([^}]+)\}/u,
    );
    const systemDark = css.match(
      /@media \(prefers-color-scheme: dark\)\s*\{\s*:root \{([^}]*--local-glass-opacity:[^}]+)\}/u,
    );
    for (const [match, tint, clear, brightness, hairline] of [
      [light, 66, 16, 1.7, 16],
      [dark, 88, 32, 0.5, 18],
      [systemDark, 88, 32, 0.5, 18],
    ]) {
      assert.ok(match);
      assert.ok(match[1].includes(`--local-glass-opacity: ${tint}%;`));
      assert.ok(match[1].includes(`--local-glass-clear-opacity: ${clear}%;`));
      assert.ok(
        match[1].includes(`--local-glass-photo-brightness: ${brightness};`),
      );
      assert.ok(
        match[1].includes(`--local-glass-hairline-opacity: ${hairline}%;`),
      );
    }
  });

  for (const [surface, size, pixels, solid] of [
    ['regular', 'panel', 14, '--clr-background'],
    ['control', 'control', 10, '--clr-background'],
    ['clear', 'panel', 14, '--clr-deep'],
    ['media', 'control', 10, 'black'],
    ['primary', 'control', 10, '--clr-link'],
    ['inverse', 'panel', 14, '--clr-inverse-background'],
    ['photo', 'panel', 14, '--clr-background'],
  ]) {
    it(`sets the ${surface} filter and fallbacks in both backdrop modes`, () => {
      for (const backdrop of ['contextual', 'always']) {
        const { css } = sass.compileString(
          `${source} .material { @include glass.glass(${surface}, ${backdrop}); }`,
          sassOptions,
        );
        const contrast = css.match(
          /@media \(prefers-contrast: more\) \{\s*\.material \{\s*--local-glass-rims: ([^;]+);/u,
        );
        assert.equal(
          contrast?.[1],
          ['primary', 'media'].includes(surface)
            ? '0 0 transparent'
            : 'inset 0 0 0 1px var(--clr-border)',
        );
        const filterPrefix = `backdrop-filter: ${backdrop === 'contextual' ? 'var(--local-glass-context) ' : ''}`;
        const lens =
          size === 'control' ? 'emulsify-lens' : 'emulsify-lens-large';
        assert.ok(
          css.includes(
            `--local-glass-blur: var(--local-glass-${size}-blur, ${pixels}px);`,
          ),
        );
        assert.ok(css.includes(`${filterPrefix}blur(var(--glass-blur,`));
        const role = ['clear', 'media'].includes(surface) ? 'flat' : 'raised';
        assert.ok(css.includes(`var(--local-glass-rims), var(--el-${role})`));
        const refraction = `${filterPrefix}url("/assets/air/refraction.svg#${lens}") blur(var(--glass-blur,`;
        assert.ok(css.includes(refraction));
        assert.ok(
          css.includes('@supports (backdrop-filter: url("#filter") blur(1px))'),
        );
        assert.doesNotMatch(css, /var\(--glass-lens/u);
        assert.ok(css.includes('saturate(var(--glass-saturation,'));
        assert.match(
          css,
          /@supports not \(\(font: -apple-system-body\) or \(-webkit-touch-callout: none\) or \(-moz-orient: inline\)\)/u,
        );
        const solidValue = solid === 'black' ? solid : `var(${solid})`;
        assert.ok(css.includes(`--local-glass-solid-paint: ${solidValue};`));
        assert.match(
          css,
          /background-color: var\(--local-glass-solid-paint\)/u,
        );
        assert.match(
          css,
          /box-shadow: var\(--glass-shadow, var\(--local-glass-shadow\)\)/u,
        );
        assert.match(
          css,
          /@media \(prefers-reduced-transparency: reduce\), \(prefers-contrast: more\) \{\s*\.material \{[^}]*background-color: var\(--local-glass-solid-paint\);[^}]*backdrop-filter: none;/u,
        );
        assert.match(
          css,
          /@container style\(--glass-blur: 0\) and style\(--glass-opacity: 100%\) \{\s*\.material \{[^}]*background-color: var\(--local-glass-solid-paint\);[^}]*backdrop-filter: none;/u,
        );
        assert.match(
          css,
          /@media \(forced-colors: active\) \{\s*\.material \{[^}]*border: 1px solid CanvasText;[^}]*backdrop-filter: none;/u,
        );
        assert.match(
          css,
          /@media print \{\s*\.material \{[^}]*background-color: transparent;[^}]*backdrop-filter: none;[^}]*box-shadow: none;/u,
        );
        assert.equal(
          css.includes('brightness(var(--local-glass-photo-brightness, 1.7))'),
          surface === 'photo',
        );
        assert.equal(css.includes('brightness(0.8)'), surface === 'media');
      }
    });
  }

  it('changes only the outer shadow and retains the override on interaction', () => {
    const { css } = sass.compileString(
      `${source}
      .panel {
        @include glass.glass(regular, $elevation: floating);
        &:hover { @include glass.elevation(lifted); }
      }`,
      sassOptions,
    );
    assert.match(css, /--local-glass-rims:\s*inset/u);
    assert.match(css, /var\(--local-glass-rims\), var\(--el-floating\)/u);
    assert.match(
      css,
      /\.panel:hover\s*\{\s*--local-glass-shadow: var\(--local-glass-rims\), var\(--el-lifted\);/u,
    );
    assert.equal(css.match(/box-shadow: var\(--glass-shadow,/gu).length, 1);
    assert.throws(
      () =>
        sass.compileString(
          `${source} .panel { @include glass.glass(control, $elevation: high); }`,
          sassOptions,
        ),
      /Unknown Air glass elevation/u,
    );
  });

  it('preserves complete paint overrides in both states and fallbacks', () => {
    const { css } = sass.compileString(
      `${source}
      .material {
        @include glass.glass(primary, $paint: var(--cta-background-color), $solid-paint: var(--project-solid));

        &:hover {
          @include glass.glass-hover(primary, $paint: var(--cta-background-color-hover), $solid-paint: var(--project-solid-hover));
        }
      }`,
      sassOptions,
    );
    assert.match(
      css,
      /@supports [^{]*\(color: light-dark\(white, black\)\) \{\s*\.material \{\s*--local-glass-paint: var\(--cta-background-color\);/u,
    );
    assert.match(
      css,
      /\.material \{[^}]*--local-glass-solid-paint: var\(--project-solid\);/u,
    );
    assert.match(
      css,
      /@supports \(color: light-dark\(white, black\)\) \{\s*\.material:hover \{\s*--local-glass-paint: var\(--cta-background-color-hover\);/u,
    );
    assert.match(
      css,
      /\.material:hover \{\s*--local-glass-solid-paint: var\(--project-solid-hover\);\s*--local-glass-glow-strength: 22%;/u,
    );
  });
});

describe('Base Sass errors', () => {
  for (const [name, body, error] of [
    [
      'rejects unknown breakpoints',
      "@include base.breakpoint('unknown') { .probe { display: block; } }",
      /Unknown breakpoint "unknown"/,
    ],
    [
      'rejects off-scale spacing',
      '$value: base.space(3);',
      /Unknown spacing "3"/,
    ],
    [
      'rejects missing map keys',
      '$value: base.safe-map-get((focus: black), missing, role);',
      /safe-map-get\(\): missing role "missing"/,
    ],
    [
      'rejects non-map values',
      '$value: base.safe-map-get(null, focus, role);',
      /safe-map-get\(\): role map is null or not a map/,
    ],
    [
      'rejects unknown motion categories',
      '.probe { @include base.transition(color, $category: fast); }',
      /Unknown motion category "fast"/,
    ],
    [
      'rejects a partial list of categories',
      '.probe { @include base.transition((opacity, translate, scale), $category: (feedback, spatial)); }',
      /one motion category or one per property/,
    ],
    [
      'rejects unknown slide directions',
      ".probe { @include base.slide-in-start('diagonal'); }",
      /Unknown slide direction "diagonal"/,
    ],
  ]) {
    it(name, () => {
      assert.throws(
        () => sass.compileString(`@use 'base'; ${body}`, sassOptions),
        error,
      );
    });
  }
});

describe('link-underline()', () => {
  const compile = (options) =>
    sass.compileString(
      `@use 'base'; .link { @include base.link-underline(${options}); }`,
      sassOptions,
    ).css;

  it('starts with a native line and gates the sweep on screen motion', () => {
    const css = compile('$pointer-only: true');
    assert.match(css, /text-decoration: underline;/u);
    assert.match(css, /text-decoration-thickness: 0.08em;/u);
    assert.match(css, /text-underline-offset: 0.18em;/u);
    assert.match(css, /box-decoration-break: clone;/u);
    assert.match(
      css,
      /screen and \(forced-colors: none\) and \(prefers-reduced-motion: no-preference\)/u,
    );
    assert.match(
      css,
      /:focus-visible\)\s*\{\s*animation: motion-link-sweep var\(--mo-duration-feedback/u,
    );
    assert.match(css, /\(hover: hover\)[^{]*\{\s*\.link:where\(:hover\)/u);
  });

  it('grows a label from the start and retracts it toward the end', () => {
    const css = compile("$effect: grow, $label: '.label', $rows: true");
    assert.match(css, /background-repeat: no-repeat space;/u);
    assert.match(
      css,
      /transition: background-size var\(--mo-duration-feedback/u,
    );
    assert.match(css, /--local-underline-end, 100%\);\s*background-size: 0%/u);
    assert.match(
      css,
      /--local-underline-start, 0%\);\s*background-size: 100%/u,
    );
    assert.match(css, /\.link:where\(:hover, :focus-visible\) \.label/u);
  });

  it('preserves the native line on existing opt-outs', () => {
    const css = compile('$transition: false');
    assert.doesNotMatch(css, /background-image|animation:|transition:/u);
    assert.match(css, /text-decoration-thickness: 0.14em;/u);
  });
});
