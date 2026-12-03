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
  transform: {
    'src/base/icons/icons\\.stories\\.js$':
      '<rootDir>/tests/markup/vite-glob.cjs',
    'src/components/icon/icon\\.stories\\.js$':
      '<rootDir>/tests/markup/vite-glob.cjs',
  },
  collectCoverageFrom: [
    'components/**/*.{js,mjs,cjs}',
    'src/**/*.{js,mjs,cjs}',
    '!src/tokens/build-tokens.mjs',
  ],
  coverageDirectory: '.coverage',
  passWithNoTests: true,
};
