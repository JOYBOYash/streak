import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/theme';

export function HeroMotif({ muted = false }: { muted?: boolean }) {
  const { colors } = useTheme();

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <View
        style={[
          styles.orbit,
          {
            borderColor: colors.border,
            opacity: muted ? 0.45 : 0.8,
          },
        ]}
      />
      <View
        style={[
          styles.glow,
          {
            backgroundColor: muted ? colors.tile : colors.accentSoft,
          },
        ]}
      />
      <View
        style={[
          styles.smallGlow,
          {
            backgroundColor: muted ? colors.panel : colors.accentSoft,
            opacity: muted ? 0.55 : 0.9,
          },
        ]}
      />
      <View
        style={[
          styles.spark,
          {
            backgroundColor: colors.accent,
            opacity: muted ? 0.28 : 0.55,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  orbit: {
    position: 'absolute',
    width: 236,
    height: 236,
    borderRadius: 118,
    borderWidth: 1,
    right: -86,
    top: -104,
  },
  glow: {
    position: 'absolute',
    width: 154,
    height: 154,
    borderRadius: 77,
    right: -42,
    top: -58,
  },
  smallGlow: {
    position: 'absolute',
    width: 68,
    height: 68,
    borderRadius: 34,
    right: 34,
    top: 34,
  },
  spark: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
    right: 42,
    top: 142,
  },
});
