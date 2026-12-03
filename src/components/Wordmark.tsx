import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/theme';
import { fonts } from '@/theme/tokens';
import { Icon } from './Icon';

export function Wordmark({ size = 20 }: { size?: number }) {
  const { colors } = useTheme();

  return (
    <View style={styles.row} accessible accessibilityLabel="Streak">
      <Icon name="flame" size={Math.round(size * 0.95)} color={colors.accent} />
      <Text
        style={{
          fontFamily: fonts.medium,
          fontSize: size,
          lineHeight: size * 1.2,
          letterSpacing: -size * 0.02,
          color: colors.strong,
          includeFontPadding: false,
        }}
      >
        streak
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
});
