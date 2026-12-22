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
});
