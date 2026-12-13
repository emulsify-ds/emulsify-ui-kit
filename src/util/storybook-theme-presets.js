/**
 * @file Names the built-in Theme Builder palettes.
 */

/**
 * Maps the tuned palette steps to editable builder token names.
 *
 * @param {object} ramps - Sample colors keyed by ramp and step.
 * @returns {object} CSS custom property overrides.
 */
function paletteOverrides(ramps) {
  const overrides = {};
  for (const [ramp, steps] of Object.entries(ramps)) {
    for (const [step, color] of Object.entries(steps))
      overrides[`--pal-${ramp}-${step}`] = color;
  }
  return overrides;
}

export const themeBuilderPresets = {
  Emulsify: { name: 'Emulsify' },
  Basil: {
    name: 'Basil',
    seeds: {
      brand: '#4f9b4f',
      accent: '#d7a42c',
      neutral: '#625b4e',
      support: '#b0466e',
    },
    overrides: {
      // Preserve the hand-tuned sample palette at every step.
      ...paletteOverrides({
        brand: {
          100: '#f0f9ed',
          175: '#e1f5dc',
          200: '#daf1d4',
          225: '#d2edca',
          300: '#ace0a9',
          400: '#8ccb88',
          500: '#6bb66a',
          600: '#4f9b4f',
          700: '#387c3b',
          800: '#265d2d',
          850: '#235628',
          875: '#204d28',
          885: '#1c4725',
          900: '#184121',
          950: '#122f19',
          1000: '#0c2010',
        },
        accent: {
          100: '#fff8e8',
          200: '#ffecd0',
          300: '#f8e1ae',
          400: '#f0cd79',
          500: '#e8bb50',
          600: '#d7a42c',
          700: '#ad7a18',
          800: '#80551a',
          900: '#573915',
          1000: '#2b1e0d',
        },
        neutral: {
          75: '#faf8f3',
          100: '#f3f0e8',
          125: '#ede9de',
          200: '#e1d9ca',
          300: '#b8b09a',
          400: '#8d8574',
          500: '#625b4e',
          550: '#514f45',
          575: '#44443a',
          600: '#36382e',
          700: '#292e25',
          800: '#202318',
          900: '#181912',
          1000: '#0f100b',
        },
        support: {
          100: '#f7eaee',
          200: '#f0d5dc',
          300: '#dfadbc',
          400: '#ce859c',
          500: '#bc6180',
          600: '#b0466e',
          700: '#893454',
          800: '#66263e',
          900: '#451929',
          1000: '#230b13',
        },
      }),
    },
  },
  Plum: {
    name: 'Plum',
    seeds: {
      brand: '#8b60bb',
      accent: '#46ad9d',
      neutral: '#586479',
      support: '#c8643a',
    },
    overrides: {
      // Preserve the hand-tuned sample palette at every step.
      ...paletteOverrides({
        brand: {
          100: '#f6effd',
          175: '#f1e4fb',
          200: '#ecdcf9',
          225: '#e5d8f9',
          300: '#dec9f7',
          400: '#c8a7eb',
          500: '#af82dd',
          600: '#8b60bb',
          700: '#72499d',
          800: '#57367d',
          850: '#4f3072',
          875: '#462b67',
          885: '#3e275e',
          900: '#382253',
          950: '#2a1940',
          1000: '#1c132a',
        },
        accent: {
          100: '#e5f8f4',
          200: '#ccf0e9',
          300: '#b2e6dc',
          400: '#8ed6ca',
          500: '#69c4b4',
          600: '#46ad9d',
          700: '#35897d',
          800: '#2a665e',
          900: '#1b473f',
          1000: '#132d29',
        },
        neutral: {
          75: '#f5f6fa',
          100: '#eceef5',
          125: '#e4e8f0',
          200: '#d6dbea',
          300: '#a9b1c4',
          400: '#7e899f',
          500: '#586479',
          550: '#424b60',
          575: '#384459',
          600: '#2d384c',
          700: '#242d3e',
          800: '#1a2232',
          900: '#151b27',
          1000: '#0c1019',
        },
        support: {
          100: '#f9ebe5',
          200: '#f3d6cb',
          300: '#e4af9a',
          400: '#d68768',
          500: '#c8643a',
          600: '#b44300',
          700: '#913400',
          800: '#6d2601',
          900: '#491903',
          1000: '#250b03',
        },
      }),
    },
  },
};
