/**
 * @file Drives the Storybook Theme Builder's controls, specimen, and contrast matrix.
 */

import tokens from '../base/tokens/tokens.json' with { type: 'json' };
import { contrastRatio } from './color.js';
import { contrastPairs, contrastRoles } from './contrast-rules.js';
import {
  initSectionThemeEditor,
  paintSectionTheme,
  syncSectionThemeContrast,
  syncSectionThemeOptions,
} from './theme-builder-section-editor.js';
import { resolvedSectionThemes } from './theme-builder-section-themes.js';
import {
  buildThemeDeclarations,
  normalizeThemeSettings,
  themeBuilderDefaults,
  themeBuilderRamp,
} from './theme-builder-state.js';

const families = ['brand', 'accent', 'neutral'];
const defaults = themeBuilderDefaults(tokens);
const controllers = new WeakMap();

/**
 * Build a human label from a hyphenated token segment.
 *
 * @param {string} name - CSS token name segment.
 * @returns {string} Display label for the field.
 */
function title(name) {
  const words = [];
  for (const word of name.split('-'))
    words.push(word[0].toUpperCase() + word.slice(1));
  return words.join(' ');
}

/**
 * Render metadata for one editable token.
 *
 * @param {string} name - Custom property.
 * @param {string} label - Visible field label.
 * @returns {object} Twig values for an editable input.
 */
function tokenField(name, label) {
  return {
    name,
    label,
    id: `theme-builder-${name.slice(2)}`,
    value: defaults[name]?.startsWith('#{') ? '' : defaults[name],
  };
}

/**
 * Build the form and contrast table's initial data for Twig.
 *
 * @returns {object} Theme Builder story context.
 */
export function themeBuilderContext() {
  const palettes = [];
  for (const family of families) {
    const steps = Object.keys(themeBuilderRamp(defaults, family));
    const fields = [];
    for (const step of steps) {
      fields.push(
        tokenField(`--pal-${family}-${step}`, `${title(family)} ${step}`),
      );
    }
    const mid = steps[Math.floor(steps.length / 2)];
    palettes.push({
      family,
      label: title(family),
      suggestedSeed: defaults[`--pal-${family}-${mid}`],
      fields,
    });
  }
  const type = [
    tokenField('--ff-body', 'Body Font Stack'),
    tokenField('--ff-heading', 'Heading Font Stack'),
  ];
  const status = [];
  for (const name of Object.keys(defaults)) {
    if (name.startsWith('--fw-'))
      type.push(tokenField(name, `${title(name.slice(5))} Weight`));
    if (/^--pal-(?:success|info|warning|error(?:-dark)?)$/u.test(name))
      status.push(tokenField(name, title(name.slice(6))));
  }
  const themes = [];
  for (const [name, { label }] of Object.entries(tokens.themes)) {
    themes.push({ name, label, selected: name === tokens.defaultTheme });
  }
  const pairs = [];
  for (const [foreground, surface] of contrastPairs) {
    pairs.push(`${title(foreground)} on ${title(surface)}`);
  }
  return {
    palettes,
    type,
    status,
    themes,
    theme_names: Object.keys(tokens.themes).join(' '),
    pairs,
    roles: contrastRoles,
    default_scope: `${tokens.defaultTheme} light`,
    shape: [
      tokenField('--r-sm', 'Small Radius'),
      tokenField('--r-md', 'Medium Radius'),
      tokenField('--r-lg', 'Large Radius'),
      tokenField('--bw-sm', 'Small Border Width'),
      tokenField('--bw-md', 'Medium Border Width'),
      tokenField('--bw-lg', 'Large Border Width'),
      tokenField('--bw-focus', 'Focus Ring Width'),
      tokenField('--focus-offset', 'Focus Ring Offset'),
      tokenField('--space-section', 'Section Rhythm'),
      tokenField('--content-width-narrow', 'Narrow Content Width'),
      tokenField('--content-width', 'Content Width'),
      tokenField('--content-width-wide', 'Wide Content Width'),
      tokenField('--content-width-full', 'Full Content Width'),
    ],
    motion: [
      tokenField('--mo-duration', 'Duration'),
      tokenField('--mo-easing', 'Easing'),
      tokenField('--mo-easing-enter', 'Entrance Easing'),
    ],
  };
}

/**
 * Read project width defaults that predate the width token metadata.
 *
 * @param {HTMLElement} root - Builder for the active iframe.
 * @returns {object} Runtime root values with initial spacing links intact.
 */
function previewDefaults(root) {
  const values = {};
  const style = root.ownerDocument.defaultView.getComputedStyle(root);
  // The specimen and contrast probes need the draft's palette even when the
  // preview has removed the themes layer. Include the non-editable colors.
  for (const { name, tier, value } of tokens.reference) {
    if (tier === 'palette' && !Object.hasOwn(defaults, name)) {
      values[name] = style.getPropertyValue(name).trim() || String(value);
    }
  }
  for (const [token, value] of Object.entries(defaults)) {
    values[token] = value.startsWith('#{')
      ? style.getPropertyValue(token).trim()
      : value;
  }
  for (const [step, value] of Object.entries(tokens.spacing)) {
    if (step !== 'section' && value === tokens.spacing.section) {
      values['--space-section'] = `var(--space-${step})`;
      break;
    }
  }
  return values;
}

/**
 * Calculate every matrix result using the browser's resolved role colors.
 *
 * @param {HTMLElement} root - Theme Builder root.
 * @returns {number} Count of failing pairs across all theme variations.
 */
function updateContrast(root) {
  const { defaultView } = root.ownerDocument;
  const groups = root.querySelectorAll('[data-theme-builder-probe-scheme]');
  const matrix = root.querySelectorAll('[data-theme-builder-result]');
  let failures = 0;
  for (const [column, probe] of [...groups].entries()) {
    const colors = {};
    for (const sample of probe.querySelectorAll('[data-theme-builder-probe]')) {
      colors[sample.dataset.themeBuilderProbe] =
        defaultView.getComputedStyle(sample).color;
    }
    for (const [
      row,
      [foreground, surface, minimum],
    ] of contrastPairs.entries()) {
      const cell = matrix[row * groups.length + column];
      let label = 'Unavailable';
      let passed = false;
      try {
        const ratio = contrastRatio(colors[foreground], colors[surface]);
        label = `${ratio.toFixed(2)}:1`;
        passed = ratio >= minimum;
      } catch {
        // Report unsupported or non-opaque role colors as a review failure.
      }
      cell.textContent = passed ? label : `${label} · Fail`;
      cell.dataset.fail = String(!passed);
      if (!passed) failures += 1;
    }
  }
  return failures;
}

/**
 * Set useful native field errors while preserving the previous preview.
 *
 * @param {HTMLInputElement} input - Field containing an uncommitted value.
 * @param {string} [message=''] - Error from normalization.
 */
function markInvalid(input, message = '') {
  input.setCustomValidity(message);
  if (message) input.setAttribute('aria-invalid', 'true');
  else input.removeAttribute('aria-invalid');
}

/**
 * Initialize the builder once for each Storybook canvas.
 *
 * @param {HTMLElement} canvas - Storybook canvas element.
 * @param {object} [options] - Loadable presets and state integration.
 * @param {object} [options.initialSettings] - Initial workspace settings.
 * @param {object} [options.presets] - Preset names keyed to complete settings.
 * @param {Function} [options.onChange] - Receives normalized settings after a valid edit.
 * @returns {object|undefined} State access, replacement, and derived declarations.
 */
export function initThemeBuilder(
  canvas,
  {
    initialSettings = {},
    presets = { Emulsify: { name: 'Emulsify' } },
    onChange,
  } = {},
) {
  const root = canvas.querySelector('.js-theme-builder');
  if (!root) return undefined;
  const initialized = controllers.get(root);
  if (initialized) return initialized;

  const form = root.querySelector('[data-theme-builder-controls]');
  const preset = root.querySelector('#theme-builder-preset');
  const themeName = root.querySelector('#theme-builder-name');
  const exactSeed = root.querySelector('#theme-builder-exact-seed');
  const spacingScale = root.querySelector('#theme-builder-spacing-scale');
  const theme = root.querySelector('#theme-builder-theme');
  const variation = root.querySelector('#theme-builder-variation');
  const previewWidth = root.querySelector('#theme-builder-preview-width');
  const stage = root.querySelector('[data-theme-builder-stage]');
  const specimen = root.querySelector('[data-theme-builder-specimen]');
  const notice = root.querySelector('[data-theme-builder-input-status]');
  const status = root.querySelector('[data-theme-builder-contrast-status]');
  const seedInputs = form.querySelectorAll('[data-seed]');
  const tokenInputs = form.querySelectorAll('[data-token]');
  const base = previewDefaults(root);
  const changed = new Set();
  const scopedHooks = new Set();
  let settings = normalizeThemeSettings(initialSettings, tokens);
  let declarations = buildThemeDeclarations(settings, tokens);
  let frame;
  let lastFailureCount;
  const syncSectionThemeEditor = initSectionThemeEditor(
    root,
    tokens,
    getSettings,
    setSettings,
  );

  const reset = preset.ownerDocument.createElement('option');
  reset.value = '';
  reset.textContent = 'Custom';
  reset.disabled = true;
  preset.replaceChildren(reset);
  for (const name of Object.keys(presets)) {
    const option = preset.ownerDocument.createElement('option');
    option.value = name;
    option.textContent = name;
    preset.append(option);
  }

  /**
   * Update local CSS and coalesce repeated contrast checks into the next frame.
   */
  function renderPreview() {
    const resolved = resolvedSectionThemes(settings, tokens);
    const { defaultTheme, themes, roleValues } = resolved;
    syncSectionThemeOptions(theme, themes, theme.value, defaultTheme, tokens);
    for (const token of changed) stage.style.removeProperty(token);
    changed.clear();
    for (const [token, value] of Object.entries({
      ...base,
      ...declarations,
      ...settings.hooks?.root,
    })) {
      if (!value) continue;
      stage.style.setProperty(token, value);
      changed.add(token);
    }
    for (const hook of scopedHooks) specimen.style.removeProperty(hook);
    scopedHooks.clear();
    for (const [hook, value] of Object.entries(
      settings.hooks?.themes?.[theme.value]?.[variation.value] ?? {},
    )) {
      specimen.style.setProperty(hook, value);
      scopedHooks.add(hook);
    }
    specimen.dataset.componentTheme = `${theme.value} ${variation.value}`;
    specimen.dataset.previewWidth = previewWidth.value;
    paintSectionTheme(specimen, roleValues[theme.value], variation.value);
    syncSectionThemeContrast(root, resolved, tokens);
    // Commit and announce the audit only after browser style resolution.
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(
      /** Recompute the matrix and publish the new failure count. */
      () => {
        const failures = updateContrast(root);
        if (lastFailureCount !== failures) {
          status.textContent = failures
            ? `${failures} contrast ${failures === 1 ? 'pair needs' : 'pairs need'} attention.`
            : 'All contrast pairs pass.';
          lastFailureCount = failures;
        }
        root.dataset.ready = '';
      },
    );
  }

  /**
   * Reflect imported or selected settings across the full form.
   */
  function syncControls() {
    themeName.value = settings.name;
    exactSeed.checked = settings.exactSeed;
    spacingScale.value = settings.spacingScale;
    for (const input of seedInputs)
      input.value = settings.seeds[input.dataset.seed] ?? '';
    for (const input of tokenInputs) {
      const token = input.dataset.token;
      const inheritsRamp = /^--pal-(?:brand|accent|neutral)-\d+$/u.test(token);
      input.value =
        settings.overrides[token] ?? (inheritsRamp ? '' : (base[token] ?? ''));
    }
    for (const input of [
      ...seedInputs,
      ...tokenInputs,
      themeName,
      spacingScale,
    ])
      markInvalid(input);
    notice.textContent = '';
    syncSectionThemeEditor();
    preset.value = '';
    const current = JSON.stringify(settings);
    for (const [name, data] of Object.entries(presets)) {
      if (JSON.stringify(normalizeThemeSettings(data, tokens)) === current) {
        preset.value = name;
        break;
      }
    }
  }

  /**
   * Replace the settings and update the exposed builder state.
   *
   * @param {object} next - Settings from a preset or import.
   */
  function setSettings(next) {
    const valid = normalizeThemeSettings(next, tokens);
    const nextDeclarations = buildThemeDeclarations(valid, tokens);
    settings = valid;
    declarations = nextDeclarations;
    syncControls();
    syncPaletteHints();
    renderPreview();
    onChange?.(settings);
  }

  /**
   * Read validated settings from the builder.
   *
   * @returns {object} Detached state suitable for persistence and export.
   */
  function getSettings() {
    return structuredClone(settings);
  }

  /**
   * Provide the complete delta consumed by CSS and overlay exports.
   *
   * @returns {object} Changed CSS declarations.
   */
  function getDeclarations() {
    return { ...declarations };
  }

  /**
   * Update the placeholder on palette overrides after seed edits.
   */
  function syncPaletteHints() {
    const generated = buildThemeDeclarations(
      { ...settings, overrides: {} },
      tokens,
    );
    for (const input of tokenInputs) {
      const token = input.dataset.token;
      if (/^--pal-(?:brand|accent|neutral)-\d+$/u.test(token)) {
        input.placeholder = generated[token] ?? base[token];
      }
    }
  }

  /**
   * Commit one valid control edit without disturbing focus or cursor position.
   *
   * @param {Event} event - Native input event from a labeled builder control.
   */
  function applyInput({ target }) {
    const { value, dataset } = target;
    const next = getSettings();
    if (dataset.seed) {
      if (value.trim()) next.seeds[dataset.seed] = value;
      else delete next.seeds[dataset.seed];
      const prefix = `--pal-${dataset.seed}-`;
      for (const token of Object.keys(next.overrides)) {
        if (token.startsWith(prefix)) delete next.overrides[token];
      }
    } else if (dataset.token) {
      if (value.trim()) next.overrides[dataset.token] = value;
      else delete next.overrides[dataset.token];
    } else if (target === themeName) {
      next.name = value;
    } else if (target === spacingScale) {
      next.spacingScale = target.valueAsNumber;
    } else if (target === exactSeed) {
      next.exactSeed = target.checked;
    } else {
      return;
    }
    try {
      const valid = normalizeThemeSettings(next, tokens);
      declarations = buildThemeDeclarations(valid, tokens);
      settings = valid;
    } catch (error) {
      markInvalid(target, error.message);
      notice.textContent = error.message;
      return;
    }
    markInvalid(target);
    notice.textContent = '';
    preset.value = '';
    if (dataset.seed) {
      for (const input of tokenInputs) {
        if (input.dataset.token.startsWith(`--pal-${dataset.seed}-`))
          input.value = '';
      }
    }
    syncPaletteHints();
    renderPreview();
    onChange?.(settings);
  }

  /**
   * Select a preset and restore its complete state.
   */
  function selectPreset() {
    if (Object.hasOwn(presets, preset.value)) {
      setSettings(presets[preset.value]);
    }
  }

  /**
   * Keep native form submission inside the preview editor.
   *
   * @param {Event} event - Local builder form submission.
   */
  function stopSubmit(event) {
    event.preventDefault();
  }

  form.addEventListener('input', applyInput);
  form.addEventListener('submit', stopSubmit);
  preset.addEventListener('change', selectPreset);
  for (const control of [theme, variation, previewWidth])
    control.addEventListener('change', renderPreview);

  syncControls();
  syncPaletteHints();
  renderPreview();
  const controller = { getSettings, setSettings, getDeclarations };
  controllers.set(root, controller);
  return controller;
}
