/**
 * @file Loads the skin token contract and resolves installed skin overrides.
 */

import { readdir, readFile } from 'node:fs/promises';
import { shadowCss, tokenTypeMatches } from '../util/skin-token-values.js';

const skinDirectory = new URL('../skins/', import.meta.url);
const skinName = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/u;
async function readJson(file, optional = false) {
  try {
    return JSON.parse(await readFile(file, 'utf8'));
  } catch (error) {
    if (optional && error.code === 'ENOENT') return undefined;
    throw error;
  }
}

function entries(directory) {
  return readdir(directory, { withFileTypes: true }).catch((error) => {
    if (error.code !== 'ENOENT') throw error;
    return [];
  });
}

/** Reads labels, hooks, and parents directly from the installed packages. */
export async function readSkinMetadata(directory = skinDirectory) {
  const skins = [];
  for (const entry of await entries(directory)) {
    if (!entry.isDirectory() || entry.name.startsWith('.')) continue;
    const name = entry.name;
    const data = await readJson(new URL(`${name}/skin.json`, directory));
    if (
      !skinName.test(name) ||
      name === 'none' ||
      data?.name !== name ||
      (data.extends !== undefined && !skinName.test(data.extends)) ||
      (data.settings !== undefined && !object(data.settings)) ||
      (data.hooks !== undefined && !Array.isArray(data.hooks))
    ) {
      throw new Error(`Invalid skin metadata in "${name}/skin.json".`);
    }
    skins.push([
      name,
      {
        label: data.label || name,
        hooks: data.hooks ?? [],
        extends: data.extends,
        ...(data.settings && { settings: data.settings }),
      },
    ]);
  }
  return Object.fromEntries(skins.sort(([a], [b]) => a.localeCompare(b)));
}

function object(value) {
  return value && typeof value === 'object' && !Array.isArray(value);
}

function mergeValues(parent, patch, contract, skin, file) {
  if (!object(patch))
    throw new Error(`Expected a token object in "${skin}/tokens/${file}".`);
  const tokens = { ...parent };
  for (const [group, overrides] of Object.entries(patch)) {
    if (group.startsWith('$')) continue;
    if (
      !Object.hasOwn(contract, group) ||
      group === 'typography' ||
      !object(overrides)
    ) {
      throw new Error(`Skin "${skin}" has an unknown token group "${group}".`);
    }
    tokens[group] = { ...parent[group] };
    for (const [name, override] of Object.entries(overrides)) {
      if (name.startsWith('$')) continue;
      const path = `${group}.${name}`;
      const token =
        Object.hasOwn(contract[group], name) && contract[group][name];
      if (!token)
        throw new Error(`Skin "${skin}" has an unknown token "${path}".`);
      const value =
        token.$type === 'shadow'
          ? shadowCss(override?.$value)
          : override?.$value;
      const alias =
        typeof value === 'string' && /^\{([\w-]+)\.([\w-]+)\}$/u.exec(value);
      const compatibleAlias =
        alias &&
        Object.hasOwn(contract, alias[1]) &&
        Object.hasOwn(contract[alias[1]], alias[2]) &&
        contract[alias[1]][alias[2]].$type === token.$type;
      if (
        (override?.$type !== undefined && override.$type !== token.$type) ||
        typeof value !== 'string' ||
        (!compatibleAlias && !tokenTypeMatches(token.$type, value))
      ) {
        throw new Error(
          `Skin "${skin}" token "${path}" must have type "${token.$type}".`,
        );
      }
      tokens[group][name] = { ...token, $value: value };
    }
  }
  return tokens;
}

/** Applies each ancestor's DTCG values over the shared neutral defaults. */
export async function readSkinTokens(
  project = new URL('../../', import.meta.url),
) {
  const directory = new URL('src/skins/', project);
  const [contract, skins, settings, config] = await Promise.all([
    readJson(new URL('src/tokens/skin.tokens.json', project)),
    readSkinMetadata(directory),
    readJson(new URL('skins.json', directory), true),
    readJson(new URL('project.emulsify.json', project), true),
  ]);
  const resolved = new Map();

  async function resolve(name, chain = []) {
    if (chain.includes(name)) {
      throw new Error(
        `Skin inheritance cycle: ${[...chain, name].join(' -> ')}.`,
      );
    }
    if (resolved.has(name)) return resolved.get(name);
    if (!Object.hasOwn(skins, name))
      throw new Error(`Unknown parent skin "${name}".`);

    const parent = skins[name].extends;
    let values = parent ? await resolve(parent, [...chain, name]) : contract;
    if (parent && skins[parent].settings) {
      skins[name].settings = {
        ...skins[parent].settings,
        ...skins[name].settings,
      };
    }
    const tokenDir = new URL(`${name}/tokens/`, directory);
    const files = (await entries(tokenDir))
      .filter((entry) => entry.isFile() && entry.name.endsWith('.tokens.json'))
      .map((entry) => entry.name)
      .sort();
    for (const file of files) {
      values = mergeValues(
        values,
        await readJson(new URL(file, tokenDir)),
        contract,
        name,
        file,
      );
    }
    resolved.set(name, values);
    return values;
  }

  const names = Object.keys(skins);
  for (const name of names) await resolve(name);
  const defaultSkin =
    config?.system?.skin ??
    settings?.default ??
    (names.length === 1 ? names[0] : 'none');
  const baseDirectory =
    config?.variant?.structureImplementations?.find(
      ({ name }) => name === 'base',
    )?.directory ?? 'src/base';
  return { contract, skins, resolved, defaultSkin, baseDirectory };
}
