/**
 * @file Drives the Storybook Colorway Builder's controls, specimen, and contrast matrix.
 */

import tokens from '../base/tokens/tokens.json' with { type: 'json' };
import { contrastRatio } from './color.js';
import { contrastPairs, contrastRoles } from './contrast-rules.js';
import {
  selectSpecimenColorway,
  themingSpecimenContext,
} from './storybook-theming-specimen.js';
import {
  initColorwayEditor,
  paintColorway,
  syncColorwayContrast,
} from './storybook-colorway-builder-editor.js';
import {
  colorwayLabel,
  resolvedColorways,
} from './colorway-builder-mappings.js';
import {
  buildColorwayDeclarations,
  normalizeColorwaySettings,
  rampFamilies,
  rampToken,
  colorwayBuilderDefaults,
  colorwayBuilderRamp,
} from './colorway-builder-state.js';

const defaults = colorwayBuilderDefaults(tokens);
const controllers = new WeakMap();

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
    id: `colorway-builder-${name.slice(2)}`,
    value: defaults[name]?.startsWith('#{') ? '' : defaults[name],
  };
}

/**
 * Build the form and contrast table's initial data for Twig.
 *
 * @param {object} selection - Installed colorway and variation from Storybook.
 * @param {string} [selection.colorway] - Installed Container Colorway.
 * @param {string} [selection.colorwayVariation] - Light or dark.
 * @returns {object} Colorway Builder story context.
 */
export function colorwayBuilderContext({ colorway, colorwayVariation } = {}) {
  const palettes = [];
  for (const family of rampFamilies) {
    const steps = Object.keys(colorwayBuilderRamp(defaults, family));
    if (steps.length === 0) continue;
    const fields = [];
    for (const step of steps) {
      fields.push(
        tokenField(
          `--pal-${family}-${step}`,
          `${colorwayLabel(family)} ${step}`,
        ),
      );
    }
    const mid = steps[Math.floor(steps.length / 2)];
    palettes.push({
      family,
      label: colorwayLabel(family),
      suggestedSeed: defaults[`--pal-${family}-${mid}`],
      fields,
    });
  }
  const status = [];
  for (const name of Object.keys(defaults)) {
    if (!rampToken.test(name))
      status.push(tokenField(name, colorwayLabel(name.slice(6))));
  }
  const pairs = [];
  for (const [foreground, surface, , foregroundVariation] of contrastPairs) {
    const qualifier = foregroundVariation
      ? colorwayLabel(foregroundVariation) + ' '
      : '';
    pairs.push(
      qualifier + colorwayLabel(foreground) + ' on ' + colorwayLabel(surface),
    );
  }
  return {
    ...themingSpecimenContext(colorway),
    colorway,
    colorwayVariation,
    palettes,
    status,
    colorway_names: Object.keys(tokens.colorways).join(' '),
    pairs,
    roles: contrastRoles,
  };
}

/**
 * Read the complete palette, including colors without an editor control.
 *
 * @param {HTMLElement} root - Builder for the active iframe.
 * @returns {object} Palette defaults for the specimen and contrast probes.
 */
function previewDefaults(root) {
  const values = { ...defaults };
  const style = root.ownerDocument.defaultView.getComputedStyle(root);
  // Keep the specimen available when the preview has removed the colorways layer.
  for (const { name, tier, value } of tokens.reference) {
    if (tier === 'palette' && !Object.hasOwn(values, name)) {
      values[name] = style.getPropertyValue(name).trim() || String(value);
    }
  }
  return values;
}

/**
 * Calculate every matrix result using the browser's resolved role colors.
 *
 * @param {HTMLElement} root - Colorway Builder root.
 * @returns {number} Count of failing pairs across all colorway variations.
 */
function updateContrast(root) {
  const { defaultView } = root.ownerDocument;
  const groups = root.querySelectorAll('[data-colorway-builder-probe-scheme]');
  const matrix = root.querySelectorAll('[data-colorway-builder-result]');
  const palettes = new Map();
  for (const probe of groups) {
    const colors = {};
    for (const sample of probe.querySelectorAll(
      '[data-colorway-builder-probe]',
    )) {
      colors[sample.dataset.colorwayBuilderProbe] =
        defaultView.getComputedStyle(sample).color;
    }
    palettes.set(probe.dataset.colorwayBuilderProbeScheme, colors);
  }

  let failures = 0;
  for (const [column, [scope, colors]] of [...palettes].entries()) {
    const [colorway] = scope.split(' ');
    for (const [
      row,
      [foreground, surface, minimum, foregroundVariation],
    ] of contrastPairs.entries()) {
      const cell = matrix[row * groups.length + column];
      const ink = foregroundVariation
        ? palettes.get(colorway + ' ' + foregroundVariation)
        : colors;
      let label = 'Unavailable';
      let passed = false;
      try {
        const ratio = contrastRatio(ink?.[foreground], colors[surface]);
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
 * @param {object} [options] - Initial draft and state integration.
 * @param {object} [options.initialSettings] - Initial workspace settings.
 * @param {Function} [options.onChange] - Receives normalized settings after a valid edit.
 * @returns {object|undefined} State access, replacement, and derived declarations.
 */
export function initColorwayBuilder(
  canvas,
  { initialSettings = {}, onChange } = {},
) {
  const root = canvas.querySelector('.js-colorway-builder');
  if (!root) return undefined;
  const initialized = controllers.get(root);
  if (initialized) return initialized;

  const form = root.querySelector('[data-colorway-builder-controls]');
  const reset = root.querySelector('[data-colorway-action="reset"]');
  const draftName = root.querySelector('#colorway-builder-name');
  const exactSeed = root.querySelector('#colorway-builder-exact-seed');
  const colorway = root.querySelector('#colorway-builder-colorway');
  const variation = root.querySelector('#colorway-builder-variation');
  const previewWidth = root.querySelector('#colorway-builder-preview-width');
  const stage = root.querySelector('[data-colorway-builder-stage]');
  const swatches = stage.querySelectorAll('[data-swatch-value]');
  const specimen = root.querySelector('[data-colorway-builder-specimen]');
  const notice = root.querySelector('[data-colorway-builder-input-status]');
  const status = root.querySelector('[data-colorway-builder-contrast-status]');
  const seedInputs = form.querySelectorAll('[data-seed]');
  const tokenInputs = form.querySelectorAll('[data-token]');
  const base = previewDefaults(root);
  const changed = new Set();
  let settings = normalizeColorwaySettings(initialSettings, tokens);
  let declarations = buildColorwayDeclarations(settings, tokens);
  let frame;
  let lastFailureCount;
  const syncColorwayEditor = initColorwayEditor(
    root,
    tokens,
    getSettings,
    setSettings,
    renderPreview,
  );

  /**
   * Update local CSS and coalesce repeated contrast checks into the next frame.
   */
  function renderPreview() {
    const resolved = resolvedColorways(settings, tokens);
    const { roleValues } = resolved;
    for (const token of changed) stage.style.removeProperty(token);
    changed.clear();
    for (const [token, value] of Object.entries({
      ...base,
      ...declarations,
    })) {
      if (!value) continue;
      stage.style.setProperty(token, value);
      changed.add(token);
    }
    for (const swatch of swatches) {
      const name = swatch.dataset.swatchValue;
      const value = declarations[name] ?? base[name];
      if (swatch.textContent !== value) swatch.textContent = value;
    }
    // Draft names only become selectable after a rebuild. Preview their
    // local role edits on the installed colorway they were copied from.
    const source =
      settings.colorways?.[colorway.selectedIndex]?.source ?? colorway.value;
    const scope = selectSpecimenColorway(specimen, source, variation.value);
    specimen.dataset.previewWidth = previewWidth.value;
    paintColorway(scope, roleValues[colorway.value], variation.value);
    syncColorwayContrast(root, resolved, tokens);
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
    draftName.value = settings.name;
    exactSeed.checked = settings.exactSeed;
    for (const input of seedInputs)
      input.value = settings.seeds[input.dataset.seed] ?? '';
    for (const input of tokenInputs) {
      const token = input.dataset.token;
      const inheritsRamp = rampToken.test(token);
      input.value =
        settings.overrides[token] ?? (inheritsRamp ? '' : (base[token] ?? ''));
    }
    for (const input of [...seedInputs, ...tokenInputs, draftName])
      markInvalid(input);
    notice.textContent = '';
    syncColorwayEditor();
  }

  /**
   * Replace the settings and update the exposed builder state.
   *
   * @param {object} next - Settings from the editor or an import.
   */
  function setSettings(next) {
    const valid = normalizeColorwaySettings(next, tokens);
    const nextDeclarations = buildColorwayDeclarations(valid, tokens);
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
    const generated = buildColorwayDeclarations(
      { ...settings, overrides: {} },
      tokens,
    );
    for (const input of tokenInputs) {
      const token = input.dataset.token;
      if (rampToken.test(token)) {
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
    } else if (target === draftName) {
      next.name = value;
    } else if (target === exactSeed) {
      next.exactSeed = target.checked;
    } else {
      return;
    }
    try {
      const valid = normalizeColorwaySettings(next, tokens);
      declarations = buildColorwayDeclarations(valid, tokens);
      settings = valid;
    } catch (error) {
      markInvalid(target, error.message);
      notice.textContent = error.message;
      return;
    }
    markInvalid(target);
    notice.textContent = '';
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

  /** Restore the installed mappings without changing the applied snapshot. */
  function resetDraft() {
    setSettings({});
    notice.textContent =
      'Draft reset to installed values. Clear Preview to end an applied preview.';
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
  reset.addEventListener('click', resetDraft);
  previewWidth.addEventListener('change', renderPreview);

  syncControls();
  syncPaletteHints();
  renderPreview();
  const controller = { getSettings, setSettings, getDeclarations };
  controllers.set(root, controller);
  return controller;
}
