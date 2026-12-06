import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import type { ReactNode } from 'react';

import { useTheme } from '@/theme';
import { radii } from '@/theme/tokens';

export function Card({
  children,
  style,
  padded = true,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  padded?: boolean;
}) {
  const { colors, scheme } = useTheme();
  const shadow =
    scheme === 'dark' ? 'rgba(0, 0, 0, 0.24)' : 'rgba(74, 70, 60, 0.07)';

  return (
    <View
      style={[
        styles.base,
        {
          backgroundColor: colors.node,
          borderColor: colors.border,
          ...(Platform.OS === 'web'
            ? { boxShadow: `0 9px 18px ${shadow}` }
            : {
                shadowColor: scheme === 'dark' ? '#000000' : '#4a463c',
                shadowOpacity: scheme === 'dark' ? 0.24 : 0.07,
                shadowRadius: 18,
                shadowOffset: { width: 0, height: 9 },
              }),
        },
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
    borderRadius: radii.card,
    elevation: 3,
  },
  padded: {
    padding: 20,
  },
});
