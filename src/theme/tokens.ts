export const fonts = {
  regular: 'Geist_400Regular',
  medium: 'Geist_500Medium',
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
};

export type AppScheme = 'light' | 'dark';

export const darkColors: AppColors = {
  bg: '#040709',
  panel: '#0b0e10',
  node: '#111111',
  tile: '#1a1e22',
  text: '#c7cbce',
  strong: '#ffffff',
  muted: '#9ba0a4',
  dim: '#8a9196',
  faint: '#6e747a',
  onAccent: '#ffffff',
  accent: '#5f7883',
  accentHover: '#6e8a96',
  accentSoft: 'rgba(95, 120, 131, 0.20)',
  danger: '#ef4444',
  dangerSoft: 'rgba(239, 68, 68, 0.12)',
  success: '#22c55e',
  border: '#242424',
  borderStrong: '#3a4043',
  borderHover: '#3a4348',
  selected: '#161c20',
  scrim: 'rgba(4, 7, 9, 0.74)',
  tabBar: '#0b0e10',
};

export const lightColors: AppColors = {
  bg: '#f4f4f0',
  panel: '#fbfbf8',
  node: '#ffffff',
  tile: '#ecece6',
  text: '#2f3538',
  strong: '#101416',
  muted: '#5c6468',
  dim: '#666e72',
  faint: '#6f767a',
  onAccent: '#ffffff',
  accent: '#4f6a75',
  accentHover: '#425b65',
  accentSoft: 'rgba(79, 106, 117, 0.13)',
  danger: '#d23b3b',
  dangerSoft: 'rgba(210, 59, 59, 0.10)',
  success: '#167a3c',
  border: '#e4e4dd',
  borderStrong: '#c9cbc3',
  borderHover: '#b9bcb3',
  selected: '#edf0f0',
  scrim: 'rgba(17, 21, 23, 0.34)',
  tabBar: '#fafaf7',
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
  row: 7,
  icon: 8,
  input: 10,
  card: 13,
  dialog: 16,
  pill: 999,
} as const;

export const motion = {
  enter: 260,
  exit: 180,
  quick: 160,
  tab: 180,
} as const;
