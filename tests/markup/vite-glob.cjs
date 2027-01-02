/**
 * @file Adapts Vite glob imports for the Jest markup tests.
 */

const { globSync } = require('node:fs');

// Resolve the root-relative icon glob used by the Base/Icons story.
module.exports = {
  process(source, filename, { config }) {
    // Load the same optional compositions as the kit's Vite build.
    const imports = [];
    const code = source
      .replace(
        /import\.meta\.glob\(\s*['"]\/(src\/storybook\/examples\/components\/[\w-]+\.component\.js)['"],\s*\{\s*eager:\s*true,?\s*\},?\s*\)/gu,
        (_, file) => {
          const name = 'preview' + imports.length;
          imports.push(
            `import * as ${name} from ${JSON.stringify(config.rootDir + '/' + file)};`,
          );
          return '{' + name + '}';
        },
      )
      .replace(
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
    return { code: [...imports, code].join('\n') };
  },
};
