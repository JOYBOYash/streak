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
    fontSize: 44,
    lineHeight: 46,
    letterSpacing: -1.8,
  },
  heroSmall: {
    fontFamily: fonts.bold,
    fontSize: 33,
    lineHeight: 36,
    letterSpacing: -1.1,
  },
  display: {
    fontFamily: fonts.serif,
    fontSize: 46,
    lineHeight: 48,
    letterSpacing: -0.9,
  },
  displaySmall: {
    fontFamily: fonts.serif,
    fontSize: 36,
    lineHeight: 40,
    letterSpacing: -0.5,
  },
  pageTitle: {
    fontFamily: fonts.serif,
    fontSize: 34,
    lineHeight: 38,
    letterSpacing: -0.5,
  },
  taskTitle: {
    fontFamily: fonts.serif,
    fontSize: 31,
    lineHeight: 34,
    letterSpacing: -0.4,
  },
  taskTitleSmall: {
    fontFamily: fonts.serif,
    fontSize: 23,
    lineHeight: 27,
    letterSpacing: -0.2,
  },
  stat: {
    fontFamily: fonts.serif,
    fontSize: 34,
    lineHeight: 38,
    letterSpacing: -0.5,
    fontVariant: ['tabular-nums'],
  },
  streak: {
    fontFamily: fonts.serif,
    fontSize: 72,
    lineHeight: 72,
    letterSpacing: -2,
    fontVariant: ['tabular-nums'],
  },
  dialogTitle: {
    fontFamily: fonts.medium,
    fontSize: 19,
    lineHeight: 25,
    letterSpacing: -0.29,
  },
  section: {
    fontFamily: fonts.medium,
    fontSize: 17,
    lineHeight: 23,
    letterSpacing: -0.17,
  },
  eyebrow: {
    fontFamily: fonts.medium,
    fontSize: 11.5,
    lineHeight: 16,
    letterSpacing: 1.6,
  },
  body: {
    fontFamily: fonts.regular,
    fontSize: 15.5,
    lineHeight: 25,
    letterSpacing: 0,
  },
  bodyStrong: {
    fontFamily: fonts.medium,
    fontSize: 15.5,
    lineHeight: 25,
    letterSpacing: -0.05,
  },
  cardTitle: {
    fontFamily: fonts.medium,
    fontSize: 15,
    lineHeight: 21,
    letterSpacing: -0.1,
  },
  base: {
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 21,
    letterSpacing: 0,
  },
  baseStrong: {
    fontFamily: fonts.medium,
    fontSize: 14,
    lineHeight: 21,
    letterSpacing: 0,
  },
  label: {
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0,
  },
  button: {
    fontFamily: fonts.medium,
    fontSize: 15,
    lineHeight: 21,
    letterSpacing: -0.1,
  },
  link: {
    fontFamily: fonts.medium,
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0,
  },
  timer: {
    fontFamily: fonts.medium,
    fontSize: 64,
    lineHeight: 70,
    letterSpacing: -2.2,
    fontVariant: ['tabular-nums'],
  },
  brand: {
    fontFamily: fonts.medium,
    fontSize: 20,
    lineHeight: 24,
    letterSpacing: -0.4,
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
