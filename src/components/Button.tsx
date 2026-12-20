import { StyleSheet, View, type ViewStyle } from 'react-native';
import type { ReactNode } from 'react';

import { useTheme } from '@/theme';
import { depthStyle, squircle } from '@/theme/depth';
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
  const { colors, scheme } = useTheme();

  const background =
    variant === 'primary'
      ? colors.ink
      : variant === 'danger'
        ? colors.danger
        : colors.panel;
  const borderColor =
    variant === 'secondary'
      ? colors.borderStrong
      : variant === 'primary'
        ? colors.ink
        : colors.danger;
  const labelTone = variant === 'secondary' ? 'strong' : variant === 'danger' ? 'onAccent' : 'onInk';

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
          borderColor: disabled && variant !== 'secondary' ? 'transparent' : borderColor,
        },
        !disabled && depthStyle(scheme, 'button'),
      ]}
      pressedStyle={
        !disabled && {
          backgroundColor:
            variant === 'primary'
              ? colors.inkHover
              : variant === 'secondary'
                ? colors.tile
                : colors.danger,
        }
      }
    >
      <View style={styles.left}>
        {icon}
        <AppText variant="button" tone={disabled ? 'muted' : labelTone}>
          {label}
        </AppText>
      </View>
      {right ? (
        <AppText
          variant="label"
          tone={disabled ? 'muted' : variant === 'secondary' ? 'muted' : 'onInk'}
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
  size = 44,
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
  const { colors, scheme } = useTheme();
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
          borderWidth: bordered ? StyleSheet.hairlineWidth : 0,
          borderColor: colors.border,
          backgroundColor: bordered ? colors.node : 'transparent',
        },
        bordered && depthStyle(scheme, 'segment'),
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
    minHeight: 52,
    paddingHorizontal: 20,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
  },
  pill: {
    ...squircle(radii.pill),
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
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
    ...squircle(radii.icon),
  },
});
