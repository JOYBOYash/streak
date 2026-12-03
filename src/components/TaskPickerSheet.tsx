import { Pressable, StyleSheet, View } from 'react-native';

import { useHaptics } from '@/lib/haptics';
import { plural } from '@/lib/format';
import { useTheme } from '@/theme';
import { radii } from '@/theme/tokens';
import type { Task } from '@/store/types';
import { AppText } from './AppText';
import { BottomSheet } from './BottomSheet';
import { Icon } from './Icon';

export function TaskPickerSheet({
  visible,
  tasks,
  selectedId,
  onSelect,
  onAdd,
  onClose,
}: {
  visible: boolean;
  tasks: Task[];
  selectedId: string | null;
  onSelect: (task: Task) => void;
  onAdd: () => void;
  onClose: () => void;
}) {
  const { colors } = useTheme();
  const haptics = useHaptics();

  return (
    <BottomSheet
      visible={visible}
      onClose={onClose}
      title="Choose one thing"
      description="Only one stays in view."
      scroll
    >
      {tasks.length === 0 ? (
        <AppText variant="base" tone="muted" style={styles.empty}>
          Nothing here yet.
        </AppText>
      ) : (
        <View>
          {tasks.map((task, index) => {
            const selected = task.id === selectedId;
            return (
              <Pressable
                key={task.id}
                onPress={() => {
                  haptics.select();
                  onSelect(task);
                }}
                accessibilityRole="button"
                accessibilityLabel={task.title}
                style={({ pressed }) => [
                  styles.row,
                  index > 0 && {
                    borderTopWidth: 1,
                    borderTopColor: colors.border,
                  },
                  pressed && styles.pressed,
                ]}
              >
                <View style={styles.rowText}>
                  <AppText variant="cardTitle" numberOfLines={2}>
                    {task.title}
                  </AppText>
                  <AppText variant="label" tone="faint" style={styles.detail}>
                    {task.steps.length === 0
                      ? 'No steps'
                      : `${task.steps.length} ${plural(task.steps.length, 'step')}`}
                  </AppText>
                </View>
                <View
                  style={[
                    styles.radio,
                    {
                      borderColor: selected ? colors.accent : colors.borderStrong,
                      backgroundColor: selected ? colors.accent : 'transparent',
                    },
                  ]}
                >
                  {selected ? (
                    <Icon name="check" size={12} color={colors.white} strokeWidth={2} />
                  ) : null}
                </View>
              </Pressable>
            );
          })}
        </View>
      )}
      <Pressable
        onPress={() => {
          haptics.select();
          onAdd();
        }}
        accessibilityRole="button"
        accessibilityLabel="Add one thing"
        style={({ pressed }) => [
          styles.addRow,
          { borderTopColor: colors.border },
          pressed && styles.pressed,
        ]}
      >
        <View style={[styles.addCircle, { borderColor: colors.borderStrong }]}>
          <Icon name="plus" size={13} color={colors.muted} />
        </View>
        <AppText variant="baseStrong">Add one thing</AppText>
      </Pressable>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  empty: {
    paddingBottom: 16,
  },
  row: {
    minHeight: 62,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
    paddingVertical: 12,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  detail: {
    marginTop: 1,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: radii.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addRow: {
    minHeight: 56,
    borderTopWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 4,
  },
  addCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.6,
  },
});
