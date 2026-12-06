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

export const darkColors: AppColors = {
  bg: '#121612',
  panel: '#191f19',
  node: '#1e251f',
  tile: '#2a332b',
  text: '#c7d2ca',
  strong: '#f3f0e7',
  muted: '#a4b1a8',
  dim: '#94a299',
  faint: '#7c8a81',
  onAccent: '#0f1a14',
  accent: '#6bc28c',
  accentHover: '#83d3a1',
  accentSoft: 'rgba(107, 194, 140, 0.14)',
  danger: '#e07a6c',
  dangerSoft: 'rgba(224, 122, 108, 0.14)',
  success: '#6bc28c',
  border: '#2f3a31',
  borderStrong: '#445146',
  borderHover: '#556456',
  selected: '#253026',
  scrim: 'rgba(5, 9, 6, 0.72)',
  tabBar: '#171c17',
  ink: '#efeade',
  inkHover: '#dfd9cc',
  onInk: '#15221b',
};

export const lightColors: AppColors = {
  bg: '#f2efe8',
  panel: '#f8f5ef',
  node: '#ffffff',
  tile: '#e9e4da',
  text: '#3e4b45',
  strong: '#172620',
  muted: '#596760',
  dim: '#66746d',
  faint: '#87938c',
  onAccent: '#ffffff',
  accent: '#2d7a52',
  accentHover: '#256847',
  accentSoft: '#e2f0e7',
  danger: '#b5483b',
  dangerSoft: '#f7e5e1',
  success: '#2d7a52',
  border: '#e6e0d5',
  borderStrong: '#d2cbbe',
  borderHover: '#beb6a6',
  selected: '#eaf2ec',
  scrim: 'rgba(23, 38, 32, 0.38)',
  tabBar: '#fbf8f2',
  ink: '#172620',
  inkHover: '#24362e',
  onInk: '#fbf8f2',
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
  row: 14,
  icon: 12,
  input: 16,
  card: 24,
  hero: 30,
  dialog: 30,
  pill: 999,
} as const;

export const motion = {
  enter: 280,
  exit: 190,
  quick: 160,
  tab: 180,
} as const;
