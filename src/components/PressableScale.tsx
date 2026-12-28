import { useState, type ReactNode } from 'react';
import {
  Animated,
  Platform,
  Pressable,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { EASE_IN_OUT, EASE_SMOOTH, MOTION_DURATION, useReducedMotion } from '@/lib/motion';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

type PressableScaleProps = Omit<PressableProps, 'style' | 'children'> & {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  pressedStyle?: StyleProp<ViewStyle>;
  scaleTo?: number;
};

export function PressableScale({
  children,
  style,
  pressedStyle,
  scaleTo = 0.97,
  disabled = false,
  onPressIn,
  onPressOut,
  ...rest
}: PressableScaleProps) {
  const reduced = useReducedMotion();
  const [pressed, setPressed] = useState(false);
  const [progress] = useState(() => new Animated.Value(0));

  function animate(toValue: number) {
    if (reduced) return;
    progress.stopAnimation();
    Animated.timing(progress, {
      toValue,
      duration: toValue === 1 ? MOTION_DURATION.pressIn : MOTION_DURATION.pressOut,
      easing: toValue === 1 ? EASE_IN_OUT : EASE_SMOOTH,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }

  const scale = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [1, scaleTo],
  });

  return (
    <AnimatedPressable
      {...rest}
      disabled={disabled}
      onPressIn={(event) => {
        setPressed(true);
        animate(1);
        onPressIn?.(event);
      }}
      onPressOut={(event) => {
        setPressed(false);
        animate(0);
        onPressOut?.(event);
      }}
      style={[
        style,
        Platform.OS === 'web' && !disabled ? ({ cursor: 'pointer' } as ViewStyle) : null,
        pressed && !disabled && pressedStyle,
        disabled && { opacity: 0.45 },
        { transform: [{ scale }] },
      ]}
    >
      {children}
    </AnimatedPressable>
  );
}
