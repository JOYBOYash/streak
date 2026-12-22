import { StyleSheet, View, type ViewStyle } from 'react-native';

import { formatDeadlineQuiet, isOverdue } from '@/lib/deadline';
import { useTheme } from '@/theme';
import { AppText } from './AppText';
import { Icon } from './Icon';

export function DeadlineLabel({
  deadline,
  prefix,
  style,
}: {
  deadline: number | null;
  prefix?: string;
  style?: ViewStyle;
}) {
  const { colors } = useTheme();
  if (!deadline) return null;

  const overdue = isOverdue(deadline);
  return (
    <View style={[styles.row, style]}>
      <Icon name="clock" size={14} color={overdue ? colors.danger : colors.faint} />
      <AppText
        variant={overdue ? 'baseStrong' : 'base'}
        tone={overdue ? 'danger' : 'faint'}
        numberOfLines={1}
        style={styles.text}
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
