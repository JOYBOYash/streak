import { useState } from 'react';
import {
  StyleSheet,
  TextInput,
  type TextInputProps,
  type TextStyle,
} from 'react-native';

import { useTheme } from '@/theme';
import { fonts, radii } from '@/theme/tokens';

type Variant = 'title' | 'body';

const variants: Record<Variant, TextStyle> = {
  title: {
    fontFamily: fonts.medium,
    fontSize: 27,
    lineHeight: 34,
    letterSpacing: -0.54,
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
          backgroundColor: colors.panel,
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
    borderRadius: radii.input,
    outlineStyle: 'solid',
    outlineWidth: 0,
    paddingHorizontal: 14,
    paddingVertical: 12,
    includeFontPadding: false,
  },
  multiline: {
    textAlignVertical: 'top',
    minHeight: 96,
  },
});
