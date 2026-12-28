import { StyleSheet, View } from 'react-native';

import { useHaptics } from '@/lib/haptics';
import { plural } from '@/lib/format';
import type { Task } from '@/store/types';
import { useTheme } from '@/theme';
import { AppText } from './AppText';
import { BottomSheet } from './BottomSheet';
import { Icon } from './Icon';
import { Illustration } from './Illustration';
import { ListGroup, ListRow } from './List';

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
    <BottomSheet visible={visible} onClose={onClose} title="Pick one task" scroll>
      {tasks.length === 0 ? (
        <View style={styles.emptyWrap}>
          <Illustration name="empty-tasks" size={118} />
          <AppText variant="base" tone="muted" style={styles.empty}>
            No tasks yet.
          </AppText>
        </View>
      ) : (
        <ListGroup>
          {tasks.map((task, index) => {
            const selected = task.id === selectedId;
            return (
              <ListRow
                key={task.id}
                label={task.title}
                detail={
                  task.steps.length > 0
                    ? `${task.steps.length} ${plural(task.steps.length, 'step')}`
                    : undefined
                }
                right={
                  selected ? (
                    <Icon name="check" size={18} color={colors.strong} strokeWidth={2} />
                  ) : undefined
                }
                onPress={() => {
                  haptics.select();
                  onSelect(task);
                }}
                last={index === tasks.length - 1}
              />
            );
          })}
        </ListGroup>
      )}
      <ListGroup style={styles.addGroup}>
        <ListRow
          icon="plus"
          label="Add task"
          onPress={() => {
            haptics.select();
            onAdd();
          }}
          last
        />
      </ListGroup>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  emptyWrap: {
    alignItems: 'center',
    paddingVertical: 14,
    gap: 6,
  },
  empty: {
    textAlign: 'center',
  },
  addGroup: {
    marginTop: 12,
    marginBottom: 6,
  },
});
