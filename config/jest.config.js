/**
 * @file Configures Jest for component, layout, utility, and markup tests.
 */

export default {
  rootDir: '..',
  testEnvironment: 'jsdom',
  testMatch: [
    '<rootDir>/{components,src}/**/*.{test,spec}.{js,mjs,cjs}',
    '<rootDir>/tests/{components,layout,markup,util}/**/*.test.js',
  ],
  moduleNameMapper: {
    '^(.*\\.(?:codepoints|css))\\?raw$': '$1',
    '^(.*\\.woff2)\\?url$': '$1',
  },
  transform: {
    'src/components/icon/icon\\.stories\\.js$':
      '<rootDir>/tests/markup/vite-glob.cjs',
    '\\.(codepoints|woff2|css)$': '<rootDir>/tests/helpers/vite-asset.cjs',
  },
  collectCoverageFrom: [
    'components/**/*.{js,mjs,cjs}',
    'src/**/*.{js,mjs,cjs}',
    '!src/tokens/build-tokens.mjs',
  ],
  coverageDirectory: '.coverage',
  passWithNoTests: true,
};
