import { useState } from 'react';
import {
  StyleSheet,
  TextInput,
  type TextInputProps,
  type TextStyle,
} from 'react-native';

import { useTheme } from '@/theme';
import { squircle } from '@/theme/depth';
import { fonts, radii } from '@/theme/tokens';

type Variant = 'title' | 'body';

const variants: Record<Variant, TextStyle> = {
  title: {
    fontFamily: fonts.semibold,
    fontSize: 24,
    lineHeight: 32,
    letterSpacing: -0.5,
  },
  body: {
    fontFamily: fonts.regular,
    fontSize: 15.5,
    lineHeight: 23,
  },
};

export function LineInput({
  variant = 'body',
  style,
  onFocus,
  onBlur,
  multiline,
  ...rest
}: TextInputProps & { variant?: Variant }) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);

  return (
    <TextInput
      {...rest}
      multiline={multiline}
      placeholderTextColor={colors.faint}
      selectionColor={colors.strong}
      cursorColor={colors.strong}
      onFocus={(event) => {
        setFocused(true);
        onFocus?.(event);
      }}
      onBlur={(event) => {
        setFocused(false);
        onBlur?.(event);
      }}
      style={[
        styles.base,
        variants[variant],
        multiline && styles.multiline,
        {
          color: colors.strong,
          backgroundColor: colors.node,
          borderColor: focused ? colors.strong : colors.border,
        },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  base: {
    borderWidth: 1.5,
    ...squircle(radii.input),
    outlineStyle: 'solid',
    outlineWidth: 0,
    paddingHorizontal: 18,
    paddingVertical: 15,
    includeFontPadding: false,
  },
  multiline: {
    textAlignVertical: 'top',
    minHeight: 108,
  },
});
