import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { useTheme } from '@/theme';

export function RingProgress({
  progress,
  size = 44,
  strokeWidth = 4,
  inverted = false,
  children,
}: {
  progress: number;
  size?: number;
  strokeWidth?: number;
  inverted?: boolean;
  children?: ReactNode;
}) {
  const { colors } = useTheme();
  const clamped = Math.min(1, Math.max(0, progress));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - clamped);
  const trackColor = inverted ? 'rgba(128, 128, 128, 0.28)' : colors.tile;
  const strokeColor = inverted ? colors.onInk : colors.strong;

  return (
    <View style={[styles.wrap, { width: size, height: size }]}>
      <View
        style={[
          styles.svgWrap,
          { width: size, height: size, transform: [{ rotate: '-90deg' }] },
        ]}
      >
        <Svg width={size} height={size}>
          <Circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            stroke={trackColor}
            strokeWidth={strokeWidth}
            fill="none"
          />
          {clamped >= 0.01 ? (
            <Circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke={strokeColor}
              strokeWidth={strokeWidth}
              strokeLinecap={clamped >= 0.03 ? 'round' : 'butt'}
              strokeDasharray={`${circumference} ${circumference}`}
              strokeDashoffset={dashOffset}
              fill="none"
            />
          ) : null}
        </Svg>
      </View>
      {children ? <View style={styles.center}>{children}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  svgWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  center: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
