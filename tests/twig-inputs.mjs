/**
 * @file Checks inputs and slot blocks in main templates with Twig.js's parser.
 */

import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const requireCore = createRequire(
  require.resolve('@emulsify/core/package.json'),
);
const twig = requireCore('twig').factory();
const specialVariables = ['loop', '_self', '_context'];
const block = 'Twig.logic.type.block';
const shortBlock = 'Twig.logic.type.shortblock';
const outputTypes = new Set([
  'output',
  'output_whitespace_pre',
  'output_whitespace_post',
  'output_whitespace_both',
]);
const separateOutput = new Set([
  block,
  shortBlock,
  'Twig.logic.type.macro',
  'Twig.logic.type.setcapture',
]);

function* expressionVariables(expression) {
  if (expression === null || typeof expression !== 'object') return;
  if (expression.type === 'Twig.expression.type.variable')
    yield expression.value;
  // The parser gives strings, property names, static map keys, and named
  // arguments distinct token types. Nested expressions can still read inputs.
  for (const child of Object.values(expression)) {
    yield* expressionVariables(child);
  }
}

function checkExpression(expression, allowed, undeclared) {
  for (const name of expressionVariables(expression)) {
    if (!allowed.has(name)) undeclared.add(name);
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
    case block:
      return new Set(allowed);
    default:
      return allowed;
  }
}

function checkTokens(tokens, allowed, undeclared) {
  for (const node of tokens) {
    if (outputTypes.has(node.type))
      checkExpression(node.stack, allowed, undeclared);
    if (node.type !== 'logic') continue;

    const { output = [], conditional, ...logic } = node.token;
    checkExpression(logic, allowed, undeclared);
    const scope = blockScope(allowed, logic);
    checkExpression(conditional, scope, undeclared);
    if (logic.type === shortBlock) checkExpression(output, scope, undeclared);
    else checkTokens(output, scope, undeclared);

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

function printsSlot(tokens, name) {
  return tokens.some(({ type, stack, token }) => {
    if (outputTypes.has(type))
      return [...expressionVariables(stack)].includes(name);
    return (
      token?.output &&
      !separateOutput.has(token.type) &&
      printsSlot(token.output, name)
    );
  });
}

function checkBlocks(tokens, slots, issue) {
  for (const { token } of tokens) {
    if (!token?.output) continue;
    const { blockName, output, type } = token;
    if (type === block || type === shortBlock) {
      if (!slots.has(blockName)) {
        issue(`block ${blockName} is not a declared slot`);
      } else {
        const prints =
          type === shortBlock
            ? [...expressionVariables(output)].includes(blockName)
            : printsSlot(output, blockName);
        if (!prints)
          issue(`slot block ${blockName} must print its own variable`);
      }
    }
    checkBlocks(output, slots, issue);
  }
}

export function checkTwigInputs(source, names, issue, slots) {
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
  if (slots) checkBlocks(tokens, new Set(slots), issue);
}
