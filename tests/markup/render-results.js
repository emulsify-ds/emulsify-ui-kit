/**
 * @file Reports normalized HTML differences between Twig.js and PHP.
 */

import { appendFileSync, readFileSync } from 'node:fs';

export function serializeMarkup(markup) {
  const template = document.createElement('template');
  template.content.append(markup.cloneNode(true));
  return template.innerHTML;
}

function firstDifference(expected, actual) {
  let index = 0;
  while (index < expected.length && expected[index] === actual[index])
    index += 1;
  const excerpt = (value) =>
    value
      .slice(Math.max(0, index - 25), index + 65)
      .replaceAll('\n', ' ')
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('|', '&#124;');
  return [index + 1, excerpt(expected), excerpt(actual)];
}

// The PHP and JS renderers can differ in whitespace around SVGs. Compare
// scope owners and values independently in every case, including those with
// known differences elsewhere in their markup.
function colorwayScopes(markup) {
  return Array.from(
    markup.querySelectorAll('[data-component-colorway]'),
    (element) => [
      element.localName,
      element.classList.contains('js-container'),
      element.dataset.componentColorway,
    ],
  );
}

// Drupal adds the SDC plugin ID to component attributes. Check it against
// the installed theme and the component cases before comparing shared HTML.
function checkDrupalIds(markup, result, ids) {
  const { component, label, drupalTheme } = result;
  // Some components emit no attributes. Hero always forwards its own.
  if (
    component === 'hero' &&
    !markup.querySelector(`[data-component-id="${drupalTheme}:hero"]`)
  )
    throw new Error(`Hero (${label}) lost its Drupal component ID`);

  for (const element of markup.querySelectorAll('[data-component-id]')) {
    const id = element.dataset.componentId;
    if (!ids.has(id))
      throw new Error(`${component} (${label}): unexpected SDC ID ${id}`);
    element.removeAttribute('data-component-id');
  }
}

export function compareRenderResults(casesFile, resultsFile, normalize) {
  const cases = JSON.parse(readFileSync(casesFile, 'utf8'));
  const results = JSON.parse(readFileSync(resultsFile, 'utf8'));
  if (
    !Array.isArray(cases) ||
    !cases.length ||
    !Array.isArray(results) ||
    results.length !== cases.length
  ) {
    throw new Error('Expected one PHP result per Twig.js render case.');
  }

  const theme = results[0]?.drupalTheme;
  const drupalIds = new Set(
    cases
      .filter((entry) => !entry.template)
      .map(({ component }) => `${theme}:${component}`),
  );
  const differences = [];
  const expectedEscapes = [];
  const markupFailures = [];
  for (const [
    index,
    { component, label, html, expectedPhpHtml },
  ] of cases.entries()) {
    const result = results[index];
    if (
      result?.component !== component ||
      result?.label !== label ||
      result?.drupalTheme !== theme ||
      typeof html !== 'string' ||
      typeof result.html !== 'string'
    ) {
      throw new Error(
        `Missing or invalid PHP result for ${component} (${label}).`,
      );
    }
    const actualMarkup = normalize(result.html);
    if (theme) checkDrupalIds(actualMarkup, result, drupalIds);
    const actual = serializeMarkup(actualMarkup);
    const expected = expectedPhpHtml ?? html;
    if (actual !== expected) {
      if (
        expected.includes('data-component-colorway') ||
        actual.includes('data-component-colorway')
      ) {
        const from = JSON.stringify(colorwayScopes(normalize(expected)));
        const to = JSON.stringify(colorwayScopes(actualMarkup));
        if (from !== to) {
          markupFailures.push(
            `${component} (${label}) colorway scopes: expected ${from}, rendered ${to}`,
          );
        }
      }
      const [offset, excerpt, rendered] = firstDifference(expected, actual);
      differences.push(
        `| ${component} | ${label.replaceAll('|', '&#124;')} | ${offset} | <code>${excerpt}</code> | <code>${rendered}</code> |`,
      );
      if (expectedPhpHtml !== undefined) {
        markupFailures.push(
          `${component} (${label}) at character ${offset}: expected ${excerpt}, rendered ${rendered}`,
        );
      }
    } else if (expected !== html) {
      expectedEscapes.push(`${component} (${label})`);
    }
  }

  const directMatches =
    cases.length - differences.length - expectedEscapes.length;
  const total = `${directMatches}/${cases.length} PHP renders match Twig.js directly. ${expectedEscapes.length} expected escaping differences.`;
  console.info(total);
  if (expectedEscapes.length) {
    console.info(`Expected PHP escaping:\n- ${expectedEscapes.join('\n- ')}`);
  }
  if (process.env.GITHUB_STEP_SUMMARY) {
    const report = ['## Twig PHP comparison', '', total, ''];
    if (expectedEscapes.length) {
      report.push(
        'PHP escaped plain strings in these cases.',
        '',
        ...expectedEscapes.map((label) => `- ${label}`),
        '',
      );
    }
    if (differences.length) {
      report.push(
        '| Component | Case | Character | Expected HTML | Twig PHP |',
        '| --- | --- | --- | --- | --- |',
        ...differences,
        '',
      );
    }
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, report.join('\n') + '\n');
  }
  if (markupFailures.length) {
    throw new Error(
      `PHP markup or escaping regressions:\n${markupFailures.join('\n')}`,
    );
  }
}
