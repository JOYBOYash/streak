import { useEffect, useState } from 'react';
import { Animated, Platform, StyleSheet, View } from 'react-native';

import { EASE_SMOOTH, MOTION_DURATION, useReducedMotion } from '@/lib/motion';
import { useTheme } from '@/theme';
import { squircle, depthStyle } from '@/theme/depth';
import { AppText } from './AppText';
import { PressableScale } from './PressableScale';

type Option<T extends string | number> = {
  value: T;
  label: string;
};

export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  label,
  compact = false,
}: {
  options: Option<T>[];
  value: T | null;
  onChange: (value: T) => void;
  label?: string;
  compact?: boolean;
}) {
  const { colors, scheme } = useTheme();
  const reduced = useReducedMotion();
  const [width, setWidth] = useState(0);
  const [slideX] = useState(() => new Animated.Value(0));

  const activeIndex = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );
  const hasSelection = options.some((option) => option.value === value);
  const count = Math.max(1, options.length);
  const innerGap = 2;
  const padding = 2;
  const segmentWidth =
    width > 0 ? (width - padding * 2 - innerGap * (count - 1)) / count : 0;

  useEffect(() => {
    if (segmentWidth <= 0 || !hasSelection) return;
    const target = activeIndex * (segmentWidth + innerGap);
    if (reduced) {
      slideX.setValue(target);
      return;
    }
    Animated.timing(slideX, {
      toValue: target,
      duration: MOTION_DURATION.tab,
      easing: EASE_SMOOTH,
      useNativeDriver: Platform.OS !== 'web',
    }).start();
  }, [activeIndex, hasSelection, reduced, segmentWidth, slideX]);

  return (
    <View
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
      accessibilityRole="tablist"
      accessibilityLabel={label}
      style={[styles.row, { backgroundColor: colors.tile }]}
    >
      {hasSelection && segmentWidth > 0 ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.indicator,
            {
              width: segmentWidth,
              backgroundColor: colors.control,
              transform: [{ translateX: slideX }],
              ...depthStyle(scheme, 'segment'),
            },
          ]}
        />
      ) : null}

      {options.map((option) => {
        const selected = option.value === value;
        return (
          <PressableScale
            key={String(option.value)}
            onPress={() => onChange(option.value)}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            accessibilityLabel={option.label}
            style={[styles.segment, compact && styles.compact]}
            pressedStyle={{ opacity: 0.78 }}
            scaleTo={0.97}
          >
            <AppText
              variant={selected ? 'baseStrong' : 'base'}
              tone={selected ? 'strong' : 'muted'}
              numberOfLines={1}
            >
              {option.label}
            </AppText>
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    ...squircle(9),
    padding: 2,
    gap: 2,
    position: 'relative',
  },
  indicator: {
    position: 'absolute',
    top: 2,
    bottom: 2,
    left: 2,
    ...squircle(7),
  },
  segment: {
    flex: 1,
    minHeight: 36,
    ...squircle(7),
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
    zIndex: 2,
  },
  compact: {
    minHeight: 32,
  },
});
