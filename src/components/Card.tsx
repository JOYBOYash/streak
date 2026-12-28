import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import type { ReactNode } from 'react';

import { useTheme } from '@/theme';
import { depthStyle, squircle, type DepthLevel } from '@/theme/depth';
import { radii } from '@/theme/tokens';

export function Card({
  children,
  style,
  padded = true,
  depth = 'card',
  inverted = false,
  decor,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
  depth?: DepthLevel;
  inverted?: boolean;
  decor?: ReactNode;
}) {
  const { colors, scheme } = useTheme();
  const radius = depth === 'hero' ? radii.hero : radii.card;

  return (
    <View
      style={[
        styles.base,
        squircle(radius),
        {
          backgroundColor: inverted ? colors.ink : colors.node,
          borderColor: inverted ? colors.ink : colors.border,
        },
        depthStyle(scheme, depth),
        padded && styles.padded,
        style,
      ]}
    >
      {decor ? (
        <View pointerEvents="none" style={[styles.decor, squircle(radius)]}>
          {decor}
        </View>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  base: {
    borderWidth: StyleSheet.hairlineWidth,
  },
  padded: {
    padding: 20,
  },
  decor: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'hidden',
  },
});
