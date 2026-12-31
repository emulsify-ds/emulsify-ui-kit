/** @file Load the kit’s preview when installed. */
const [kit = {}] = Object.values(
  import.meta.glob('./kit/preview.js', { eager: true }),
);

export const globalTypes = kit.globalTypes ?? {};
export const initialGlobals = kit.initialGlobals ?? {};
export const loaders = kit.loaders ?? [];
export const decorators = [...(kit.decorators ?? [])];
export const parameters = { ...kit.parameters };
export default parameters;
