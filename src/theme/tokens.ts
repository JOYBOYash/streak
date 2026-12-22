export const fonts = {
  regular: 'Geist_400Regular',
  medium: 'Geist_500Medium',
  semibold: 'Geist_600SemiBold',
  bold: 'Geist_700Bold',
  serif: 'InstrumentSerif_400Regular',
  serifItalic: 'InstrumentSerif_400Regular_Italic',
} as const;

export type AppColors = {
  bg: string;
  panel: string;
  node: string;
  tile: string;
  control: string;
  text: string;
  strong: string;
  muted: string;
  dim: string;
  faint: string;
  onAccent: string;
  accent: string;
  accentHover: string;
  accentSoft: string;
  danger: string;
  dangerSoft: string;
  success: string;
  border: string;
  borderStrong: string;
  borderHover: string;
  selected: string;
  scrim: string;
  tabBar: string;
  ink: string;
  inkHover: string;
  onInk: string;
};

export type AppScheme = 'light' | 'dark';

/** Pure grayscale — every value has equal R, G and B. */
export const darkColors: AppColors = {
  bg: '#000000',
  panel: '#111111',
  node: '#1c1c1c',
  tile: '#2c2c2c',
  control: '#3a3a3a',
  text: '#e5e5e5',
  strong: '#ffffff',
  muted: '#b0b0b0',
  dim: '#8e8e8e',
  faint: '#858585',
  onAccent: '#000000',
  accent: '#ffffff',
  accentHover: '#d1d1d1',
  accentSoft: '#1c1c1c',
  danger: '#ffffff',
  dangerSoft: '#2c2c2c',
  success: '#ffffff',
  border: '#2c2c2c',
  borderStrong: '#3a3a3a',
  borderHover: '#484848',
  selected: '#2c2c2c',
  scrim: 'rgba(0, 0, 0, 0.72)',
  tabBar: '#0c0c0c',
  ink: '#ffffff',
  inkHover: '#d1d1d1',
  onInk: '#000000',
};

export const lightColors: AppColors = {
  bg: '#f2f2f2',
  panel: '#ffffff',
  node: '#ffffff',
  tile: '#e9e9e9',
  control: '#ffffff',
  text: '#1c1c1c',
  strong: '#000000',
  muted: '#5c5c5c',
  dim: '#8e8e8e',
  faint: '#6e6e6e',
  onAccent: '#ffffff',
  accent: '#000000',
  accentHover: '#1c1c1c',
  accentSoft: '#ececec',
  danger: '#000000',
  dangerSoft: '#e9e9e9',
  success: '#000000',
  border: '#e2e2e2',
  borderStrong: '#d1d1d1',
  borderHover: '#c7c7c7',
  selected: '#ececec',
  scrim: 'rgba(0, 0, 0, 0.36)',
  tabBar: '#ffffff',
  ink: '#000000',
  inkHover: '#1c1c1c',
  onInk: '#ffffff',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const radii = {
  row: 12,
  icon: 10,
  input: 12,
  card: 20,
  hero: 24,
  dialog: 24,
  pill: 999,
} as const;

export const motion = {
  enter: 280,
  exit: 190,
  quick: 160,
  tab: 180,
} as const;
