import { useEffect, useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, View } from 'react-native';

import { EASE_IN_OUT, MOTION_DURATION, useReducedMotion } from '@/lib/motion';
import { useTheme } from '@/theme';

export function SoftSwitch({
  value,
  onChange,
  label,
}: {
  value: boolean;
  onChange: (value: boolean) => void;
  label: string;
}) {
  const { colors, scheme } = useTheme();
  const reduced = useReducedMotion();
  const [progress] = useState(() => new Animated.Value(value ? 1 : 0));

  useEffect(() => {
    if (reduced) {
      progress.setValue(value ? 1 : 0);
      return;
    }
    Animated.timing(progress, {
      toValue: value ? 1 : 0,
      duration: MOTION_DURATION.toggle,
      easing: EASE_IN_OUT,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [progress, reduced, value]);

  const translateX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [3, 25],
  });

  return (
    <Pressable
      onPress={() => onChange(!value)}
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
      hitSlop={8}
      style={styles.target}
    >
      <View style={[styles.track, { backgroundColor: value ? colors.accent : colors.borderStrong }]}>
        <Animated.View
          style={[
            styles.thumb,
            {
              backgroundColor: value
                ? colors.onAccent
                : scheme === 'dark'
                  ? colors.muted
                  : colors.node,
              transform: [{ translateX }],
            },
          ]}
        />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  target: {
    minWidth: 40,
    minHeight: 40,
    justifyContent: 'center',
  },
  track: {
    width: 48,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
  },
  thumb: {
    width: 22,
    height: 22,
    borderRadius: 11,
  },
});
