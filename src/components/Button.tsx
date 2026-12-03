import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
import type { ReactNode } from 'react';

import { useTheme } from '@/theme';
import { radii } from '@/theme/tokens';
import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
  right?: string;
  icon?: ReactNode;
  style?: ViewStyle;
  accessibilityHint?: string;
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  right,
  icon,
  style,
  accessibilityHint,
}: ButtonProps) {
  const { colors } = useTheme();

  const background =
    variant === 'primary' ? colors.accent : variant === 'danger' ? colors.danger : 'transparent';
  const borderColor = variant === 'secondary' ? colors.borderStrong : 'transparent';
  const tone = 'white' as const;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.base,
        styles.pill,
        {
          backgroundColor:
            disabled && variant !== 'secondary' ? colors.tile : background,
          borderColor,
          opacity: disabled ? 0.5 : 1,
        },
        pressed &&
          !disabled && {
            backgroundColor:
              variant === 'primary'
                ? colors.accentHover
                : variant === 'secondary'
                  ? colors.tile
                  : colors.danger,
          },
        style,
      ]}
    >
      <View style={styles.left}>
        {icon}
        <AppText variant="button" tone={tone}>
          {label}
        </AppText>
      </View>
      {right ? (
        <AppText variant="label" tone={variant === 'secondary' ? 'muted' : 'white'} style={styles.right}>
          {right}
        </AppText>
      ) : null}
    </Pressable>
  );
}

export function TextButton({
  label,
  onPress,
  tone = 'accent',
  style,
  disabled = false,
}: {
  label: string;
  onPress: () => void;
  tone?: 'accent' | 'muted' | 'danger' | 'white';
  style?: ViewStyle;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      style={({ pressed }) => [
        styles.textButton,
        pressed && !disabled && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      <AppText variant="link" tone={disabled ? 'faint' : tone}>
        {label}
      </AppText>
    </Pressable>
  );
}

export function IconButton({
  name,
  onPress,
  label,
  tone = 'muted',
  size = 40,
  iconSize = 18,
  bordered = true,
}: {
  name: IconName;
  onPress: () => void;
  label: string;
  tone?: 'muted' | 'text' | 'white' | 'danger';
  size?: number;
  iconSize?: number;
  bordered?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.iconButton,
        {
          width: size,
          height: size,
          borderWidth: bordered ? 1 : 0,
          borderColor: colors.border,
          backgroundColor: pressed ? colors.tile : 'transparent',
        },
      ]}
    >
      <Icon name={name} size={iconSize} color={colors[tone]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 48,
    paddingHorizontal: 20,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
  },
  pill: {
    borderRadius: radii.pill,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  right: {
    marginLeft: 12,
  },
  textButton: {
    minHeight: 40,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  pressed: {
    opacity: 0.7,
  },
  disabled: {
    opacity: 0.45,
  },
  iconButton: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.icon,
  },
});
