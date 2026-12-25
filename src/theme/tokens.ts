import type { PlateColour } from '@/lib/shared';

const light = {
  /** The page, a raised part of it, and a sunken part of it. */
  chalk: '#F7F5F0', surface: '#FFFDF9', sunken: '#ECE8DF',
  ink: '#121214', soft: '#5C5952', line: '#DDD8CC', edge: '#87827A',
  /** The dark metal of the bar. It stays dark in both modes. */
  iron: '#1C1C20', onIron: '#F7F5F0', ironSoft: '#B5B1A8',
  /** The four gym plates, each with one meaning. */
  action: '#D92D20', onAction: '#FFFFFF',
  progress: '#1D4ED8',
  food: '#F5B700', onFood: '#121214',
  done: '#15803D', onDone: '#FFFFFF',
  danger: '#B42318', focus: '#1D4ED8',
  plate: { red: '#D92D20', blue: '#1D4ED8' },
  onPlate: { red: '#FFFFFF', blue: '#FFFFFF' },
};
export type Colours = typeof light;
/** Both modes. Every text colour here passes WCAG AA on `chalk`, `surface` and `sunken`. */
export const palettes: Record<'light' | 'dark', Colours> = {
  light,
  dark: {
    chalk: '#121214', surface: '#1C1C20', sunken: '#28282D',
    ink: '#F7F5F0', soft: '#B5B1A8', line: '#38373C', edge: '#86837C',
    iron: '#08080A', onIron: '#F7F5F0', ironSoft: '#B5B1A8',
    action: '#F0584C', onAction: '#121214',
    progress: '#7397FF',
    food: '#F5B700', onFood: '#121214',
    done: '#3DB56C', onDone: '#121214',
    danger: '#FF9088', focus: '#7397FF',
    plate: { red: '#F0584C', blue: '#7397FF' },
    onPlate: { red: '#121214', blue: '#121214' },
  },
};
export const plateNames: Record<PlateColour, string> = { red: 'Red', blue: 'Blue' };

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28, huge: 40 } as const;
export const radius = { control: 12, card: 16, sheet: 28 } as const;
/** 48 suits both phones: iPhone asks for 44 and Android for 48. Workout buttons are at least 60. */
export const target = { normal: 48, big: 60, done: 72 } as const;

/** Bricolage Grotesque for headings and numbers, and Instrument Sans for everything else. */
export const fonts = { regular: 'Instrument-Regular', semibold: 'Instrument-SemiBold', bold: 'Instrument-Bold', heading: 'Bricolage-Heading', figure: 'Bricolage-Figure' } as const;
export const fontFiles = {
  'Instrument-Regular': require('@/assets/fonts/Instrument-Regular.ttf'),
  'Instrument-SemiBold': require('@/assets/fonts/Instrument-SemiBold.ttf'),
  'Instrument-Bold': require('@/assets/fonts/Instrument-Bold.ttf'),
  'Bricolage-Heading': require('@/assets/fonts/Bricolage-Heading.ttf'),
  'Bricolage-Figure': require('@/assets/fonts/Bricolage-Figure.ttf'),
};

/** Fixed colours for the camera, which is dark in both themes. */
export const cameraColours = { white: '#FFFFFF', black: '#000000', shade: 'rgba(0,0,0,0.55)' } as const;
