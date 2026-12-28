import { StyleSheet, View, type ViewStyle } from 'react-native';

import { formatDeadlineQuiet, isOverdue } from '@/lib/deadline';
import { useTheme } from '@/theme';
import { AppText } from './AppText';
import { Icon } from './Icon';

export function DeadlineLabel({
  deadline,
  prefix,
  style,
  inverted = false,
}: {
  deadline: number | null;
  prefix?: string;
  style?: ViewStyle;
  inverted?: boolean;
}) {
  const { colors } = useTheme();
  if (!deadline) return null;

  const overdue = isOverdue(deadline);
  const iconColor = inverted
    ? colors.onInk
    : overdue
      ? colors.danger
      : colors.faint;
  const tone = inverted ? 'onInk' : overdue ? 'danger' : 'faint';

  return (
    <View style={[styles.row, style]}>
      <Icon name="clock" size={14} color={iconColor} />
      <AppText
        variant={overdue ? 'baseStrong' : 'base'}
        tone={tone}
        numberOfLines={1}
        style={[styles.text, inverted && { opacity: overdue ? 1 : 0.78 }]}
      >
        {prefix ? `${prefix} ${formatDeadlineQuiet(deadline)}` : formatDeadlineQuiet(deadline)}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  text: {
    flexShrink: 1,
  },
});
