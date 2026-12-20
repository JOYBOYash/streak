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
    fontFamily: fonts.serif,
    fontSize: 27,
    lineHeight: 32,
    letterSpacing: -0.3,
  },
  body: {
    fontFamily: fonts.regular,
    fontSize: 15.5,
    lineHeight: 24,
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
      selectionColor={colors.accent}
      cursorColor={colors.accent}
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
          borderColor: focused ? colors.accent : colors.border,
        },
        style,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  base: {
    borderWidth: 1,
    ...squircle(radii.input),
    outlineStyle: 'solid',
    outlineWidth: 0,
    paddingHorizontal: 16,
    paddingVertical: 14,
    includeFontPadding: false,
  },
  multiline: {
    textAlignVertical: 'top',
    minHeight: 108,
  },
});
