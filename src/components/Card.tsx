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
  decor,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
  depth?: DepthLevel;
  decor?: ReactNode;
}) {
  const { colors, scheme } = useTheme();

  return (
    <View
      style={[
        styles.base,
        squircle(radii.card),
        {
          backgroundColor: colors.node,
          borderColor: colors.border,
        },
        depthStyle(scheme, depth),
        padded && styles.padded,
        style,
      ]}
    >
      {decor ? (
        <View pointerEvents="none" style={[styles.decor, squircle(radii.card)]}>
          {decor}
        </View>
      ) : null}
      {scheme === 'dark' ? (
        <View
          pointerEvents="none"
          style={[styles.highlight, { backgroundColor: colors.borderStrong }]}
        />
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
  highlight: {
    position: 'absolute',
    left: 22,
    right: 22,
    top: 0,
    height: 1,
    borderRadius: 1,
    opacity: 0.55,
  },
});
