import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useTheme } from '@/theme';
import { continuous } from '@/theme/depth';
import { AppText } from './AppText';
import { Icon } from './Icon';

export function TimerTag({
  minutes,
  tone = 'quiet',
  style,
}: {
  minutes: number | null;
  tone?: 'quiet' | 'assigned';
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  if (!minutes) return null;

  const assigned = tone === 'assigned';

  return (
    <View
      style={[
        styles.tag,
        {
          backgroundColor: assigned ? colors.accentSoft : colors.tile,
          borderColor: assigned ? colors.accentSoft : colors.border,
        },
        style,
      ]}
    >
      <Icon name="timer" size={12} color={assigned ? colors.accent : colors.faint} />
      <AppText variant="base" tone={assigned ? 'accent' : 'faint'}>
        {minutes} min
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    alignSelf: 'flex-start',
    minHeight: 26,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: StyleSheet.hairlineWidth,
    ...continuous,
    borderRadius: 999,
  },
});
