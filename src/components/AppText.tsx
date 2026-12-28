import { Text, type TextProps, type TextStyle } from 'react-native';

import { useTheme } from '@/theme';
import { fonts, type AppColors } from '@/theme/tokens';

type Variant =
  | 'hero'
  | 'heroSmall'
  | 'display'
  | 'displaySmall'
  | 'pageTitle'
  | 'taskTitle'
  | 'taskTitleSmall'
  | 'stat'
  | 'streak'
  | 'dialogTitle'
  | 'section'
  | 'eyebrow'
  | 'body'
  | 'bodyStrong'
  | 'cardTitle'
  | 'base'
  | 'baseStrong'
  | 'label'
  | 'button'
  | 'link'
  | 'timer'
  | 'brand';

const variants: Record<Variant, TextStyle> = {
  hero: {
    fontFamily: fonts.bold,
    fontSize: 40,
    lineHeight: 46,
    letterSpacing: -1.4,
  },
  heroSmall: {
    fontFamily: fonts.bold,
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -1.0,
  },
  display: {
    fontFamily: fonts.bold,
    fontSize: 40,
    lineHeight: 46,
    letterSpacing: -1.2,
  },
  displaySmall: {
    fontFamily: fonts.bold,
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -0.9,
  },
  pageTitle: {
    fontFamily: fonts.bold,
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -0.9,
  },
  taskTitle: {
    fontFamily: fonts.semibold,
    fontSize: 27,
    lineHeight: 33,
    letterSpacing: -0.6,
  },
  taskTitleSmall: {
    fontFamily: fonts.semibold,
    fontSize: 20,
    lineHeight: 26,
    letterSpacing: -0.4,
  },
  stat: {
    fontFamily: fonts.bold,
    fontSize: 30,
    lineHeight: 35,
    letterSpacing: -0.9,
    fontVariant: ['tabular-nums'],
  },
  streak: {
    fontFamily: fonts.bold,
    fontSize: 72,
    lineHeight: 76,
    letterSpacing: -2.8,
    fontVariant: ['tabular-nums'],
  },
  dialogTitle: {
    fontFamily: fonts.semibold,
    fontSize: 20,
    lineHeight: 26,
    letterSpacing: -0.4,
  },
  section: {
    fontFamily: fonts.semibold,
    fontSize: 17,
    lineHeight: 23,
    letterSpacing: -0.25,
  },
  eyebrow: {
    fontFamily: fonts.semibold,
    fontSize: 11,
    lineHeight: 15,
    letterSpacing: 1.2,
  },
  body: {
    fontFamily: fonts.regular,
    fontSize: 15,
    lineHeight: 23,
    letterSpacing: -0.1,
  },
  bodyStrong: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    lineHeight: 22,
    letterSpacing: -0.2,
  },
  cardTitle: {
    fontFamily: fonts.semibold,
    fontSize: 15.5,
    lineHeight: 21,
    letterSpacing: -0.2,
  },
  base: {
    fontFamily: fonts.regular,
    fontSize: 13.5,
    lineHeight: 20,
    letterSpacing: 0,
  },
  baseStrong: {
    fontFamily: fonts.semibold,
    fontSize: 13.5,
    lineHeight: 20,
    letterSpacing: -0.1,
  },
  label: {
    fontFamily: fonts.medium,
    fontSize: 13,
    lineHeight: 18,
    letterSpacing: 0,
  },
  button: {
    fontFamily: fonts.semibold,
    fontSize: 15,
    lineHeight: 20,
    letterSpacing: -0.15,
  },
  link: {
    fontFamily: fonts.medium,
    fontSize: 13.5,
    lineHeight: 19,
    letterSpacing: -0.1,
  },
  timer: {
    fontFamily: fonts.bold,
    fontSize: 60,
    lineHeight: 68,
    letterSpacing: -2.2,
    fontVariant: ['tabular-nums'],
  },
  brand: {
    fontFamily: fonts.bold,
    fontSize: 19,
    lineHeight: 24,
    letterSpacing: -0.5,
  },
};

type Tone = Extract<
  keyof AppColors,
  | 'text'
  | 'muted'
  | 'dim'
  | 'faint'
  | 'strong'
  | 'onAccent'
  | 'onInk'
  | 'accent'
  | 'danger'
  | 'success'
>;

const STRONG_BY_DEFAULT = new Set<Variant>([
  'hero',
  'heroSmall',
  'display',
  'displaySmall',
  'pageTitle',
  'taskTitle',
  'taskTitleSmall',
  'stat',
  'streak',
  'timer',
  'dialogTitle',
  'section',
  'bodyStrong',
  'cardTitle',
  'brand',
]);

type AppTextProps = TextProps & {
  variant?: Variant;
  tone?: Tone;
};

export function AppText({
  variant = 'base',
  tone,
  style,
  ...rest
}: AppTextProps) {
  const { colors } = useTheme();
  const resolvedTone = tone ?? (STRONG_BY_DEFAULT.has(variant) ? 'strong' : 'text');
  return (
    <Text
      {...rest}
      style={[
        { includeFontPadding: false },
        variants[variant],
        { color: colors[resolvedTone] },
        style,
      ]}
    />
  );
}
