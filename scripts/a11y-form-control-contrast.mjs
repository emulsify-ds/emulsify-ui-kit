/**
 * @file Verifies Axe's pseudo-content contrast reviews on native form controls.
 */

import { measureRenderedContrast } from './a11y-rendered-contrast.mjs';

/**
 * Measures control text and visible options on opaque painted field surfaces.
 * @param {string[]} selectors - Axe's reported controls.
 * @param {string} scope - The Kitchen Sink sections on the audited background.
 * @returns {Promise<object[]>} The completed measurements and native file controls.
 */
async function measureFieldContrast(selectors, scope) {
  const { Color, flattenColors, getContrast } = window.axe.commons.color;
  const { incomplete, violations } = await window.axe.run({
    runOnly: ['color-contrast'],
  });
  const unresolved = new Set(
    incomplete
      .flatMap(({ nodes }) => nodes)
      .filter(
        ({ any }) =>
          any.length &&
          any.every(({ data }) => data?.messageKey === 'pseudoContent'),
      )
      .filter(
        ({ target }) => target.length === 1 && typeof target[0] === 'string',
      )
      .map(({ target }) => document.querySelector(target[0])),
  );
  for (const { nodes } of violations) {
    for (const { target } of nodes) {
      if (target.length === 1 && typeof target[0] === 'string')
        unresolved.delete(document.querySelector(target[0]));
    }
  }

  const control = [
    'textarea',
    'select:not(:open)',
    'input:is([type="text"],[type="password"],[type="email"],[type="search"],[type="tel"],[type="url"],[type="number"],[type="date"],[type="time"],[type="datetime-local"],[type="month"],[type="week"],[type="file"],:not([type]))',
  ].join(', ');
  const frame = '.form-input__control, .form-input__combobox';
  const canvas = document.createElement('canvas').getContext('2d');

  /**
   * Converts computed colors to the browser's sRGB result.
   * @param {string} paint - A computed color.
   * @param {number} [opacity=1] - Additional opacity, such as for placeholders.
   * @returns {object} The Axe color representation.
   */
  function color(paint, opacity = 1) {
    canvas.clearRect(0, 0, 1, 1);
    canvas.globalAlpha = opacity;
    canvas.fillStyle = paint;
    canvas.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = canvas.getImageData(0, 0, 1, 1).data;
    return new Color().parseString(`rgba(${r},${g},${b},${a / 255})`);
  }

  /**
   * Rejects styles that make a flat contrast ratio insufficient.
   * @param {CSSStyleDeclaration} style - Computed style of the painted box.
   * @returns {boolean} Whether the box can be measured without compositing effects.
   */
  function simplePaint(style) {
    return (
      style.visibility === 'visible' &&
      style.opacity === '1' &&
      style.filter === 'none' &&
      style.mixBlendMode === 'normal'
    );
  }

  /**
   * Checks for a painted generated box between the text and its backing surface.
   * @param {Element} element - A control or its backing frame.
   * @returns {boolean} Whether a generated box could alter the background.
   */
  function hasGeneratedPaint(element) {
    return ['::before', '::after'].some((pseudo) => {
      const style = getComputedStyle(element, pseudo);
      return (
        !['none', 'normal'].includes(style.content) &&
        (style.content !== '""' ||
          style.backgroundImage !== 'none' ||
          color(style.backgroundColor).alpha > 0 ||
          style.boxShadow !== 'none')
      );
    });
  }

  /**
   * Resolves only the control's own opaque fill or that of its known frame.
   * @param {HTMLElement} element - The audited form control.
   * @returns {object|null} The opaque backing color when one can be proved.
   */
  function opaqueFill(element) {
    const paper = element.closest(frame);
    const box = element.getBoundingClientRect();
    let background = color('transparent');
    for (let node = element; node; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.backgroundImage !== 'none' || hasGeneratedPaint(node))
        return null;
      background = flattenColors(background, color(style.backgroundColor));
      if (background.alpha === 1) {
        const bounds = node.getBoundingClientRect();
        return box.x >= bounds.x &&
          box.y >= bounds.y &&
          box.right <= bounds.right &&
          box.bottom <= bounds.bottom
          ? background
          : null;
      }
      if (!paper || node === paper) return null;
    }
    return null;
  }

  /**
   * Computes a contrast ratio and the WCAG size-dependent threshold.
   * @param {CSSStyleDeclaration} style - The text or placeholder style.
   * @param {object} fill - The opaque background.
   * @param {string} text - The text run's purpose for the report.
   * @returns {object} The measured contrast and its threshold.
   */
  function measure(style, fill, text) {
    const font = Number.parseFloat(style.fontSize);
    const bold = Number.parseFloat(style.fontWeight) >= 700;
    const ink = color(style.webkitTextFillColor, Number(style.opacity));
    return {
      text,
      ratio: getContrast(fill, flattenColors(ink, fill)),
      minimum: font >= 24 || (font >= 56 / 3 && bold) ? 3 : 4.5,
    };
  }

  const measurements = [];
  const scroll = { left: scrollX, top: scrollY, behavior: 'instant' };
  try {
    for (const selector of selectors) {
      const element = document.querySelector(selector);
      if (
        !element?.matches(control) ||
        !element.closest(scope) ||
        element.closest(':disabled, [aria-disabled="true"]') ||
        !unresolved.has(element)
      )
        continue;

      const style = getComputedStyle(element);
      if (style.webkitTextStrokeWidth !== '0px') continue;
      let simple = true;
      for (let node = element; node && simple; node = node.parentElement)
        simple = simplePaint(getComputedStyle(node));
      if (!simple) continue;
      element.scrollIntoView({
        block: 'center',
        inline: 'nearest',
        behavior: 'instant',
      });
      const { x, y, width, height } = element.getBoundingClientRect();
      // Reject a separate painted control covering the text area.
      const uncovered = [0.25, 0.5, 0.75].every((across) => {
        const hit = document.elementFromPoint(
          x + width * across,
          y + height / 2,
        );
        return hit && element.contains(hit);
      });
      if (!uncovered) continue;
      if (element.type === 'file') {
        measurements.push({ selector, file: true });
        continue;
      }

      const fill = opaqueFill(element);
      if (!fill) continue;
      const ratios = [measure(style, fill, 'field text')];
      if (element.placeholder) {
        const placeholder = getComputedStyle(element, '::placeholder');
        // An empty floating field can show its label in the placeholder area.
        if (placeholder.opacity !== '0') {
          if (placeholder.webkitTextStrokeWidth !== '0px') continue;
          ratios.push(measure(placeholder, fill, 'placeholder'));
        }
      }
      if (element.multiple) {
        for (const option of element.options) {
          if (option.matches(':disabled')) continue;
          const paint = getComputedStyle(option);
          if (!simplePaint(paint) || paint.backgroundImage !== 'none') {
            ratios.length = 0;
            break;
          }
          const optionFill = flattenColors(color(paint.backgroundColor), fill);
          ratios.push(measure(paint, optionFill, 'option'));
        }
      }
      if (ratios.length) measurements.push({ selector, ratios });
    }
  } finally {
    window.scrollTo(scroll);
  }
  return measurements;
}

/**
 * Retains every finding whose native contrast cannot be proved.
 * @param {import('puppeteer').Page} page - The built Storybook preview.
 * @param {object[]} issues - Pa11y findings, including incomplete Axe reviews.
 * @param {string} scope - The Kitchen Sink section selector.
 * @returns {Promise<object[]>} The findings after verifying native controls.
 */
export async function reviewFormControlContrast(page, issues, scope) {
  const candidates = issues.filter(
    ({ code, runnerExtras }) =>
      code === 'color-contrast' && runnerExtras?.needsFurtherReview,
  );
  if (!candidates.length) return issues;
  const measurements = await page.evaluate(
    measureFieldContrast,
    candidates.map(({ selector }) => selector),
    scope,
  );
  const measured = new Map(measurements.map((item) => [item.selector, item]));
  for (const measurement of measurements.filter(({ file }) => file)) {
    const ratios = [];
    for (const part of ['filename', 'button']) {
      const [painted] = await measureRenderedContrast(
        page,
        [measurement.selector],
        part,
      );
      if (!painted?.complete || !painted.ratios.length) {
        ratios.length = 0;
        break;
      }
      ratios.push(...painted.ratios);
    }
    measurement.ratios = ratios;
  }
  return issues.flatMap((issue) => {
    if (!candidates.includes(issue)) return [issue];
    const ratios = measured.get(issue.selector)?.ratios;
    if (!ratios?.length) return [issue];
    const failed = ratios.find(({ ratio, minimum }) => ratio < minimum);
    return failed
      ? [
          {
            ...issue,
            message: `Painted ${failed.text} contrast was ${failed.ratio.toFixed(2)}:1, below ${failed.minimum}:1.`,
          },
        ]
      : [];
  });
}
