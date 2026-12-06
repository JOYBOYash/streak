import { useState, type ReactNode } from 'react';
import {
  Animated,
  Platform,
  Pressable,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { useReducedMotion } from '@/lib/motion';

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
    Animated.spring(progress, {
      toValue,
      useNativeDriver: Platform.OS !== 'web',
      stiffness: toValue === 1 ? 500 : 320,
      damping: toValue === 1 ? 32 : 24,
      mass: 0.6,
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
        pressed && !disabled && pressedStyle,
        disabled && { opacity: 0.5 },
        { transform: [{ scale }] },
      ]}
    >
      {children}
    </AnimatedPressable>
  );
}
