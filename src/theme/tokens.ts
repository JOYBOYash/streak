export const fonts = {
  regular: 'Poppins_400Regular',
  medium: 'Poppins_500Medium',
  semibold: 'Poppins_600SemiBold',
  bold: 'Poppins_700Bold',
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

/** Pure grayscale — every value has equal R, G and B, softened off pure #000/#fff. */
export const darkColors: AppColors = {
  bg: '#0d0d0d',
  panel: '#161616',
  node: '#1f1f1f',
  tile: '#2b2b2b',
  control: '#393939',
  text: '#e6e6e6',
  strong: '#f5f5f5',
  muted: '#b2b2b2',
  dim: '#909090',
  faint: '#868686',
  onAccent: '#121212',
  accent: '#f0f0f0',
  accentHover: '#d8d8d8',
  accentSoft: '#222222',
  danger: '#f0f0f0',
  dangerSoft: '#2b2b2b',
  success: '#f0f0f0',
  border: '#2a2a2a',
  borderStrong: '#383838',
  borderHover: '#4a4a4a',
  selected: '#2b2b2b',
  scrim: 'rgba(0, 0, 0, 0.72)',
  tabBar: '#131313',
  ink: '#f0f0f0',
  inkHover: '#d8d8d8',
  onInk: '#121212',
};

export const lightColors: AppColors = {
  bg: '#eeeeee',
  panel: '#f8f8f8',
  node: '#fafafa',
  tile: '#e6e6e6',
  control: '#f7f7f7',
  text: '#1f1f1f',
  strong: '#141414',
  muted: '#5e5e5e',
  dim: '#8a8a8a',
  faint: '#6e6e6e',
  onAccent: '#f5f5f5',
  accent: '#1a1a1a',
  accentHover: '#2b2b2b',
  accentSoft: '#e8e8e8',
  danger: '#1a1a1a',
  dangerSoft: '#e6e6e6',
  success: '#1a1a1a',
  border: '#dfdfdf',
  borderStrong: '#cfcfcf',
  borderHover: '#c0c0c0',
  selected: '#e8e8e8',
  scrim: 'rgba(0, 0, 0, 0.34)',
  tabBar: '#f7f7f7',
  ink: '#1a1a1a',
  inkHover: '#2b2b2b',
  onInk: '#f5f5f5',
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
  row: 18,
  icon: 14,
  input: 20,
  card: 26,
  hero: 30,
  dialog: 32,
  pill: 999,
} as const;

export const motion = {
  enter: 280,
  exit: 190,
  quick: 160,
  tab: 180,
} as const;
