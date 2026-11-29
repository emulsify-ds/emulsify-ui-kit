/**
 * @file Adapts Vite glob imports for the Jest markup tests.
 */

const { globSync } = require('node:fs');

// Resolve the root-relative icon glob used by the Base/Icons story.
module.exports = {
  process(source, filename, { config }) {
    const code = source.replace(
      /import\.meta\.glob\(['"]\/(assets\/icons\/\*\.svg)['"]\)/u,
      (_, pattern) =>
        JSON.stringify(
          Object.fromEntries(
            globSync(pattern, { cwd: config.rootDir }).map((file) => [
              `/${file}`,
              null,
            ]),
          ),
        ),
    );
    return { code };
  },
};
