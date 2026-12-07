/**
 * @file Validates prop samples and the inputs passed across component includes.
 */

import { basename } from 'node:path';

import Ajv from 'ajv';
import addFormats from 'ajv-formats';

const escapePointer = (key) => key.replaceAll('~', '~0').replaceAll('/', '~1');
const unescapePointer = (key) =>
  key.replaceAll('~1', '/').replaceAll('~0', '~');

function omitTwigMapOrder(key, value) {
  // Twig.js map literals keep an enumerable ordering index. PHP maps don't.
  if (
    key === '_keys' &&
    Array.isArray(value) &&
    value.length === Object.keys(this).length - 1 &&
    value.every((item) => typeof item === 'string' && Object.hasOwn(this, item))
  ) {
    return undefined;
  }
  return value;
}

function castEmptyObjects(data, errors) {
  let changed = false;
  for (const { keyword, params, instancePath } of errors ?? []) {
    if (keyword !== 'type' || ![params.type].flat().includes('object'))
      continue;
    const path = instancePath.slice(1).split('/').map(unescapePointer);
    const key = path.pop();
    const parent = path.reduce((value, segment) => value?.[segment], data);
    if (Array.isArray(parent?.[key]) && parent[key].length === 0) {
      parent[key] = {};
      changed = true;
    }
  }
  return changed;
}

export function createPropChecks(schemas) {
  const ajv = new Ajv({
    allErrors: true,
    allowUnionTypes: true,
    strict: false,
  });
  addFormats(ajv);
  const components = new Map();
  const ids = new Map();
  for (const [file, props] of schemas) {
    const id = new URL(file, 'https://emulsify-ui-kit.test/').href;
    ajv.addSchema({ ...props, $id: id });
    ids.set(file, id);
    if (file.endsWith('.component.yml')) {
      components.set(basename(file, '.component.yml'), { id, props });
    }
  }

  const propValidator = (file, prop) =>
    ajv.getSchema(`${ids.get(file)}#/properties/${escapePointer(prop)}`);

  return {
    optionalNulls() {
      const issues = [];
      for (const [file, props] of schemas) {
        for (const prop of Object.keys(props.properties ?? {})) {
          if (props.required?.includes(prop)) continue;
          if (!propValidator(file, prop)(null)) {
            issues.push(`${file}: optional prop ${prop} must accept null`);
          }
        }
      }
      return issues;
    },
    samples() {
      const issues = [];
      let count = 0;
      for (const [file, props] of schemas) {
        for (const [prop, schema] of Object.entries(props.properties ?? {})) {
          const validate = propValidator(file, prop);
          const samples = (schema.examples ?? []).map((value, index) => [
            `example ${index + 1}`,
            value,
          ]);
          if (Object.hasOwn(schema, 'default')) {
            samples.push(['default', schema.default]);
          }
          for (const [label, value] of samples) {
            count += 1;
            if (!validate(value)) {
              issues.push(
                `${file}: ${prop} ${label} ${ajv.errorsText(validate.errors)}`,
              );
            }
          }
        }
      }
      return { count, issues };
    },
    include({ parent, component, context }) {
      const { id, props } = components.get(component);
      // Drupal projects only the declared props, then validates their JSON
      // representation. JSON serialization also unboxes Twig.js safe strings.
      const data = JSON.parse(
        JSON.stringify(
          Object.fromEntries(
            Object.keys(props.properties ?? {}).map((name) => [
              name,
              context[name],
            ]),
          ),
          omitTwigMapOrder,
        ),
      );
      const validate = ajv.getSchema(id);
      let valid = validate(data);
      // Drupal's loose type check accepts an empty PHP array as an object.
      while (!valid && castEmptyObjects(data, validate.errors)) {
        valid = validate(data);
      }
      return valid
        ? null
        : `${parent} → ${component}: ${ajv.errorsText(validate.errors)}`;
    },
  };
}
