import { StyleSheet, View, type ViewStyle } from 'react-native';
import type { ReactNode } from 'react';

import { useTheme } from '@/theme';
import { radii } from '@/theme/tokens';
import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';
import { PressableScale } from './PressableScale';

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
  const tone = variant === 'secondary' ? 'strong' : 'onAccent';
  const labelTone = disabled ? 'muted' : tone;

  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled }}
      style={[
        styles.base,
        styles.pill,
        {
          backgroundColor: disabled && variant !== 'secondary' ? colors.tile : background,
          borderColor,
        },
      ]}
      pressedStyle={
        !disabled && {
          backgroundColor:
            variant === 'primary'
              ? colors.accentHover
              : variant === 'secondary'
                ? colors.tile
                : colors.danger,
        }
      }
    >
      <View style={styles.left}>
        {icon}
        <AppText variant="button" tone={labelTone}>
          {label}
        </AppText>
      </View>
      {right ? (
        <AppText
          variant="label"
          tone={disabled ? 'muted' : variant === 'secondary' ? 'muted' : 'onAccent'}
          style={styles.right}
        >
          {right}
        </AppText>
      ) : null}
    </PressableScale>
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
  tone?: 'accent' | 'muted' | 'danger' | 'strong';
  style?: ViewStyle;
  disabled?: boolean;
}) {
  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      style={[styles.textButton, style]}
      pressedStyle={styles.pressed}
      scaleTo={0.95}
    >
      <AppText variant="link" tone={disabled ? 'muted' : tone}>
        {label}
      </AppText>
    </PressableScale>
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
  tone?: 'muted' | 'text' | 'strong' | 'danger';
  size?: number;
  iconSize?: number;
  bordered?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[
        styles.iconButton,
        {
          width: size,
          height: size,
          borderWidth: bordered ? 1 : 0,
          borderColor: colors.border,
        },
      ]}
      pressedStyle={{ backgroundColor: colors.tile }}
      scaleTo={0.92}
    >
      <Icon name={name} size={iconSize} color={colors[tone]} />
    </PressableScale>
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
  iconButton: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.icon,
  },
});
