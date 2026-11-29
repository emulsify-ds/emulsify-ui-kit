/**
 * @file Finds undeclared variables in main templates with Twig.js's parser.
 */

import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const requireCore = createRequire(
  require.resolve('@emulsify/core/package.json'),
);
const twig = requireCore('twig').factory();
const specialVariables = ['loop', '_self', '_context'];

function checkExpression(expression, allowed, undeclared) {
  if (expression === null || typeof expression !== 'object') return;
  if (
    expression.type === 'Twig.expression.type.variable' &&
    !allowed.has(expression.value)
  ) {
    undeclared.add(expression.value);
  }
  // The parser gives strings, property names, static map keys, and named
  // arguments distinct token types. Nested expressions can still read inputs.
  for (const child of Object.values(expression)) {
    checkExpression(child, allowed, undeclared);
  }
}

function* contextKeys(stack) {
  const start = 'Twig.expression.type.object.start';
  const end = 'Twig.expression.type.object.end';
  if (stack?.[0]?.type !== start || stack.at(-1).type !== end) return;
  let depth = 0;
  for (const token of stack) {
    if (token.type === start) depth += 1;
    if (token.type === end) depth -= 1;
    if (
      depth === 1 &&
      token.operator === ':' &&
      typeof token.key === 'string'
    ) {
      yield token.key;
    }
  }
}

function blockScope(allowed, logic) {
  switch (logic.type) {
    case 'Twig.logic.type.for':
      return new Set([...allowed, logic.keyVar, logic.valueVar]);
    case 'Twig.logic.type.macro':
      return new Set([...allowed, ...logic.parameters]);
    case 'Twig.logic.type.embed':
    case 'Twig.logic.type.with':
      return new Set([...allowed, ...contextKeys(logic.withStack)]);
    case 'Twig.logic.type.block':
      return new Set(allowed);
    default:
      return allowed;
  }
}

function checkTokens(tokens, allowed, undeclared) {
  for (const node of tokens) {
    if (node.type === 'output')
      checkExpression(node.stack, allowed, undeclared);
    if (node.type !== 'logic') continue;

    const { output = [], conditional, ...logic } = node.token;
    checkExpression(logic, allowed, undeclared);
    const scope = blockScope(allowed, logic);
    checkExpression(conditional, scope, undeclared);
    checkTokens(output, scope, undeclared);

    if (
      ['Twig.logic.type.set', 'Twig.logic.type.setcapture'].includes(logic.type)
    ) {
      for (const key of logic.key.split(',').map((name) => name.trim())) {
        allowed.add(key);
      }
    }
    if (logic.type === 'Twig.logic.type.import') allowed.add(logic.contextName);
  }
}

export function checkTwigInputs(source, names, issue) {
  let tokens;
  try {
    ({ tokens } = twig.twig({ data: source, rethrow: true }));
  } catch (error) {
    issue(`invalid Twig (${error.message})`);
    return;
  }

  const undeclared = new Set();
  checkTokens(tokens, new Set([...names, ...specialVariables]), undeclared);
  for (const name of undeclared) issue(`read undeclared Twig input ${name}`);
}
