import { RetroPalette, getAccentInk, isLightBackground } from '../theme/palettes';

export interface HardwareColors {
  body: string;
  /** Print on the body. */
  print: string;
  key: string;
  keyInk: string;
  /** The key that matters most: A, send. */
  main: string;
  mainInk: string;
  lightBody: boolean;
}

export const FONT = { regular: 'InstrumentSans', bold: 'InstrumentSans-Bold', lcd: 'InstrumentSans-Bold' };

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

/** `over` laid on `under`, share 0..1. */
export function mix(over: string, under: string, share: number): string {
  const a = channels(over);
  const b = channels(under);
  return `#${a.map((v, i) => Math.round(v * share + b[i] * (1 - share)).toString(16).padStart(2, '0')).join('')}`;
}

const brightness = (hex: string) => {
  const [r, g, b] = channels(hex);
  return (r * 299 + g * 587 + b * 114) / 1000;
};

export function getHardwareColors(palette: RetroPalette): HardwareColors {
  if (palette.id === 'metaframe') {
    return {
      body: '#D64000', print: '#FFFFFF', key: '#1F1F1F', keyInk: '#FFFFFF', main: '#E9E6DD', mainInk: '#141414', lightBody: false,
    };
  }
  // The other themes were drawn as nearly black panels; a real shell needs enough light to show its edges and shadows.
  const body = brightness(palette.deckBg) < 42 ? mix(palette.bezelAccent, palette.deckBg, 0.16) : palette.deckBg;
  const lightBody = isLightBackground(body);
  const key = lightBody || brightness(palette.buttonBg) > 60 ? palette.buttonBg : mix('#FFFFFF', palette.buttonBg, 0.06);
  const main = palette.keypadAccent || palette.bezelAccent;
  return {
    body,
    print: lightBody ? '#141414' : '#FFFFFF',
    key,
    keyInk: isLightBackground(key) ? '#141414' : '#FFFFFF',
    main,
    mainInk: getAccentInk(main),
    lightBody,
  };
}
