import { StyleSheet, View, type ViewStyle } from 'react-native';
import type { ReactNode } from 'react';

import { useTheme } from '@/theme';
import { squircle } from '@/theme/depth';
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
    disabled && variant !== 'secondary'
      ? colors.tile
      : variant === 'primary'
        ? colors.ink
        : variant === 'danger'
          ? 'transparent'
          : colors.tile;
  const borderColor =
    variant === 'danger' && !disabled ? colors.borderStrong : 'transparent';
  const labelTone = disabled
    ? 'faint'
    : variant === 'primary'
      ? 'onInk'
      : 'strong';
  const rightTone = disabled ? 'faint' : variant === 'primary' ? 'onInk' : 'muted';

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
        squircle(radii.input),
        { backgroundColor: background, borderColor },
        style,
      ]}
      pressedStyle={{
        backgroundColor:
          variant === 'primary'
            ? colors.inkHover
            : variant === 'secondary'
              ? colors.border
              : colors.tile,
      }}
      scaleTo={0.985}
    >
      <View style={styles.left}>
        {icon}
        <AppText variant="button" tone={labelTone}>
          {label}
        </AppText>
      </View>
      {right ? (
        <AppText variant="base" tone={rightTone} style={styles.right}>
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
      scaleTo={0.96}
    >
      <AppText variant="link" tone={disabled ? 'faint' : tone === 'danger' ? 'strong' : tone}>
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
  iconSize = 19,
  bordered = false,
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
          borderWidth: bordered ? StyleSheet.hairlineWidth : 0,
          borderColor: colors.border,
          backgroundColor: bordered ? colors.node : 'transparent',
        },
      ]}
      pressedStyle={{ backgroundColor: colors.tile }}
      scaleTo={0.94}
    >
      <Icon name={name} size={iconSize} color={colors[tone]} />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 50,
    paddingHorizontal: 18,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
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
    minHeight: 36,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  pressed: {
    opacity: 0.65,
  },
  iconButton: {
    alignItems: 'center',
    justifyContent: 'center',
    ...squircle(radii.icon),
  },
});
