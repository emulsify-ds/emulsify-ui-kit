/** @file Load the kit’s Storybook config when installed. */
import { existsSync } from 'node:fs';

const kit = existsSync(new URL('./kit/main.js', import.meta.url))
  ? await import('./kit/main.js')
  : {};

export const extendConfig = kit.extendConfig ?? ((config) => config);
export default { ...kit.default };
