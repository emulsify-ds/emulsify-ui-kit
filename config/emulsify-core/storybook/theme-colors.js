/**
 * @file Defines the palettes for the Storybook manager and documentation.
 */

const fonts = {
  fontBase: 'Inter, system-ui, -apple-system, sans-serif',
  fontCode: 'ui-monospace, SFMono-Regular, Consolas, monospace',
};

export const managerPalette = {
  ...fonts,
  base: 'dark',
  appBg: '#00405B',
  appContentBg: '#00202E',
  appHoverBg: '#005F89',
  appBorderColor: '#005F89',
  appPreviewBg: '#FFFFFF',
  textColor: '#FFFFFF',
  textMutedColor: '#CCECFA',
  textInverseColor: '#00202E',
  colorPrimary: '#FFA705',
  colorSecondary: '#009FE4',
  barBg: '#00202E',
  barTextColor: '#CCECFA',
  barHoverColor: '#FFFFFF',
  barSelectedColor: '#FFA705',
  inputBg: '#00202E',
  inputBorder: '#66C5EF',
  inputTextColor: '#FFFFFF',
  inputBorderRadius: 4,
  buttonBg: '#00405B',
  buttonBorder: '#66C5EF',
  booleanBg: '#00202E',
  booleanSelectedBg: '#0077AA',
};

export const docsPalette = {
  ...fonts,
  base: 'light',
  appBg: '#E6F5FC',
  appContentBg: '#FFFFFF',
  appHoverBg: '#E6F5FC',
  appBorderColor: '#7F878B',
  appPreviewBg: '#FFFFFF',
  textColor: '#00202E',
  textMutedColor: '#29373D',
  textInverseColor: '#FFFFFF',
  colorPrimary: '#005F89',
  colorSecondary: '#005F89',
  barBg: '#FFFFFF',
  barTextColor: '#29373D',
  barHoverColor: '#005F89',
  barSelectedColor: '#005F89',
  inputBg: '#FFFFFF',
  inputBorder: '#7F878B',
  inputTextColor: '#00202E',
  inputBorderRadius: 4,
  buttonBg: '#FFFFFF',
  buttonBorder: '#7F878B',
  booleanBg: '#7F878B',
  booleanSelectedBg: '#FFFFFF',
};
