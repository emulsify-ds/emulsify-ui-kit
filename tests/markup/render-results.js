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
      typeof html !== 'string' ||
      typeof result.html !== 'string'
    ) {
      throw new Error(
        `Missing or invalid PHP result for ${component} (${label}).`,
      );
    }
    const actual = serializeMarkup(normalize(result.html));
    const expected = expectedPhpHtml ?? html;
    if (actual !== expected) {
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
