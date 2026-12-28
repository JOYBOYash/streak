import { useState, type ReactNode } from 'react';
import { Animated, Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { EASE_SMOOTH, useReducedMotion } from '@/lib/motion';
import { useTheme } from '@/theme';
import { depthStyle, squircle } from '@/theme/depth';
import { radii } from '@/theme/tokens';
import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';
import { PressableScale } from './PressableScale';

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger' | 'inverted';
  disabled?: boolean;
  right?: string;
  icon?: ReactNode;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityHint?: string;
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  right,
  icon,
  fullWidth = false,
  style,
  accessibilityHint,
}: ButtonProps) {
  const { colors, scheme } = useTheme();
  const reduced = useReducedMotion();
  const [pulse] = useState(() => new Animated.Value(0));

  function handlePress() {
    if (!reduced && !disabled && (variant === 'primary' || variant === 'inverted')) {
      pulse.setValue(0);
      Animated.timing(pulse, {
        toValue: 1,
        duration: 360,
        easing: EASE_SMOOTH,
        useNativeDriver: Platform.OS !== 'web',
      }).start();
    }
    onPress();
  }

  const rippleScale = pulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.92, 1.07],
  });
  const rippleOpacity = pulse.interpolate({
    inputRange: [0, 0.25, 1],
    outputRange: [0, 0.22, 0],
  });

  const background =
    disabled && variant !== 'secondary'
      ? colors.tile
      : variant === 'inverted'
        ? colors.onInk
        : variant === 'primary'
          ? colors.ink
          : variant === 'danger'
            ? 'transparent'
            : colors.tile;
  const borderColor =
    variant === 'danger' && !disabled ? colors.borderStrong : 'transparent';
  const labelTone = disabled
    ? 'faint'
    : variant === 'inverted'
      ? 'strong'
      : variant === 'primary'
        ? 'onInk'
        : 'strong';
  const rightTone = disabled
    ? 'faint'
    : variant === 'inverted'
      ? 'muted'
      : variant === 'primary'
        ? 'onInk'
        : 'muted';

  return (
    <View style={[styles.wrap, fullWidth && styles.fullWidth, style]}>
      {(variant === 'primary' || variant === 'inverted') && !disabled ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.echo,
            squircle(radii.pill),
            {
              borderColor: variant === 'inverted' ? colors.onInk : colors.strong,
              opacity: rippleOpacity,
              transform: [{ scale: rippleScale }],
            },
          ]}
        />
      ) : null}
      <PressableScale
        onPress={handlePress}
        disabled={disabled}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityHint={accessibilityHint}
        accessibilityState={{ disabled }}
        style={[
          styles.base,
          squircle(radii.pill),
          { backgroundColor: background, borderColor },
          (variant === 'primary' || variant === 'inverted') && !disabled
            ? depthStyle(scheme, 'button')
            : null,
        ]}
        pressedStyle={{
          backgroundColor:
            variant === 'inverted'
              ? colors.tile
              : variant === 'primary'
                ? colors.inkHover
                : variant === 'secondary'
                  ? colors.border
                  : colors.tile,
        }}
        scaleTo={0.97}
      >
        <View style={styles.left}>
          {icon}
          <AppText variant="button" tone={labelTone} numberOfLines={1} style={styles.label}>
            {label}
          </AppText>
        </View>
        {right ? (
          <AppText variant="baseStrong" tone={rightTone} style={styles.right}>
            {right}
          </AppText>
        ) : null}
      </PressableScale>
    </View>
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
  tone?: 'accent' | 'muted' | 'danger' | 'strong' | 'onInk';
  style?: StyleProp<ViewStyle>;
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
      <AppText
        variant="link"
        tone={disabled ? 'faint' : tone === 'danger' ? 'strong' : tone}
      >
        {label}
      </AppText>
    </PressableScale>
  );
}

export function IconButton({
  name,
  onPress,
  label,
  tone = 'strong',
  size = 42,
  iconSize = 18,
  bordered = true,
  filled = false,
}: {
  name: IconName;
  onPress: () => void;
  label: string;
  tone?: 'muted' | 'text' | 'strong' | 'danger' | 'onInk';
  size?: number;
  iconSize?: number;
  bordered?: boolean;
  filled?: boolean;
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
          borderRadius: size / 2,
          borderWidth: bordered && !filled ? StyleSheet.hairlineWidth : 0,
          borderColor: colors.borderStrong,
          backgroundColor: filled
            ? colors.ink
            : bordered
              ? colors.node
              : 'transparent',
        },
        bordered && !filled ? depthStyle(scheme, 'segment') : null,
      ]}
      pressedStyle={{ backgroundColor: filled ? colors.inkHover : colors.tile }}
      scaleTo={0.92}
    >
      <Icon
        name={name}
        size={iconSize}
        color={filled ? colors.onInk : colors[tone]}
        strokeWidth={2}
      />
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'relative',
    alignSelf: 'center',
    maxWidth: '100%',
  },
  fullWidth: {
    alignSelf: 'stretch',
    width: '100%',
  },
  echo: {
    position: 'absolute',
    top: -2,
    left: -2,
    right: -2,
    bottom: -2,
    borderWidth: 1.5,
  },
  base: {
    minHeight: 50,
    minWidth: 156,
    paddingHorizontal: 26,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    borderWidth: 1,
  },
  left: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    flexShrink: 1,
  },
  label: {
    flexShrink: 1,
  },
  right: {
    marginLeft: 6,
    fontVariant: ['tabular-nums'],
    opacity: 0.8,
  },
  textButton: {
    minHeight: 36,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  pressed: {
    opacity: 0.65,
  },
  iconButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
