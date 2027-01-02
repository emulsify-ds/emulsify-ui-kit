/**
 * @file Keys computed style snapshots and compares captures without a browser.
 */

export function elementKey(parent, tag, sameTagIndex, classes) {
  const sortedClasses = [...new Set(classes)].sort();
  // Encode punctuation that could otherwise make one class look like two.
  const suffix = sortedClasses
    .map((name) => '.' + encodeURIComponent(name).replaceAll('.', '%2E'))
    .join('');
  return `${parent}/${encodeURIComponent(tag)}[${sameTagIndex}]${suffix}`;
}

const patternKeys = ['story', 'element', 'property'];
const allowKeys = new Set([...patternKeys, 'reason']);
const record = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value);
const nonemptyString = (value) =>
  typeof value === 'string' && value.trim().length > 0;

export function compileAllowlist(entries) {
  if (!Array.isArray(entries)) {
    throw new TypeError('The style parity allow file must contain an array.');
  }
  return entries.map((entry, index) => {
    const label = `Style parity allow entry ${index + 1}`;
    if (
      !record(entry) ||
      Object.keys(entry).some((key) => !allowKeys.has(key)) ||
      [...allowKeys].some((key) => !nonemptyString(entry[key]))
    ) {
      throw new TypeError(
        `${label} needs story, element, and property patterns and a reason.`,
      );
    }
    const patterns = patternKeys.map((key) => {
      try {
        return new RegExp(entry[key], 'u');
      } catch (error) {
        throw new TypeError(`${label} has an invalid ${key} pattern.`, {
          cause: error,
        });
      }
    });
    return { patterns, reason: entry.reason };
  });
}

export function caseKey({ story, viewport, variation }) {
  return JSON.stringify([story, viewport, variation]);
}

export function validateCapture(capture) {
  if (
    !record(capture) ||
    capture.version !== 1 ||
    !Array.isArray(capture.cases) ||
    capture.cases.length === 0
  ) {
    throw new TypeError(
      'Expected a nonempty style parity capture at version 1.',
    );
  }
  const keys = new Set();
  for (const entry of capture.cases) {
    if (
      !record(entry) ||
      !nonemptyString(entry.story) ||
      !nonemptyString(entry.viewport) ||
      !['light', 'dark'].includes(entry.variation) ||
      !record(entry.states) ||
      !Object.hasOwn(entry.states, 'default')
    ) {
      throw new TypeError(
        'Each style parity case needs a story, viewport, variation, and default state.',
      );
    }
    const key = caseKey(entry);
    if (keys.has(key))
      throw new TypeError(`Duplicate style parity case ${key}.`);
    keys.add(key);

    for (const [state, elements] of Object.entries(entry.states)) {
      if (
        !nonemptyString(state) ||
        !record(elements) ||
        Object.keys(elements).length === 0 ||
        Object.entries(elements).some(
          ([element, styles]) =>
            !nonemptyString(element) ||
            !record(styles) ||
            Object.values(styles).some((value) => typeof value !== 'string'),
        )
      ) {
        throw new TypeError(
          `Invalid style parity state ${state} in case ${key}.`,
        );
      }
    }
  }
}

const union = (before, after) => [...new Set([...before, ...after])].sort();

export function diffCase(before, after, allow = []) {
  const { story, viewport, variation } = before ?? after;
  const previous = before?.states;
  const next = after?.states;
  const differences = [];
  const add = (state, element, property, before, after) => {
    const difference = {
      story,
      viewport,
      variation,
      state,
      element,
      property,
      before,
      after,
    };
    const allowed = allow.find(({ patterns }) =>
      patterns.every((pattern, index) =>
        pattern.test(difference[patternKeys[index]]),
      ),
    );
    if (allowed) difference.reason = allowed.reason;
    differences.push(difference);
  };
  if (!previous || !next) {
    add(
      '(all states)',
      '(story root)',
      '@case',
      previous ? 'present' : null,
      next ? 'present' : null,
    );
    return differences;
  }

  for (const state of union(Object.keys(previous), Object.keys(next))) {
    const oldElements = Object.hasOwn(previous, state) ? previous[state] : null;
    const newElements = Object.hasOwn(next, state) ? next[state] : null;
    if (!oldElements || !newElements) {
      add(
        state,
        '(story root)',
        '@state',
        oldElements ? 'present' : null,
        newElements ? 'present' : null,
      );
      continue;
    }
    for (const element of union(
      Object.keys(oldElements),
      Object.keys(newElements),
    )) {
      const oldStyles = Object.hasOwn(oldElements, element)
        ? oldElements[element]
        : null;
      const newStyles = Object.hasOwn(newElements, element)
        ? newElements[element]
        : null;
      if (!oldStyles || !newStyles) {
        add(
          state,
          element,
          '@element',
          oldStyles ? 'present' : null,
          newStyles ? 'present' : null,
        );
        continue;
      }
      for (const property of union(
        Object.keys(oldStyles),
        Object.keys(newStyles),
      )) {
        const before = Object.hasOwn(oldStyles, property)
          ? oldStyles[property]
          : null;
        const after = Object.hasOwn(newStyles, property)
          ? newStyles[property]
          : null;
        if (before !== after) add(state, element, property, before, after);
      }
    }
  }
  return differences;
}
