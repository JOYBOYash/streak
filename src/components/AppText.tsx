import { Text, type TextProps, type TextStyle } from 'react-native';

import { useTheme } from '@/theme';
import { fonts, type AppColors } from '@/theme/tokens';

type Variant =
  | 'pageTitle'
  | 'stat'
  | 'dialogTitle'
  | 'section'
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
  pageTitle: {
    fontFamily: fonts.medium,
    fontSize: 27,
    lineHeight: 34,
    letterSpacing: -0.54,
    color: '#ffffff',
  },
  stat: {
    fontFamily: fonts.medium,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.33,
    fontVariant: ['tabular-nums'],
    color: '#ffffff',
  },
  dialogTitle: {
    fontFamily: fonts.medium,
    fontSize: 19,
    lineHeight: 25,
    letterSpacing: -0.29,
    color: '#ffffff',
  },
  section: {
    fontFamily: fonts.medium,
    fontSize: 17,
    lineHeight: 23,
    letterSpacing: -0.17,
    color: '#ffffff',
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
    color: '#ffffff',
  },
  cardTitle: {
    fontFamily: fonts.medium,
    fontSize: 15,
    lineHeight: 21,
    letterSpacing: -0.1,
    color: '#ffffff',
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
    color: '#ffffff',
  },
  label: {
    fontFamily: fonts.regular,
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0,
  },
  button: {
    fontFamily: fonts.medium,
    fontSize: 14,
    lineHeight: 20,
    letterSpacing: 0,
    color: '#ffffff',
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
    color: '#ffffff',
  },
  brand: {
    fontFamily: fonts.medium,
    fontSize: 20,
    lineHeight: 24,
    letterSpacing: -0.4,
    color: '#ffffff',
  },
};

type Tone = Extract<
  keyof AppColors,
  'text' | 'muted' | 'dim' | 'faint' | 'white' | 'accent' | 'danger' | 'success'
>;

type AppTextProps = TextProps & {
  variant?: Variant;
  tone?: Tone;
};

export function AppText({
  variant = 'base',
  tone = 'text',
  style,
  ...rest
}: AppTextProps) {
  const { colors } = useTheme();
  return (
    <Text
      {...rest}
      style={[
        { includeFontPadding: false },
        variants[variant],
        { color: colors[tone] },
        style,
      ]}
    />
  );
}
